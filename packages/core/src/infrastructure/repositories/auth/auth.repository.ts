import { IAuthenticationRepositoryPort } from "@application/ports/authentication/authentication-repository.port";
import { AccessTicket } from "@domain/entities/access-ticket.entity";
import { accessTicketToWSAuthParam } from "@application/helpers/access-ticket-auth";
import { WSAuthParam } from "@application/types";
import { ArcaServiceName } from "@application/types/service-name.types";
import { Parser } from "@infrastructure/utils/parser";
import { DateTimeRef } from "@infrastructure/utils/datetime-ref";
import { Cryptography } from "@infrastructure/utils/crypt-data";
import { mapLoginTicketResponse } from "@infrastructure/mappers/login-ticket.mapper";
import { ILoginCredentials } from "@domain/types/auth.types";
import {
  ILoginCmsSoap,
  IloginCmsOutput,
} from "@infrastructure/soap/contracts/LoginCMSService/LoginCms";
import { LoginTicketResponse } from "@application/dto/authentication/login-ticket-response.types";
import { WsdlPaths } from "@infrastructure/soap/config/wsdl-path.types";
import { Endpoints } from "@infrastructure/soap/config/endpoints.types";
import { AuthRepositoryConfig } from "@infrastructure/types/auth-repository.types";
import { ISoapClientPort } from "@infrastructure/soap/soap-client.port";
import { ITicketStoragePort } from "@application/ports/storage";
import { SoapClient } from "../../soap/soap-client";
import { SoapEventTracker } from "../../soap/soap-event-tracker";
import type { ArcaEventListener } from "@application/types/events.types";
import { DEFAULT_USE_HTTPS_AGENT } from "@infrastructure/constants";
import { isAlreadyAuthenticatedError } from "@infrastructure/utils/afip-errors";

export class AuthRepository implements IAuthenticationRepositoryPort {
  private cert: string;
  private key: string;
  private production: boolean;
  private handleTicket: boolean;
  private ticketStorage?: ITicketStoragePort;
  private manualCredentials?: ILoginCredentials;

  private readonly soapClient: ISoapClientPort;
  private readonly pendingLogins = new Map<
    ArcaServiceName,
    Promise<AccessTicket>
  >();
  private readonly onEvent?: ArcaEventListener;

  constructor(config: AuthRepositoryConfig) {
    this.soapClient =
      config.soapClient ??
      new SoapClient(config.useHttpsAgent ?? DEFAULT_USE_HTTPS_AGENT);
    this.cert = config.cert;
    this.key = config.key;
    this.production = config.production ?? false;
    this.handleTicket = config.handleTicket ?? false;
    this.ticketStorage = config.ticketStorage;
    this.manualCredentials = config.credentials;
    this.onEvent = config.onEvent;
  }

  
  private async getValidTicketFromStorage(
    serviceName: ArcaServiceName,
  ): Promise<AccessTicket | null> {
    if (!this.ticketStorage) return null;

    const existingTicket = await this.ticketStorage.get(serviceName);
    if (existingTicket && !existingTicket.isExpired()) return existingTicket;

    return null;
  }

  
  async login(serviceName: ArcaServiceName): Promise<AccessTicket> {
    // If handleTicket is true and we have manual credentials, use them directly
    if (this.handleTicket && this.manualCredentials) {
      return AccessTicket.create(this.manualCredentials);
    }

    const existingTicket = await this.getValidTicketFromStorage(serviceName);
    if (existingTicket) return existingTicket;

    return this.requestLogin(serviceName);
  }

  
  private async createAuthClient(): Promise<ILoginCmsSoap> {
    const client = await this.soapClient.createClient<ILoginCmsSoap>(
      WsdlPaths.WSAA,
      { disableCache: true },
    );
    this.soapClient.setEndpoint(
      client,
      this.production ? Endpoints.WSAA : Endpoints.WSAA_TEST,
    );
    return client;
  }

  
  async requestLogin(serviceName: ArcaServiceName): Promise<AccessTicket> {
    // Concurrent calls share the same WSAA login: a second loginCms for the
    // same service would be rejected with coe.alreadyAuthenticated.
    const pendingLogin = this.pendingLogins.get(serviceName);
    if (pendingLogin) return pendingLogin;

    const loginPromise = this.performLogin(serviceName).finally(() => {
      this.pendingLogins.delete(serviceName);
    });
    this.pendingLogins.set(serviceName, loginPromise);
    return loginPromise;
  }

  private async performLogin(
    serviceName: ArcaServiceName,
  ): Promise<AccessTicket> {
    const existingTicket = await this.getValidTicketFromStorage(serviceName);
    if (existingTicket) return existingTicket;

    const signedTRA = this.signTRA(
      await Parser.jsonToXml(this.getTRA(serviceName)),
    );

    const client = await this.createAuthClient();

    type LoginCmsResult = [
      IloginCmsOutput,
      string,
      Record<string, unknown>,
      string,
    ];
    const params = { in0: signedTRA };

    let loginCmsReturn: string;
    try {
      [{ loginCmsReturn }] = this.onEvent
        ? await new SoapEventTracker(client, this.onEvent).track(
            "wsaa",
            "loginCms",
            params,
            (options) =>
              this.soapClient.call<LoginCmsResult>(
                client,
                "loginCmsAsync",
                params,
                options,
              ),
          )
        : await this.soapClient.call<LoginCmsResult>(
            client,
            "loginCmsAsync",
            params,
          );
    } catch (error) {
      // Another process or instance sharing the storage may have obtained
      // the ticket after the check above.
      if (isAlreadyAuthenticatedError(error)) {
        const storedTicket = await this.getValidTicketFromStorage(serviceName);
        if (storedTicket) return storedTicket;
      }
      throw error;
    }

    const loginPayload = await this.parseLoginTicketResponse(loginCmsReturn);
    const ticket = AccessTicket.create(loginPayload);

    if (!this.handleTicket && this.ticketStorage) {
      await this.ticketStorage.save(ticket, serviceName);
    }

    return ticket;
  }

  
  getAuthParams(ticket: AccessTicket, cuit: number): WSAuthParam {
    return accessTicketToWSAuthParam(ticket, cuit);
  }

  
  private getTRA(serviceName: ArcaServiceName) {
    const traTimes = DateTimeRef.now();
    return {
      loginTicketRequest: {
        $: { version: "1.0" },
        header: [
          {
            uniqueId: [traTimes.wsaaTraUniqueIdSeconds()],
            generationTime: [traTimes.wsaaTraGenerationTimeIso()],
            expirationTime: [traTimes.wsaaTraExpirationTimeIso()],
          },
        ],
        service: [serviceName],
      },
    };
  }

  private async parseLoginTicketResponse(
    loginCmsReturnXml: string,
  ): Promise<ILoginCredentials> {
    const parsed =
      await Parser.xmlToJson<LoginTicketResponse>(loginCmsReturnXml);
    return mapLoginTicketResponse(parsed);
  }

  
  private signTRA(traXml: string): string {
    const crypto = new Cryptography(this.cert, this.key);
    return crypto.sign(traXml);
  }
}
