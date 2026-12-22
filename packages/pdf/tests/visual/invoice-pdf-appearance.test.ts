import { InvoiceData } from "@src/types/invoice-data.types";
import { generatePdf } from "./helpers/generate-pdf";
import {
  expectA4PortraitScreenshot,
  inspectPdfAppearance,
} from "./helpers/pdf-appearance";

const emisor = {
  razonSocial: "EMPRESA TEST S.A.",
  domicilioComercial: "Av. Test 123 - C1000AAA - CABA",
  condicionIva: "IVA Responsable Inscripto",
  cuit: "30714578902",
  iibb: "901-234567-3",
  fechaInicioActividades: "20150315",
};

const facturaA: InvoiceData = {
  emisor,
  receptor: {
    razonSocial: "CLIENTE TEST S.R.L.",
    domicilio: "Calle Falsa 456 - Rosario",
    condicionIva: "IVA Responsable Inscripto",
    documentoTipo: "CUIT",
    documentoNro: "30712345678",
  },
  cbteTipo: 1,
  cbteLetra: "A",
  puntoVenta: 3,
  cbteDesde: 1001,
  cbteHasta: 1001,
  cbteFecha: "20260510",
  concepto: 1,
  moneda: "PES",
  condicionVenta: "Contado",
  items: [
    {
      codigo: "SRV-001",
      descripcion: "Servicio de consultoría",
      cantidad: 10,
      unidadMedida: "horas",
      precioUnitario: 5000,
      bonificacion: 0,
      subtotal: 50000,
      alicuotaIva: 21,
    },
  ],
  importeNetoGravado: 50000,
  importeIva: 10500,
  iva: [{ id: 5, descripcion: "21%", baseImponible: 50000, importe: 10500 }],
  importeTotal: 60500,
  cae: "72643218900001",
  caeFechaVencimiento: "20260520",
};

const facturaE: InvoiceData = {
  emisor,
  receptor: {
    razonSocial: "EMPRESA EXTERIOR DE PRUEBA",
    domicilio: "1234 Market St, San Francisco, CA 94103, USA",
    condicionIva: "Cliente del Exterior",
    documentoTipo: "CUIT",
    documentoNro: "55000000000",
    cuitPais: "55000002126 (ESTADOS UNIDOS - Persona Jurídica)",
    idImpositivo: "261907945",
  },
  cbteTipo: 19,
  cbteLetra: "E",
  puntoVenta: 3,
  cbteDesde: 42,
  cbteHasta: 42,
  cbteFecha: "20260510",
  concepto: 1,
  moneda: "DOL",
  cotizacion: 1180.552,
  condicionIvaExportacion: "IVA EXENTO OPERACIÓN DE EXPORTACIÓN",
  divisa: "USD - Dólar Estadounidense",
  destinoComprobante: "ESTADOS UNIDOS",
  formaPago: "Transferencia SWIFT",
  fechaPago: "20260610",
  incoterms: "FOB",
  items: [
    {
      codigo: "1",
      descripcion: "Producto exportación",
      cantidad: 1,
      unidadMedida: "unidades",
      precioUnitario: 1500,
      subtotal: 1500,
    },
  ],
  importeNetoGravado: 1500,
  importeIva: 0,
  importeTotal: 1500,
  cae: "72643218900099",
  caeFechaVencimiento: "20260520",
};

describe("Invoice PDF appearance (real Puppeteer)", () => {
  it("renders Factura A content on a readable A4 page", async () => {
    const pdf = await generatePdf(facturaA);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");

    const appearance = await inspectPdfAppearance(pdf, {
      artifactName: "factura-a",
    });

    expect(appearance.pageCount).toBeGreaterThanOrEqual(1);
    expect(appearance.text).toContain("FACTURA A");
    expect(appearance.text).toContain("EMPRESA TEST S.A.");
    expect(appearance.text).toContain("CLIENTE TEST S.R.L.");
    expect(appearance.text).toContain("Servicio de consultoría");
    expect(appearance.text).toContain("10 horas");
    expect(appearance.text).toContain("$ 5.000,00");
    expect(appearance.text).toContain("$ 60.500,00");
    expect(appearance.text).toContain("CAE N°: 72643218900001");
    expect(appearance.text).toContain("ORIGINAL");

    expectA4PortraitScreenshot(appearance.screenshot);
  });

  it("renders Factura E with correct quantity, currency and exchange rate", async () => {
    const pdf = await generatePdf(facturaE);
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");

    const appearance = await inspectPdfAppearance(pdf, {
      artifactName: "factura-e-dol",
    });

    expect(appearance.pageCount).toBeGreaterThanOrEqual(1);
    expect(appearance.text).toContain("FACTURA E");
    expect(appearance.text).toContain("Producto exportación");
    expect(appearance.text).toContain("Precio Unit. (USD)");
    expect(appearance.text).toContain("US$ 1.500,00");
    // Quantity must not be formatted as a peso amount (false positive: "US$ 1.500,00" contains "$ 1.500,00").
    expect(appearance.text).not.toContain("$ 1,00");
    expect(appearance.text).not.toMatch(/(?<!US)\$ 1\.500,00/);
    expect(appearance.text).toContain("Tipo de Cambio: 1.180,552");
    expect(appearance.text).toContain("Importe Total:");
    expect(appearance.text).not.toContain("Importe Total: USD");
    expect(appearance.text).toContain("FOB");
    expect(appearance.text).toContain("Transferencia SWIFT");

    expectA4PortraitScreenshot(appearance.screenshot);
  });

  it("renders Factura A in DOL with unit prices in US$", async () => {
    const data: InvoiceData = {
      ...facturaA,
      moneda: "DOL",
      cotizacion: 1200,
      items: [
        {
          codigo: "SRV-001",
          descripcion: "Servicio en dólares",
          cantidad: 2,
          unidadMedida: "unidades",
          precioUnitario: 1500,
          bonificacion: 0,
          subtotal: 3000,
          alicuotaIva: 21,
        },
      ],
      importeNetoGravado: 3000,
      importeIva: 630,
      iva: [{ id: 5, descripcion: "21%", baseImponible: 3000, importe: 630 }],
      importeTotal: 3630,
    };

    const pdf = await generatePdf(data);
    const appearance = await inspectPdfAppearance(pdf, {
      artifactName: "factura-a-dol",
    });

    expect(appearance.text).toContain("US$ 1.500,00");
    expect(appearance.text).toContain("US$ 3.630,00");
    expect(appearance.text).toContain("tipo de cambio consignado de 1.200,00");
    expect(appearance.text).not.toMatch(/(?<!US)\$ 1\.500,00/);
    expectA4PortraitScreenshot(appearance.screenshot);
  });
});
