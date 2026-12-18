import { ServerStatus } from "@application/dto/common";
import {
  SalesPoint,
  LastVoucher,
  VoucherInfo,
  AssociatedVoucher,
  AliquotType,
  ParameterType,
  IvaReceptorType,
  CaeaResponse,
  CaeaUsageResponse,
  CaeaNoMovement,
  PaisType,
  ActividadType,
  CotizacionType,
  ErrorInfo,
} from "@domain/types/electronic-billing.types";

export function mapSoapErrors(errors?: {
  Err?: Array<{ Code: number; Msg: string }>;
}): ErrorInfo[] | undefined {
  if (!errors?.Err) return undefined;
  return errors.Err.map((e) => ({
    code: e.Code,
    msg: e.Msg,
  }));
}

export function mapServerStatus(soapResult: {
  AppServer: string;
  DbServer: string;
  AuthServer: string;
}): ServerStatus {
  return {
    appServer: soapResult.AppServer,
    dbServer: soapResult.DbServer,
    authServer: soapResult.AuthServer,
  };
}

export function mapSalesPoints(soapResult: {
  ResultGet?: {
    PtoVenta?: Array<{
      Nro: number;
      EmisionTipo: string;
      Bloqueado: string;
      FchBaja?: string;
    }>;
  };
}): SalesPoint[] {
  return (
    soapResult.ResultGet?.PtoVenta?.map(
      (p): SalesPoint => ({
        nro: p.Nro,
        emisionTipo: p.EmisionTipo,
        bloqueado: p.Bloqueado,
        fechaBaja: p.FchBaja,
      }),
    ) || []
  );
}

export function mapLastVoucher(soapResult: {
  CbteNro: number;
  CbteTipo: number;
  PtoVta: number;
}): LastVoucher {
  return {
    cbteNro: soapResult.CbteNro,
    cbteTipo: soapResult.CbteTipo,
    ptoVta: soapResult.PtoVta,
  };
}

type SoapReference = Partial<AssociatedVoucher> | null;

