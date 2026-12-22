import { IElectronicBillingRepositoryPort } from "@application/ports/electronic-billing/electronic-billing-repository.port";
import { BaseSoapRepository } from "../../soap/base-soap-repository";
import { BaseSoapRepositoryConstructorConfig } from "@infrastructure/types/soap-repository.types";
import { Voucher } from "@domain/entities/voucher.entity";
import { CreateVoucherResultDto } from "@application/dto/electronic-billing";
import { ServerStatus } from "@application/dto/common";
import {
  SalesPointsResultDto,
  LastVoucherResultDto,
  VoucherInfoResultDto,
  VoucherTypesResultDto,
  ConceptTypesResultDto,
  DocumentTypesResultDto,
  AliquotTypesResultDto,
  CurrencyTypesResultDto,
  OptionalTypesResultDto,
  TaxTypesResultDto,
  IvaReceptorTypesResultDto,
  CaeaResultDto,
  CaeaUsageResultDto,
  CaeaNoMovementResultDto,
  CountriesResultDto,
  ActivitiesResultDto,
  QuotationResultDto,
  MaxRecordsResultDto,
} from "@application/dto/electronic-billing";
import {
  IServiceSoap12Soap,
} from "@infrastructure/soap/contracts/Service/ServiceSoap12";
import {
  IServiceSoapSoap,
} from "@infrastructure/soap/contracts/Service/ServiceSoap";
import { ServiceSoap12Types } from "@application/dto/electronic-billing/wsfe-service-soap12.types";
import {
  ServiceSoapTypes,
  IFEParamGetCotizacionInput,
  IFEParamGetCondicionIvaReceptorInput,
} from "@application/dto/electronic-billing/wsfe-service-soap.types";
import { ArcaServiceNames } from "@application/types/service-name.types";
import { WsdlPaths } from "@infrastructure/soap/config/wsdl-path.types";
import { Endpoints } from "@infrastructure/soap/config/endpoints.types";
import {
  VoucherType,
  ConceptType,
  DocumentType,
  CurrencyType,
  OptionalType,
  TaxType,
} from "@domain/types/electronic-billing.types";
import {
  mapServerStatus,
  mapSalesPoints,
  mapLastVoucher,
  mapVoucherInfo,
  mapParameterTypes,
  mapAliquotTypes,
  mapIvaReceptorTypes,
  mapSoapErrors,
  mapCaea,
  mapCaeaUsage,
  mapCaeaNoMovement,
  mapCountries,
  mapActivities,
  mapQuotation,
  mapMaxRecords,
} from "@infrastructure/mappers";
import { isAfipNotFoundError } from "@infrastructure/utils/afip-errors";

