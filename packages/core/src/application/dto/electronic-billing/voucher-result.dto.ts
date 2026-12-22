import type { ErrorInfo } from "@domain/types/electronic-billing.types";
import type { AfipErrorsDto } from "./common.dto";

export interface CreateVoucherSoapErrorDto {
  Code?: number;
  Msg?: string;
}

export interface CreateVoucherFeCabRespDto {
  Cuit?: number;
  PtoVta?: number;
  CbteTipo?: number;
  FchProceso?: string;
  CantReg?: number;
  Resultado?: string;
  Reproceso?: string;
}

export interface CreateVoucherFeDetResponseDto {
  Concepto?: number;
  DocTipo?: number;
  DocNro?: number;
  CbteDesde?: number;
  CbteHasta?: number;
  CbteFch?: string;
  Resultado?: string;
  CAE?: string;
  CAEFchVto?: string;
  Observaciones?: {
    Obs?: Array<{ Code?: number; Msg?: string }>;
  };
}

export interface CreateVoucherResponseDto {
  FeCabResp?: CreateVoucherFeCabRespDto;
  FeDetResp?: {
    FECAEDetResponse?: CreateVoucherFeDetResponseDto[];
  };
  Events?: {
    Evt?: Array<{ Code?: number; Msg?: string }>;
  };
  Errors?: {
    Err?: CreateVoucherSoapErrorDto[];
  };
}

export interface CreateVoucherResultDto {
  /** Respuesta SOAP cruda de `FECAESolicitar`. */
  response: CreateVoucherResponseDto;
  /**
   * CAE asignado. Vacío (`""`) si ARCA no aprobó el comprobante
   * (`resultado` distinto de `"A"`). No asumir éxito solo porque la promesa resolvió.
   */
  cae: string;
  /** Vencimiento del CAE (`YYYYMMDD`). Vacío si no hubo aprobación. */
  caeFchVto: string;
  /** Resultado ARCA del detalle (o cabecera): `A` aprobado, `R` rechazado, `P` parcial. */
  resultado?: string;
  /** Observaciones del detalle (`Observaciones.Obs`), p. ej. motivo de rechazo. */
  observaciones?: ErrorInfo[];
  /** Errores de negocio/SOAP a nivel respuesta (`Errors.Err`). */
  errors?: AfipErrorsDto;
}