function mapAssociatedVouchers(
  value: SoapReference | SoapReference[] | undefined,
): AssociatedVoucher[] | undefined {
  if (value == null) return undefined;

  const references: AssociatedVoucher[] = [];
  for (const item of Array.isArray(value) ? value : [value]) {
    // Never present a partial list as all the invoices associated with a note.
    if (!item) return undefined;
    const { Tipo, PtoVta, Nro, Cuit, CbteFch } = item;
    if (!positiveInteger(Tipo) || !positiveInteger(PtoVta) || !positiveInteger(Nro)) {
      return undefined;
    }
    const ref: AssociatedVoucher = { Tipo, PtoVta, Nro };
    if (Cuit) ref.Cuit = Cuit;
    if (CbteFch) ref.CbteFch = CbteFch;
    references.push(ref);
  }
  return references;
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

/**
 * Map SOAP voucher info to Domain VoucherInfo
 * Handles special case: Observaciones?.Obs?.[0]?.Msg -> observaciones (flattened)
 */
export function mapVoucherInfo(soapResult: {
  ResultGet?: {
    CodAutorizacion?: string;
    EmisionTipo?: string;
    FchVto?: string;
    FchProceso?: string;
    Resultado?: string;
    Observaciones?: { Obs?: Array<{ Msg: string }> };
    Concepto?: number;
    DocTipo?: number;
    DocNro?: number;
    CbteDesde?: number;
    CbteHasta?: number;
    CbteFch?: string;
    ImpTotal?: number;
    ImpTotConc?: number;
    ImpNeto?: number;
    ImpOpEx?: number;
    ImpIVA?: number;
    ImpTrib?: number;
    MonId?: string;
    MonCotiz?: number;
    CbtesAsoc?: { CbteAsoc?: SoapReference | SoapReference[] } | null;
  };
}): VoucherInfo | null {
  if (!soapResult.ResultGet) {
    return null;
  }

  const result = soapResult.ResultGet;
  const cbtesAsoc = mapAssociatedVouchers(result.CbtesAsoc?.CbteAsoc);
  return {
    ...(cbtesAsoc !== undefined && { cbtesAsoc }),
    codAutorizacion: result.CodAutorizacion,
    emisionTipo: result.EmisionTipo,
    fchVto: result.FchVto,
    fchProceso: result.FchProceso,
    resultado: result.Resultado,
    observaciones: result.Observaciones?.Obs?.[0]?.Msg,
    concepto: result.Concepto,
    docTipo: result.DocTipo,
    docNro: result.DocNro,
    cbteDesde: result.CbteDesde,
    cbteHasta: result.CbteHasta,
    cbteFch: result.CbteFch,
    impTotal: result.ImpTotal,
    impTotConc: result.ImpTotConc,
    impNeto: result.ImpNeto,
    impOpEx: result.ImpOpEx,
    impIVA: result.ImpIVA,
    impTrib: result.ImpTrib,
    monId: result.MonId,
    monCotiz: result.MonCotiz,
  };
}

export function mapParameterTypes<T extends ParameterType>(
  soapResult: {
    ResultGet?: {
      [key: string]: Array<{
        Id: number | string;
        Desc: string;
        FchDesde: string;
        FchHasta: string;
      }>;
    };
  },
  resultKey: string,
): T[] {
  return (
    (soapResult.ResultGet?.[resultKey]?.map(
      (t): ParameterType => ({
        id: t.Id,
        desc: t.Desc,
        fchDesde: t.FchDesde,
        fchHasta: t.FchHasta,
      }),
    ) as T[]) || []
  );
}

/**
 * Map SOAP aliquot types to Domain AliquotType array
 * Handles special case: Id is string, needs parseInt
 */
export function mapAliquotTypes(soapResult: {
  ResultGet?: {
    IvaTipo?: Array<{
      Id: string;
      Desc: string;
      FchDesde: string;
      FchHasta: string;
    }>;
  };
}): AliquotType[] {
  return (
    soapResult.ResultGet?.IvaTipo?.map(
      (t): AliquotType => ({
        id: parseInt(t.Id, 10),
        desc: t.Desc,
        fchDesde: t.FchDesde,
        fchHasta: t.FchHasta,
      }),
    ) || []
  );
}

export function mapIvaReceptorTypes(soapResult: {
  ResultGet?: {
    CondicionIvaReceptor?: Array<{
      Id: number;
      Desc: string;
      Cmp_Clase: string;
    }>;
  };
}): IvaReceptorType[] {
  return (
    soapResult.ResultGet?.CondicionIvaReceptor?.map(
      (t): IvaReceptorType => ({
        id: t.Id,
        desc: t.Desc,
        cmp_Clase: t.Cmp_Clase,
      }),
    ) || []
  );
}

export function mapCaea(soapResult: {
  CAEA: string;
  Periodo: number;
  Orden: number;
  FchVigDesde: string;
  FchVigHasta: string;
  FchTopeInf: string;
  FchProceso: string;
  Observaciones?: { Obs?: Array<{ Msg: string }> };
}): CaeaResponse {
  return {
    caea: soapResult.CAEA,
    periodo: soapResult.Periodo,
    orden: soapResult.Orden,
    fchVigDesde: soapResult.FchVigDesde,
    fchVigHasta: soapResult.FchVigHasta,
    fchTopeInf: soapResult.FchTopeInf,
    fchProceso: soapResult.FchProceso,
    observaciones: soapResult.Observaciones?.Obs?.[0]?.Msg,
  };
}

export function mapCaeaUsage(soapResult: {
  CAEA: string;
  Concepto: number;
  DocTipo: number;
  DocNro: number;
  CbteDesde: number;
  CbteHasta: number;
  CbteFch: string;
  Resultado: string;
  Observaciones?: { Obs?: Array<{ Msg: string }> };
}): CaeaUsageResponse {
  return {
    caea: soapResult.CAEA,
    concepto: soapResult.Concepto,
    docTipo: soapResult.DocTipo,
    docNro: soapResult.DocNro,
    cbteDesde: soapResult.CbteDesde,
    cbteHasta: soapResult.CbteHasta,
    cbteFch: soapResult.CbteFch,
    resultado: soapResult.Resultado,
    observaciones: soapResult.Observaciones?.Obs?.[0]?.Msg,
  };
}

export function mapCaeaNoMovement(soapResult: {
  ResultGet?: {
    FECAEASinMov?: Array<{
      CAEA: string;
      FchProceso: string;
      PtoVta: number;
    }>;
  };
}): CaeaNoMovement[] {
  return (
    soapResult.ResultGet?.FECAEASinMov?.map(
      (c): CaeaNoMovement => ({
        caea: c.CAEA,
        fchProceso: c.FchProceso,
        ptoVta: c.PtoVta,
      }),
    ) || []
  );
}

export function mapCountries(soapResult: {
  ResultGet?: {
    PaisTipo?: Array<{
      Id: number;
      Desc: string;
    }>;
  };
}): PaisType[] {
  return (
    soapResult.ResultGet?.PaisTipo?.map(
      (p): PaisType => ({
        id: p.Id,
        desc: p.Desc,
      }),
    ) || []
  );
}

export function mapActivities(soapResult: {
  ResultGet?: {
    ActividadesTipo?: Array<{
      Id: number;
      Orden: number;
      Desc: string;
    }>;
  };
}): ActividadType[] {
  return (
    soapResult.ResultGet?.ActividadesTipo?.map(
      (a): ActividadType => ({
        id: a.Id,
        orden: a.Orden,
        desc: a.Desc,
      }),
    ) || []
  );
}

export function mapQuotation(soapResult: {
  ResultGet?: {
    MonId: string;
    MonCotiz: number;
    FchCotiz: string;
  };
}): CotizacionType | undefined {
  if (!soapResult.ResultGet) return undefined;
  return {
    monId: soapResult.ResultGet.MonId,
    monCotiz: soapResult.ResultGet.MonCotiz,
    fchCotiz: soapResult.ResultGet.FchCotiz,
  };
}

export function mapMaxRecords(soapResult: { RegXReq: number }): number {
  return soapResult.RegXReq;
}