export class ElectronicBillingRepository
  extends BaseSoapRepository
  implements IElectronicBillingRepositoryPort
{
  private serviceClient?: IServiceSoapSoap | IServiceSoap12Soap;

  constructor(config: BaseSoapRepositoryConstructorConfig) {
    super(config);
  }

  /**
   * Invalidate the cached SOAP client, forcing re-creation on next call.
   * Call this when the auth token is refreshed.
   */
  invalidateClient(): void {
    this.serviceClient = undefined;
  }

  
  private async getClient(): Promise<IServiceSoapSoap | IServiceSoap12Soap> {
    if (this.serviceClient) {
      return this.serviceClient;
    }

    const wsdlName = this.production
      ? WsdlPaths.WSFE
      : WsdlPaths.WSFE_TEST;
    const endpoint = this.production
      ? Endpoints.WSFEV1
      : Endpoints.WSFEV1_TEST;

    const { client, soapVersion } = await this.createSoapClient<
      IServiceSoapSoap | IServiceSoap12Soap
    >(wsdlName);

    this.soapClient.setEndpoint(client, endpoint);

    this.serviceClient = this.createAuthenticatedProxy(client, {
      serviceName: ArcaServiceNames.WSFE,
      injectAuthProperty: false,
      soapVersion,
    });

    return this.serviceClient;
  }

  
  private mapErrors(
    errors: { Err?: Array<{ Code: number; Msg: string }> } | undefined,
  ): { err: NonNullable<ReturnType<typeof mapSoapErrors>> } | undefined {
    const mapped = mapSoapErrors(errors);
    return mapped ? { err: mapped } : undefined;
  }

  private mapObservaciones(
    observaciones:
      | { Obs?: Array<{ Code?: number; Msg?: string }> }
      | undefined,
  ): Array<{ code: number; msg: string }> | undefined {
    if (!observaciones?.Obs?.length) return undefined;
    return observaciones.Obs.map((obs) => ({
      code: obs.Code ?? 0,
      msg: obs.Msg ?? "",
    }));
  }

  
  private buildVoucherDetRequest(voucherData: ReturnType<Voucher["toDTO"]>) {
    return {
      Concepto: voucherData.Concepto,
      DocTipo: voucherData.DocTipo,
      DocNro: voucherData.DocNro,
      CbteDesde: voucherData.CbteDesde,
      CbteHasta: voucherData.CbteHasta,
      CbteFch: voucherData.CbteFch,
      ImpTotal: voucherData.ImpTotal,
      ImpTotConc: voucherData.ImpTotConc,
      ImpNeto: voucherData.ImpNeto,
      ImpOpEx: voucherData.ImpOpEx,
      ImpIVA: voucherData.ImpIVA,
      ImpTrib: voucherData.ImpTrib,
      FchServDesde: voucherData.FchServDesde,
      FchServHasta: voucherData.FchServHasta,
      FchVtoPago: voucherData.FchVtoPago,
      MonId: voucherData.MonId,
      MonCotiz: voucherData.MonCotiz,
      CanMisMonExt: voucherData.CanMisMonExt,
      CondicionIVAReceptorId: voucherData.CondicionIVAReceptorId,
      Tributos: voucherData.Tributos
        ? { Tributo: voucherData.Tributos }
        : undefined,
      Iva: voucherData.Iva ? { AlicIva: voucherData.Iva } : undefined,
      CbtesAsoc: voucherData.CbtesAsoc
        ? { CbteAsoc: voucherData.CbtesAsoc }
        : undefined,
      PeriodoAsoc: voucherData.PeriodoAsoc ?? undefined,
      Compradores: voucherData.Compradores
        ? { Comprador: voucherData.Compradores }
        : undefined,
      Opcionales: voucherData.Opcionales
        ? { Opcional: voucherData.Opcionales }
        : undefined,
    };
  }

  async getServerStatus(): Promise<ServerStatus> {
    const client = await this.getClient();
    const [output] = await client.FEDummyAsync({});
    return mapServerStatus(output.FEDummyResult);
  }

  async getSalesPoints(): Promise<SalesPointsResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetPtosVentaAsync({});
    const result = output.FEParamGetPtosVentaResult;
    return {
      resultGet: {
        ptoVenta: mapSalesPoints(result),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getLastVoucher(
    salesPoint: number,
    voucherType: number,
  ): Promise<LastVoucherResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECompUltimoAutorizadoAsync({
      PtoVta: salesPoint,
      CbteTipo: voucherType,
    });
    const result = output.FECompUltimoAutorizadoResult;
    return {
      ...mapLastVoucher(result),
      errors: this.mapErrors(result.Errors),
    };
  }

  async createVoucher(voucher: Voucher): Promise<CreateVoucherResultDto> {
    const client = await this.getClient();
    const voucherData = voucher.toDTO();
    const detRequest = this.buildVoucherDetRequest(voucherData);

    const typedDetRequest = this.useSoap12
      ? (detRequest as ServiceSoap12Types.IFECAEDetRequest)
      : (detRequest as ServiceSoapTypes.IFECAEDetRequest);

    const [output] = await client.FECAESolicitarAsync({
      FeCAEReq: {
        FeCabReq: {
          CantReg: voucherData.CbteHasta - voucherData.CbteDesde + 1,
          PtoVta: voucherData.PtoVta,
          CbteTipo: voucherData.CbteTipo,
        },
        FeDetReq: {
          FECAEDetRequest: [typedDetRequest],
        },
      },
    });

    const { FECAESolicitarResult } = output;
    const detResponse = FECAESolicitarResult.FeDetResp?.FECAEDetResponse?.[0];
    const cae = detResponse?.Resultado === "A" ? detResponse.CAE || "" : "";
    const caeFchVto =
      detResponse?.Resultado === "A" ? detResponse.CAEFchVto || "" : "";

    return {
      response: FECAESolicitarResult,
      cae,
      caeFchVto,
      resultado:
        detResponse?.Resultado ?? FECAESolicitarResult.FeCabResp?.Resultado,
      observaciones: this.mapObservaciones(detResponse?.Observaciones),
      errors: this.mapErrors(FECAESolicitarResult.Errors),
    };
  }

  async getVoucherInfo(
    number: number,
    salesPoint: number,
    type: number,
  ): Promise<VoucherInfoResultDto | null> {
    const client = await this.getClient();

    try {
      const [output] = await client.FECompConsultarAsync({
        FeCompConsReq: {
          CbteNro: number,
          PtoVta: salesPoint,
          CbteTipo: type,
        },
      });

      const result = output.FECompConsultarResult;
      const voucherInfo = mapVoucherInfo(result);
      if (!voucherInfo) {
        // ARCA answers without ResultGet when the voucher does not exist (602) and when the
        // request is invalid (10202, 10204...): keep the errors so the caller can tell them apart
        const errors = this.mapErrors(result.Errors);
        return errors ? { errors } : null;
      }
      return {
        ...voucherInfo,
        errors: this.mapErrors(result.Errors),
      };
    } catch (error) {
      if (isAfipNotFoundError(error)) {
        return null;
      }
      throw error;
    }
  }

  async getVoucherTypes(): Promise<VoucherTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposCbteAsync({});
    const result = output.FEParamGetTiposCbteResult;
    return {
      resultGet: {
        cbteTipo: mapParameterTypes<VoucherType>(result, "CbteTipo"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getConceptTypes(): Promise<ConceptTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposConceptoAsync({});
    const result = output.FEParamGetTiposConceptoResult;
    return {
      resultGet: {
        conceptoTipo: mapParameterTypes<ConceptType>(result, "ConceptoTipo"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getDocumentTypes(): Promise<DocumentTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposDocAsync({});
    const result = output.FEParamGetTiposDocResult;
    return {
      resultGet: {
        docTipo: mapParameterTypes<DocumentType>(result, "DocTipo"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getAliquotTypes(): Promise<AliquotTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposIvaAsync({});
    const result = output.FEParamGetTiposIvaResult;
    return {
      resultGet: {
        ivaTipo: mapAliquotTypes(result),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getCurrencyTypes(): Promise<CurrencyTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposMonedasAsync({});
    const result = output.FEParamGetTiposMonedasResult;
    return {
      resultGet: {
        moneda: mapParameterTypes<CurrencyType>(result, "Moneda"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getOptionalTypes(): Promise<OptionalTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposOpcionalAsync({});
    const result = output.FEParamGetTiposOpcionalResult;
    return {
      resultGet: {
        opcionalTipo: mapParameterTypes<OptionalType>(result, "OpcionalTipo"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getTaxTypes(): Promise<TaxTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposTributosAsync({});
    const result = output.FEParamGetTiposTributosResult;
    return {
      resultGet: {
        tributoTipo: mapParameterTypes<TaxType>(result, "TributoTipo"),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getIvaReceptorTypes(
    claseCmp?: string,
  ): Promise<IvaReceptorTypesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetCondicionIvaReceptorAsync(
      (claseCmp ? { ClaseCmp: claseCmp } : {}) as IFEParamGetCondicionIvaReceptorInput,
    );
    const result = output.FEParamGetCondicionIvaReceptorResult;
    return {
      resultGet: {
        condicionIvaReceptor: mapIvaReceptorTypes(result),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getCaea(period: number, order: number): Promise<CaeaResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECAEASolicitarAsync({
      Periodo: period,
      Orden: order,
    });
    const result = output.FECAEASolicitarResult;
    return {
      resultGet: result.ResultGet ? mapCaea(result.ResultGet) : undefined,
      errors: this.mapErrors(result.Errors),
    };
  }

  async consultCaea(period: number, order: number): Promise<CaeaResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECAEAConsultarAsync({
      Periodo: period,
      Orden: order,
    });
    const result = output.FECAEAConsultarResult;
    return {
      resultGet: result.ResultGet ? mapCaea(result.ResultGet) : undefined,
      errors: this.mapErrors(result.Errors),
    };
  }

  async informCaeaNoMovement(
    caea: string,
    salesPoint: number,
  ): Promise<CaeaNoMovementResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECAEASinMovimientoInformarAsync({
      CAEA: caea,
      PtoVta: salesPoint,
    });
    const result = output.FECAEASinMovimientoInformarResult;
    return {
      resultGet: result.CAEA
        ? [
            {
              caea: result.CAEA,
              fchProceso: result.FchProceso,
              ptoVta: result.PtoVta,
            },
          ]
        : undefined,
      errors: this.mapErrors(result.Errors),
    };
  }

  async consultCaeaNoMovement(
    caea: string,
    salesPoint: number,
  ): Promise<CaeaNoMovementResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECAEASinMovimientoConsultarAsync({
      CAEA: caea,
      PtoVta: salesPoint,
    });
    const result = output.FECAEASinMovimientoConsultarResult;
    return {
      resultGet: mapCaeaNoMovement(result),
      errors: this.mapErrors(result.Errors),
    };
  }

  async informCaeaUsage(
    voucher: Voucher,
    caea: string,
  ): Promise<CaeaUsageResultDto> {
    const client = await this.getClient();
    const voucherData = voucher.toDTO();

    const detRequest = {
      ...this.buildVoucherDetRequest(voucherData),
      CAEA: caea,
      CbteFchHsGen: voucherData.CbteFchHsGen,
    };

    const typedDetRequest = this.useSoap12
      ? (detRequest as ServiceSoap12Types.IFECAEADetRequest)
      : (detRequest as ServiceSoapTypes.IFECAEADetRequest);

    const [output] = await client.FECAEARegInformativoAsync({
      FeCAEARegInfReq: {
        FeCabReq: {
          CantReg: voucherData.CbteHasta - voucherData.CbteDesde + 1,
          PtoVta: voucherData.PtoVta,
          CbteTipo: voucherData.CbteTipo,
        },
        FeDetReq: {
          FECAEADetRequest: [typedDetRequest],
        },
      },
    });

    const result = output.FECAEARegInformativoResult;
    return {
      resultGet: result.FeDetResp?.FECAEADetResponse?.[0]
        ? mapCaeaUsage(
            result.FeDetResp.FECAEADetResponse[0] as Parameters<
              typeof mapCaeaUsage
            >[0],
          )
        : undefined,
      errors: this.mapErrors(result.Errors),
    };
  }

  async getQuotation(currencyId: string): Promise<QuotationResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetCotizacionAsync({
      MonId: currencyId,
    } as IFEParamGetCotizacionInput);
    const result = output.FEParamGetCotizacionResult;
    return {
      resultGet: mapQuotation(result),
      errors: this.mapErrors(result.Errors),
    };
  }

  async getCountries(): Promise<CountriesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetTiposPaisesAsync({});
    const result = output.FEParamGetTiposPaisesResult;
    return {
      resultGet: {
        paisTipo: mapCountries(result),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getActivities(): Promise<ActivitiesResultDto> {
    const client = await this.getClient();
    const [output] = await client.FEParamGetActividadesAsync({});
    const result = output.FEParamGetActividadesResult;
    return {
      resultGet: {
        actividadesTipo: mapActivities(result),
      },
      errors: this.mapErrors(result.Errors),
    };
  }

  async getMaxRecordsPerRequest(): Promise<MaxRecordsResultDto> {
    const client = await this.getClient();
    const [output] = await client.FECompTotXRequestAsync({});
    const result = output.FECompTotXRequestResult;
    return {
      resultGet: mapMaxRecords(result),
      errors: this.mapErrors(result.Errors),
    };
  }
}
