# Facturación Electrónica

El servicio `electronicBillingService` permite la gestión completa de comprobantes electrónicos (Facturas, Notas de Crédito, Débito, etc.) a través del Web Service de Facturación Electrónica (WSFE).

::: info Documentación Oficial
[Manual del Desarrollador - ARCA (PDF)](http://www.arca.gob.ar/fe/documentos/manual_desarrollador_COMPG_v2_10.pdf)
:::

[[toc]]

---

## Crear Comprobante (CAE)

El método principal para generar una factura y obtener el CAE.

### Parámetros de `createVoucher`

| Parámetro    | Tipo       | Descripción                                  |
| ------------ | ---------- | -------------------------------------------- |
| `CantReg`    | number     | Cantidad de registros (normalmente `1`)      |
| `PtoVta`     | number     | Punto de venta (1-9999)                      |
| `CbteTipo`   | number     | Tipo de comprobante (ver tabla)              |
| `Concepto`   | number     | Tipo de concepto (ver tabla)                 |
| `DocTipo`    | number     | Tipo de documento del receptor (ver tabla)   |
| `DocNro`     | number     | Nro de documento (`0` para Consumidor Final) |
| `CbteDesde`  | number     | Número de comprobante desde                  |
| `CbteHasta`  | number     | Número de comprobante hasta                  |
| `CbteFch`    | string     | Fecha en formato `YYYYMMDD`                  |
| `CbteFchHsGen` | string   | _(opcional / CAEA)_ Fecha-hora de generación por contingencia (`yyyymmddhhmiss`). Ver sección CAEA |
| `ImpTotal`   | number     | Importe total. ARCA (10048) espera `ImpTotConc + ImpNeto + ImpOpEx + ImpTrib + ImpIVA` |
| `ImpNeto`    | number     | Importe neto gravado                         |
| `ImpIVA`     | number     | Importe IVA total                            |
| `ImpTotConc` | number     | Importe no gravado                           |
| `ImpOpEx`    | number     | Importe operaciones exentas                  |
| `ImpTrib`    | number     | Importe de tributos                          |
| `MonId`      | string     | Moneda (`PES`, `DOL`, etc.)                  |
| `MonCotiz`   | number     | Cotización de la moneda                      |
| `Iva`        | IVA[]      | Alícuotas de IVA aplicadas                   |
| `Tributos`   | Tributo[]  | _(opcional)_ Tributos adicionales            |
| `CbtesAsoc`  | CbteAsoc[] | _(opcional)_ Comprobantes asociados (NC/ND)  |
| `PeriodoAsoc` | `{ FchDesde, FchHasta }` | _(opcional/nulo)_ Periodo asociado (NC/ND). Alternativa a `CbtesAsoc` |

### Tipos de Comprobante (`CbteTipo`)

| Código | Descripción                        |
| ------ | ---------------------------------- |
| 1      | Factura A                          |
| 2      | Nota de Débito A                   |
| 3      | Nota de Crédito A                  |
| 4      | Recibo A                           |
| 6      | Factura B                          |
| 7      | Nota de Débito B                   |
| 8      | Nota de Crédito B                  |
| 9      | Recibo B                           |
| 11     | Factura C                          |
| 12     | Nota de Débito C                   |
| 13     | Nota de Crédito C                  |
| 15     | Recibo C                           |
| 49     | Bienes Usados                      |
| 51     | Factura A con leyenda (ex Factura M — RG 5762/2025)         |
| 52     | Nota de Débito A con leyenda (ex Nota de Débito M)          |
| 53     | Nota de Crédito A con leyenda (ex Nota de Crédito M)        |
| 54     | Recibo A con leyenda (ex Recibo M)                          |
| 81     | Tique Factura A                    |
| 82     | Tique Factura B                    |
| 83     | Tique                              |
| 91     | Remito R                           |
| 118    | Tique Factura T                    |
| 201    | Factura de Crédito MiPyMEs (FCE) A |
| 206    | Factura de Crédito MiPyMEs (FCE) B |
| 211    | Factura de Crédito MiPyMEs (FCE) C |

### Tipos de Documento (`DocTipo`)

| Código | Descripción         |
| ------ | ------------------- |
| 80     | CUIT                |
| 86     | CUIL                |
| 87     | DNI                 |
| 89     | Libreta Cívica (LC) |
| 90     | Extranjeros         |
| 91     | Pasaporte           |
| 92     | Documento Mercosur  |
| 99     | Consumidor Final    |

### Conceptos (`Concepto`)

| Código | Descripción           |
| ------ | --------------------- |
| 1      | Productos             |
| 2      | Servicios             |
| 3      | Productos y Servicios |

### Códigos de Alícuota IVA (`Iva[].Id`)

| ID  | Tasa  |
| --- | ----- |
| 3   | 0%    |
| 4   | 10.5% |
| 5   | 21%   |
| 6   | 27%   |
| 7   | 5%    |
| 8   | 2.5%  |

### Respuesta (`CreateVoucherResultDto`)

`createVoucher` y `createNextVoucher` **no lanzan** si ARCA rechaza el comprobante (`Resultado = "R"` o `"P"`): la promesa resuelve igual. Hay que chequear el resultado antes de tratar el comprobante como autorizado.

```ts
interface CreateVoucherResultDto {
  response: CreateVoucherResponseDto; // SOAP crudo de FECAESolicitar
  cae: string; // "" si no fue aprobado
  caeFchVto: string; // "" si no fue aprobado
  resultado?: "A" | "R" | "P";
  observaciones?: Array<{ code: number; msg: string }>;
  errors?: { err?: Array<{ code: number; msg: string }> };
}
```

| Campo | Uso |
| --- | --- |
| `resultado === "A"` / `cae` no vacío | Comprobante autorizado |
| `resultado === "R"` \| `"P"` | Rechazo o parcial: mirá `observaciones` y `errors` |
| `response` | Payload SOAP completo si necesitás más detalle |

Los mismos métodos existen como `createInvoice` y `createNextInvoice` (equivalentes a `createVoucher` y `createNextVoucher`).

### Ejemplo Básico

```ts
const invoice = await arca.electronicBillingService.createVoucher({
  CantReg: 1,
  PtoVta: 1,
  CbteTipo: 6, // Factura B
  Concepto: 1, // Productos
  DocTipo: 99, // Consumidor Final
  DocNro: 0,
  CbteDesde: 1,
  CbteHasta: 1,
  CbteFch: "20240101", // String en formato YYYYMMDD
  ImpTotal: 121,
  ImpTotConc: 0,
  ImpNeto: 100,
  ImpOpEx: 0,
  ImpIVA: 21,
  ImpTrib: 0,
  MonId: "PES",
  MonCotiz: 1,
  Iva: [
    {
      Id: 5, // 21%
      BaseImp: 100,
      Importe: 21,
    },
  ],
});

if (invoice.resultado !== "A" || !invoice.cae) {
  throw new Error(
    `Comprobante no autorizado: ${JSON.stringify(invoice.observaciones ?? invoice.errors)}`,
  );
}

console.log("CAE:", invoice.cae);
console.log("Vencimiento:", invoice.caeFchVto);
```

::: details Ver respuesta completa (aprobada)

```json
{
  "cae": "74154876254185",
  "caeFchVto": "20240111",
  "resultado": "A",
  "response": { "...": "FECAESolicitarResult" }
}
```

:::

---

## Siguiente Comprobante Automático

`createNextVoucher` combina `getLastVoucher` + `createVoucher` en un solo paso. No requiere `CbteDesde` ni `CbteHasta`.

```ts
const invoice = await arca.electronicBillingService.createNextVoucher({
  CantReg: 1,
  PtoVta: 1,
  CbteTipo: 6,
  Concepto: 1,
  DocTipo: 99,
  DocNro: 0,
  CbteFch: "20240501",
  ImpTotal: 121,
  ImpTotConc: 0,
  ImpNeto: 100,
  ImpOpEx: 0,
  ImpIVA: 21,
  ImpTrib: 0,
  MonId: "PES",
  MonCotiz: 1,
  Iva: [{ Id: 5, BaseImp: 100, Importe: 21 }],
});
```

---

## Consultar Último Comprobante

Obtiene el número del último comprobante autorizado para un punto de venta y tipo específico.

```ts
const lastVoucher = await arca.electronicBillingService.getLastVoucher(1, 6);
// getLastVoucher(puntoVenta, tipoComprobante)

if (lastVoucher.cbteNro !== undefined) {
  console.log(`Último comprobante: ${lastVoucher.cbteNro}`);
}
```

---

## Información de Comprobante

Recupera los datos de un comprobante ya emitido.

```ts
const voucherInfo = await arca.electronicBillingService.getVoucherInfo(1, 1, 6);
// getVoucherInfo(nroComprobante, puntoVenta, tipoComprobante)

const arcaErrors = voucherInfo?.errors?.err ?? [];
const notFound = arcaErrors.some((e) => e.code === 602);

if (notFound) {
  console.log("El comprobante no existe.");
} else if (arcaErrors.length > 0) {
  // p. ej. 10202 / 10204: request inválido (número fuera de rango, etc.)
  console.log("ARCA rechazó la consulta:", arcaErrors);
} else if (voucherInfo?.codAutorizacion) {
  console.log("Datos del comprobante:", voucherInfo);
} else {
  // respuesta vacía (sin ResultGet ni Errors)
  console.log("Sin datos ni errores de ARCA.");
}
```

Devuelve todo lo que informa `FECompConsultar`, con los nombres de ARCA en camelCase:

| Campo | Contenido |
| ----- | --------- |
| `ptoVta`, `cbteTipo`, `cbteDesde`, `cbteHasta`, `cbteFch` | Identificación y fecha del comprobante |
| `concepto`, `docTipo`, `docNro`, `condicionIVAReceptorId` | Concepto y receptor |
| `impTotal`, `impTotConc`, `impNeto`, `impOpEx`, `impIVA`, `impTrib` | Importes |
| `fchServDesde`, `fchServHasta`, `fchVtoPago` | Período del servicio y vencimiento del pago |
| `monId`, `monCotiz`, `canMisMonExt` | Moneda |
| `iva`, `tributos` | Alícuotas de IVA (`id`, `baseImp`, `importe`) y tributos (`id`, `desc`, `baseImp`, `alic`, `importe`) |
| `cbtesAsoc`, `periodoAsoc` | Comprobantes o período asociados (notas de crédito y débito) |
| `opcionales`, `compradores`, `actividades` | Datos opcionales, compradores y actividades informados |
| `codAutorizacion`, `emisionTipo`, `fchVto`, `fchProceso`, `resultado` | Autorización (CAE o CAEA) |
| `observaciones`, `observacionesDetalle` | Primera observación como texto, y todas con su código (`code`, `msg`) |

Los campos que ARCA no informa para ese comprobante quedan en `undefined`.

::: tip
`null` ya no significa “no existe”. Cuando el comprobante no está en ARCA (error **602**) o el request es inválido (**10202**, **10204**, …), `getVoucherInfo` devuelve `{ errors }` para poder distinguirlos. Solo vuelve `null` si la respuesta no trae `ResultGet` ni `Errors`.
:::

---

## Tablas de Referencia

Métodos auxiliares para obtener los códigos y tipos disponibles en ARCA.

::: code-group

```ts [Puntos de Venta]
const salesPoints = await arca.electronicBillingService.getSalesPoints();
```

```ts [Tipos Comprobante]
const voucherTypes = await arca.electronicBillingService.getVoucherTypes();
```

```ts [Conceptos]
const conceptTypes = await arca.electronicBillingService.getConceptTypes();
```

```ts [Documentos]
const documentTypes = await arca.electronicBillingService.getDocumentTypes();
```

```ts [Alícuotas]
const aliquotTypes = await arca.electronicBillingService.getAliquotTypes();
```

```ts [Monedas]
const currencies = await arca.electronicBillingService.getCurrencyTypes();
```

```ts [Tributos]
const taxTypes = await arca.electronicBillingService.getTaxTypes();
```

```ts [Opcionales]
const optionalTypes = await arca.electronicBillingService.getOptionalTypes();
```

```ts [IVA Receptor]
const ivaReceptorTypes =
  await arca.electronicBillingService.getIvaReceptorTypes();
// Parámetro opcional: claseCmp (string)
```

```ts [Países]
const countries = await arca.electronicBillingService.getCountries();
```

```ts [Actividades]
const activities = await arca.electronicBillingService.getActivities();
```

```ts [Cotización]
const quotation = await arca.electronicBillingService.getQuotation("DOL");
```

```ts [Máx. registros]
const maxRecords =
  await arca.electronicBillingService.getMaxRecordsPerRequest();
```

:::

---

## CAEA (Código de Autorización Electrónico Anticipado)

El flujo CAEA permite emitir comprobantes sin solicitar CAE en cada operación, usando un código anticipado por quincena.

### Periodo y orden

- `period`: entero `YYYYMM` (ej. `202406` para junio 2024).
- `order`: `1` (1.ª quincena) o `2` (2.ª quincena).

```ts
const period = 202406;
const order = 1;

const caeaResponse = await arca.electronicBillingService.getCaea(period, order);
const caea = caeaResponse.resultGet?.caea;
```

### Consultar CAEA vigente

```ts
const consulted = await arca.electronicBillingService.consultCaea(period, order);
```

### Sin movimiento en un punto de venta

```ts
const informed = await arca.electronicBillingService.informCaeaNoMovement(
  caea,
  puntoVenta,
);

const status = await arca.electronicBillingService.consultCaeaNoMovement(
  caea,
  puntoVenta,
);
```

### Informar comprobante con CAEA

`informCaeaUsage` recibe el payload del comprobante (misma forma que `createVoucher`) más el código CAEA.

Para puntos de venta CAEA de **contingencia**, ARCA exige `CbteFchHsGen` (fecha-hora de generación, `yyyymmddhhmiss`, 14 dígitos). Si el PV no es de contingencia, no lo envíes (error 1442). Desde la [RG 5782](https://www.arca.gob.ar/ws/documentacion/manuales/manual-desarrollador-ARCA-COMPG.pdf) (vigencia 01/08/2026) todos los PV CAEA pasan a contingencia y el campo es obligatorio.

```ts
const usage = await arca.electronicBillingService.informCaeaUsage(
  {
    CantReg: 1,
    PtoVta: 1,
    CbteTipo: 6,
    Concepto: 1,
    DocTipo: 99,
    DocNro: 0,
    CbteDesde: 1,
    CbteHasta: 1,
    CbteFch: "20240615",
    CbteFchHsGen: "20240615143022", // yyyymmddhhmiss — obligatorio en PV contingencia
    ImpTotal: 121,
    ImpTotConc: 0,
    ImpNeto: 100,
    ImpOpEx: 0,
    ImpIVA: 21,
    ImpTrib: 0,
    MonId: "PES",
    MonCotiz: 1,
    Iva: [{ Id: 5, BaseImp: 100, Importe: 21 }],
  },
  caea,
);
```

::: tip Validaciones ARCA (`CbteFchHsGen`)
- **1440**: PV de contingencia CAEA → el campo es obligatorio.
- **1441**: formato inválido (debe ser `yyyymmddhhmiss`).
- **1442**: PV que no es de contingencia → no informar el campo.
- **1445**: `CbteFch` debe estar en N±5 (concepto 1) o N±10 (concepto 2/3) respecto de la fecha de `CbteFchHsGen`.
:::

::: info Disponibilidad en homologación
CAEA puede no estar habilitado para todos los periodos en testing. La respuesta incluye `errors` estructurados de AFIP cuando el código no está disponible.
:::

---

## Estado del Servidor

Verifica si los servicios de ARCA están operativos.

```ts
const status = await arca.electronicBillingService.getServerStatus();
console.log(status);
```
