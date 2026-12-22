import {
  InvoiceDocument,
  defaultTemplateSource,
} from "@src/templates/arca-default";
import { compileTemplate } from "@src/templates/engine";
import { InvoiceData, ResolvedPdfOptions } from "@src/types/invoice-data.types";

// ── Shared test data ──

const baseEmisor = {
  razonSocial: "EMPRESA TEST S.A.",
  domicilioComercial: "Av. Test 123 - C1000AAA - CABA",
  condicionIva: "IVA Responsable Inscripto",
  cuit: "30714578902",
  iibb: "901-234567-3",
  fechaInicioActividades: "20150315",
};

const baseReceptor = {
  razonSocial: "CLIENTE TEST S.R.L.",
  domicilio: "Calle Falsa 456 - S2000BFA - Rosario",
  condicionIva: "IVA Responsable Inscripto",
  documentoTipo: "CUIT",
  documentoNro: "30712345678",
};

const baseOptions: ResolvedPdfOptions = {
  pageSize: "A4",
  margin: 10,
  includeQr: true,
  copy: "ORIGINAL",
};

function makeInvoice(overrides: Partial<InvoiceData> = {}): InvoiceData {
  return {
    emisor: baseEmisor,
    receptor: baseReceptor,
    cbteTipo: 1,
    cbteLetra: "A",
    puntoVenta: 3,
    cbteDesde: 1001,
    cbteHasta: 1001,
    cbteFecha: "20260510",
    concepto: 1,
    moneda: "PES",
    cotizacion: 1,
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
    ...overrides,
  };
}

describe("InvoiceDocument", () => {
  // ── Structure ──

  describe("HTML structure", () => {
    it("should return valid HTML document", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("<!DOCTYPE html>");
      expect(html).toContain("<html>");
      expect(html).toContain("</html>");
    });

    it("should include page and content wrappers", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain('class="page"');
      expect(html).toContain('class="content"');
    });
  });

  // ── Banner (copy type) ──

  describe("banner", () => {
    it("should show ORIGINAL by default", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("ORIGINAL");
    });

    it("should show DUPLICADO when specified", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: { ...baseOptions, copy: "DUPLICADO" },
      });
      expect(html).toContain("DUPLICADO");
    });

    it("should show TRIPLICADO when specified", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: { ...baseOptions, copy: "TRIPLICADO" },
      });
      expect(html).toContain("TRIPLICADO");
    });
  });

  // ── Header / Emisor ──

  describe("emisor data", () => {
    it("should render emisor razón social", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("EMPRESA TEST S.A.");
    });

    it("should render emisor domicilio", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Av. Test 123 - C1000AAA - CABA");
    });

    it("should render formatted CUIT", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("30-71457890-2");
    });

    it("should render IIBB number", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("901-234567-3");
    });

    it("should render formatted inicio de actividades", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("15/03/2015");
    });

    it("should render contacto when present", () => {
      const data = makeInvoice({
        emisor: { ...baseEmisor, contacto: "info@test.com" },
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("info@test.com");
    });

    it("should not render contacto element when absent", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      // The CSS class exists in the stylesheet, but no element should use it
      const bodyContent = html.split("<body>")[1];
      expect(bodyContent).not.toContain('class="emisor-extra"');
    });
  });

  // ── Voucher info ──

  describe("voucher info", () => {
    it("should render comprobante type and letter", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("FACTURA A");
    });

    it("should render formatted voucher number", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("00003-00001001");
    });

    it("should render formatted date", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("10/05/2026");
    });

    it("should render letter box with cbteLetra", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain('class="letter-box">A</div>');
    });

    it("should render COD for cbteTipo", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("COD.1");
    });

    it("should render NOTA DE CRÉDITO for cbteTipo 3", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ cbteTipo: 3 }),
        options: baseOptions,
      });
      expect(html).toContain("NOTA DE CRÉDITO");
    });

    it("should use cbteDescripcion when provided", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ cbteDescripcion: "RECIBO" }),
        options: baseOptions,
      });
      expect(html).toContain("RECIBO");
    });
  });

  // ── Receptor ──

  describe("receptor data", () => {
    it("should render receptor razón social", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("CLIENTE TEST S.R.L.");
    });

    it("should render receptor domicilio", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Calle Falsa 456 - S2000BFA - Rosario");
    });

    it("should render '- -' when domicilio is missing", () => {
      const data = makeInvoice({
        receptor: { ...baseReceptor, domicilio: undefined },
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("- -");
    });

    it("should render formatted CUIT for receptor", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("30-71234567-8");
    });

    it("should render DNI without CUIT formatting", () => {
      const data = makeInvoice({
        receptor: {
          ...baseReceptor,
          documentoTipo: "DNI",
          documentoNro: "32456789",
        },
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("32456789");
    });

    it("should render condición frente al IVA", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("IVA Responsable Inscripto");
    });

    it("should render condición de venta", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Cond. Venta:");
      expect(html).toContain("Contado");
    });

    it("should render vencimiento de pago when present", () => {
      const data = makeInvoice({
        condicionVenta: "Cuenta Corriente",
        fechaVtoPago: "20260610",
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Cond. Venta:");
      expect(html).toContain("Cuenta Corriente");
      expect(html).toContain("Vencimiento de pago:");
      expect(html).toContain("10/06/2026");
    });

    it("should render fechaVtoPago without condicionVenta", () => {
      const data = makeInvoice({
        condicionVenta: undefined,
        fechaVtoPago: "20260610",
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).not.toContain("Cond. Venta:");
      expect(html).toContain("Vencimiento de pago:");
      expect(html).toContain("10/06/2026");
    });
  });

  // ── Período de servicio ──

  describe("service period", () => {
    it("should not render period for concepto 1 (productos)", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ concepto: 1 }),
        options: baseOptions,
      });
      expect(html).not.toContain("Período facturado");
    });

    it("should render period for concepto 2 (servicios)", () => {
      const data = makeInvoice({
        concepto: 2,
        fechaServicioDesde: "20260401",
        fechaServicioHasta: "20260430",
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Período facturado:");
      expect(html).toContain("01/04/2026");
      expect(html).toContain("30/04/2026");
    });

    it("should render period for concepto 3 (productos y servicios)", () => {
      const data = makeInvoice({
        concepto: 3,
        fechaServicioDesde: "20260301",
        fechaServicioHasta: "20260430",
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Período facturado:");
    });

    it("should render period without divisa in period line", () => {
      const data = makeInvoice({
        concepto: 2,
        moneda: "PES",
        cotizacion: 1,
        fechaServicioDesde: "20260401",
        fechaServicioHasta: "20260430",
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Período facturado:");
      expect(html).toContain("01/04/2026");
      expect(html).toContain("30/04/2026");
    });
  });

  // ── Items table ──

  describe("items table", () => {
    describe("Factura A headers", () => {
      it("should have 7 columns including %IVA", () => {
        const html = InvoiceDocument({
          data: makeInvoice(),
          options: baseOptions,
        });
        expect(html).toContain("Cantidad");
        expect(html).toContain("Producto / Servicio");
        expect(html).toContain("Precio unit");
        expect(html).toContain("%Bonif.");
        expect(html).toContain("$ Bonif.");
        expect(html).toContain("%IVA");
        expect(html).toContain("Subtotal s/IVA");
      });
    });

    describe("Factura B headers", () => {
      it("should have 6 columns without %IVA", () => {
        const data = makeInvoice({ cbteLetra: "B", cbteTipo: 6 });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain("Precio Unit.");
        expect(html).not.toContain("%IVA");
        expect(html).not.toContain("Subtotal s/IVA");
        expect(html).toContain("Subtotal");
      });
    });

    describe("Factura C headers", () => {
      it("should have 6 columns without %IVA", () => {
        const data = makeInvoice({ cbteLetra: "C", cbteTipo: 11 });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).not.toContain("%IVA");
        expect(html).toContain("Subtotal");
      });
    });

    it("should render item description", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Servicio de consultoría");
    });

    it("should render quantity with unit", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("10 horas");
    });

    it("should render formatted price", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("$\u00a05.000,00");
    });

    it("should render unit price in invoice currency for DOL", () => {
      const data = makeInvoice({
        moneda: "DOL",
        cotizacion: 1200,
        items: [
          {
            descripcion: "Servicio exportación local",
            cantidad: 2,
            unidadMedida: "unidades",
            precioUnitario: 1500,
            subtotal: 3000,
            alicuotaIva: 21,
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("US$\u00a01.500,00");
      expect(html).not.toContain("$ 1.500,00");
    });

    it("should render bonificacion percentage", () => {
      const data = makeInvoice({
        items: [
          {
            descripcion: "Item con bonif",
            cantidad: 1,
            unidadMedida: "unidades",
            precioUnitario: 10000,
            bonificacion: 15,
            subtotal: 8500,
            alicuotaIva: 21,
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("15%");
    });

    it("should use importeBonificacion override when provided", () => {
      const data = makeInvoice({
        items: [
          {
            descripcion: "Item override",
            cantidad: 5,
            unidadMedida: "unidades",
            precioUnitario: 1000,
            bonificacion: 10,
            importeBonificacion: 999.99,
            subtotal: 4000.01,
            alicuotaIva: 21,
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("$ 999,99");
    });

    it("should calculate bonificacion when importeBonificacion is not provided", () => {
      const data = makeInvoice({
        items: [
          {
            descripcion: "Item sin override",
            cantidad: 10,
            unidadMedida: "unidades",
            precioUnitario: 1000,
            bonificacion: 15,
            subtotal: 8500,
            alicuotaIva: 21,
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("$ 1.500,00");
    });

    it("should render IVA alicuota for Factura A", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("21%");
    });

    it("should render formatted subtotal", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("$ 50.000,00");
    });

    it("should render multiple items", () => {
      const data = makeInvoice({
        items: [
          {
            descripcion: "Item uno",
            cantidad: 1,
            unidadMedida: "unidades",
            precioUnitario: 1000,
            subtotal: 1000,
            alicuotaIva: 21,
          },
          {
            descripcion: "Item dos",
            cantidad: 2,
            unidadMedida: "kg",
            precioUnitario: 500,
            subtotal: 1000,
            alicuotaIva: 10.5,
          },
          {
            descripcion: "Item tres",
            cantidad: 3,
            unidadMedida: "horas",
            precioUnitario: 300,
            subtotal: 900,
            alicuotaIva: 21,
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Item uno");
      expect(html).toContain("Item dos");
      expect(html).toContain("Item tres");
      expect(html).toContain("2 kg");
      expect(html).toContain("10.5%");
    });
  });

  // ── Totals ──

  describe("totals", () => {
    describe("Factura A totals", () => {
      it("should show importe neto gravado", () => {
        const html = InvoiceDocument({
          data: makeInvoice(),
          options: baseOptions,
        });
        expect(html).toContain("Importe Neto Gravado:");
        expect(html).toContain("$ 50.000,00");
      });

      it("should show IVA breakdown by alicuota", () => {
        const data = makeInvoice({
          iva: [
            { id: 5, descripcion: "21%", baseImponible: 40000, importe: 8400 },
            {
              id: 4,
              descripcion: "10.5%",
              baseImponible: 10000,
              importe: 1050,
            },
          ],
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain("IVA 21%");
        expect(html).toContain("IVA 10.5%");
      });

      it("should show all standard IVA aliquots", () => {
        const data = makeInvoice({ iva: undefined, importeIva: 10500 });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain("IVA 27%:");
        expect(html).toContain("IVA 21%:");
        expect(html).toContain("IVA 10.5%:");
        expect(html).toContain("IVA 5%:");
        expect(html).toContain("IVA 2.5%:");
        expect(html).toContain("IVA 0%:");
      });

      it("should show IVA 21% amount from iva array", () => {
        const data = makeInvoice();
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain("IVA 21%:");
        expect(html).toContain("$ 10.500,00");
      });

      it("should show IVA 0 for aliquots not in iva array", () => {
        const data = makeInvoice();
        const html = InvoiceDocument({ data, options: baseOptions });
        // 27% not in iva array, should show $ 0,00 for it
        expect(html).toContain("IVA 27%:");
      });

      it("should show $ 0,00 for No gravados/Exentos when not set", () => {
        const html = InvoiceDocument({
          data: makeInvoice(),
          options: baseOptions,
        });
        const matches = html.match(/\$[\s\u00a0]0,00/g);
        // Bonificación General + No gravados + Exentos + Otros Tributos = at least 4
        expect(matches!.length).toBeGreaterThanOrEqual(4);
      });
    });

    describe("Factura B totals", () => {
      it("should show Subtotal instead of Importe neto gravado", () => {
        const data = makeInvoice({
          cbteLetra: "B",
          cbteTipo: 6,
          importeIva: 0,
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain(">Subtotal<");
        expect(html).not.toContain("Importe neto gravado");
      });

      it("should not show IVA breakdown", () => {
        const data = makeInvoice({
          cbteLetra: "B",
          cbteTipo: 6,
          importeIva: 0,
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).not.toContain("IVA 21%");
        expect(html).not.toContain("No gravados");
      });
    });

    describe("Factura C totals", () => {
      it("should show Subtotal instead of Importe Neto Gravado", () => {
        const data = makeInvoice({
          cbteLetra: "C",
          cbteTipo: 11,
          importeIva: 0,
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain(">Subtotal<");
        expect(html).not.toContain("Importe Neto Gravado:");
      });

      it("should show Importe Otros Tributos without the tributos table", () => {
        const data = makeInvoice({
          cbteLetra: "C",
          cbteTipo: 11,
          importeIva: 0,
          importeTributos: 1500,
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain("Importe Otros Tributos:");
        expect(html).toContain("$ 1.500,00");
        expect(html).not.toContain("Otros Tributos</td>");
      });

      it("should keep Importe Neto Gravado on non-A/B/C/E letters", () => {
        // Types 51–54 remap to A via legends; use an arbitrary letter to hit the fallback branch.
        const data = makeInvoice({
          cbteLetra: "X",
          cbteTipo: 1,
          importeIva: 0,
        });
        const html = InvoiceDocument({ data, options: baseOptions });
        expect(html).toContain(
          'totals-label">Importe Neto Gravado:</span>',
        );
        expect(html).not.toContain('totals-label">Subtotal:</span>');
      });
    });

    it("should show Importe Otros Tributos", () => {
      const data = makeInvoice({ importeTributos: 15000 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Importe Otros Tributos");
      expect(html).toContain("$ 15.000,00");
    });

    it("should show Importe Total", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Importe Total");
      expect(html).toContain("$ 60.500,00");
    });

    it("should show number in words (Son ...)", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Son PESOS ARGENTINOS (ARS)");
      expect(html).toContain("SESENTA MIL QUINIENTOS CON 00/100");
    });
  });

  // ── Tributos ──

  describe("tributos section", () => {
    it("should not render tributos when none present", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("Detalle de otros tributos");
    });

    it("should render each tributo from data with its amount", () => {
      const data = makeInvoice({
        tributos: [
          {
            id: 99,
            descripcion: "Percepción IIBB CABA",
            baseImponible: 50000,
            alicuota: 3,
            importe: 1500,
          },
          {
            id: 6,
            descripcion: "Percepción IVA",
            baseImponible: 50000,
            alicuota: 1,
            importe: 500,
          },
        ],
        importeTributos: 2000,
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Otros Tributos");
      expect(html).toContain("Percepción IIBB CABA");
      expect(html).toContain("Percepción IVA");
      expect(html).toContain("$ 1.500,00");
      expect(html).toContain("$ 500,00");
      expect(html).toContain("$ 2.000,00");
      expect(html).not.toContain("Per./Ret. de Impuesto a las Ganancias");
    });

    it("should show all 5 placeholder tributo rows when none are provided", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Per./Ret. de Impuesto a las Ganancias");
      expect(html).toContain("Per./Ret. de IVA");
      expect(html).toContain("Per./Ret. Ingresos Brutos");
      expect(html).toContain("Impuestos Internos");
      expect(html).toContain("Impuestos Municipales");
    });
  });

  // ── CAE / QR section ──

  describe("CAE and QR", () => {
    it("should render CAE number", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("CAE N°: 72643218900001");
    });

    it("should render CAE vencimiento date formatted", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("20/05/2026");
    });

    it("should render ARCA block", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("ARCA");
      expect(html).toContain("Comprobante Autorizado");
    });

    it("should render QR image when qrDataUrl provided", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
        qrDataUrl: "data:image/png;base64,ABC123",
      });
      expect(html).toContain('src="data:image/png;base64,ABC123"');
      expect(html).toContain('class="qr-img"');
    });

    it("should not render QR image when qrDataUrl is undefined", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
        qrDataUrl: undefined,
      });
      expect(html).not.toContain('class="qr-img"');
    });
  });

  // ── Observaciones ──

  describe("observaciones", () => {
    it("should render observaciones when present", () => {
      const data = makeInvoice({ observaciones: "Nota importante de prueba" });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Observaciones: Nota importante de prueba");
    });

    it("should not render observaciones when absent", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("Observaciones:");
    });
  });

  // ── Comprobantes asociados ──

  describe("comprobantes asociados", () => {
    it("should not render when no cbtesAsociados", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("Comprobantes asociados");
    });

    it("should render associated voucher info", () => {
      const data = makeInvoice({
        cbteTipo: 3,
        cbtesAsociados: [
          {
            tipo: 1,
            puntoVenta: 1,
            numero: 487,
            cuit: "30711223344",
            fecha: "20260501",
          },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("Comprobantes asociados:");
      expect(html).toContain("FACTURA");
      expect(html).toContain("00001-00000487");
      expect(html).toContain("01/05/2026");
    });

    it("should render multiple associated vouchers", () => {
      const data = makeInvoice({
        cbtesAsociados: [
          { tipo: 1, puntoVenta: 1, numero: 100 },
          { tipo: 1, puntoVenta: 1, numero: 101 },
        ],
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("00001-00000100");
      expect(html).toContain("00001-00000101");
    });
  });

  // ── Currency handling ──

  describe("currency", () => {
    it("should use $ for PES", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ moneda: "PES" }),
        options: baseOptions,
      });
      expect(html).toContain("$ 60.500,00");
    });

    it("should use US$ for DOL", () => {
      const data = makeInvoice({ moneda: "DOL", cotizacion: 1200 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("US$");
    });

    it("should show correct currency name in Son line", () => {
      const data = makeInvoice({ moneda: "DOL", importeTotal: 100 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("DÓLARES ESTADOUNIDENSES (USD)");
    });

    it("should show conversion line with full cotizacion for non-E foreign currency", () => {
      const data = makeInvoice({
        moneda: "DOL",
        cotizacion: 1180.552,
        importeTotal: 100,
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("tipo de cambio consignado de 1.180,552");
    });
  });

  // ── Number to words ──

  describe("number to words", () => {
    it("should convert 0 correctly", () => {
      const data = makeInvoice({ importeTotal: 0 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("CERO CON 00/100");
    });

    it("should convert integer correctly", () => {
      const data = makeInvoice({ importeTotal: 1000 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("MIL CON 00/100");
    });

    it("should convert with cents", () => {
      const data = makeInvoice({ importeTotal: 1234.56 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("MIL DOSCIENTOS TREINTA Y CUATRO CON 56/100");
    });

    it("should convert millions", () => {
      const data = makeInvoice({ importeTotal: 2500000 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("DOS MILLONES QUINIENTOS MIL CON 00/100");
    });

    it("should convert 100 as CIEN", () => {
      const data = makeInvoice({ importeTotal: 100 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("CIEN CON 00/100");
    });

    it("should convert 1000000 as UN MILLÓN", () => {
      const data = makeInvoice({ importeTotal: 1000000 });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("UN MILLÓN CON 00/100");
    });
  });

  // ── Factura E (Exportación) ──

  describe("Factura E", () => {
    const makeExportInvoice = (overrides: Partial<InvoiceData> = {}) =>
      makeInvoice({
        cbteTipo: 19,
        cbteLetra: "E",
        moneda: "DOL",
        cotizacion: 1391.5,
        condicionIvaExportacion: "IVA EXENTO OPERACIÓN DE EXPORTACIÓN",
        divisa: "USD - Dólar Estadounidense",
        destinoComprobante: "ESTADOS UNIDOS",
        formaPago: "Transferencia SWIFT - Moneda Extranjera",
        fechaPago: "20260610",
        importeIva: 0,
        ...overrides,
        receptor: {
          razonSocial: "EMPRESA EXTERIOR DE PRUEBA",
          domicilio: "1234 Market St, San Francisco, CA 94103, USA",
          condicionIva: "Cliente del Exterior",
          documentoTipo: "CUIT",
          documentoNro: "55000000000",
          cuitPais: "55000002126 (ESTADOS UNIDOS - Persona Jurídica)",
          idImpositivo: "261907945",
          ...(overrides.receptor || {}),
        },
      });

    it("should show Señor(es) instead of Razón Social in receptor", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Señor(es):");
      expect(html).toContain("EMPRESA EXTERIOR DE PRUEBA");
    });

    it("should show CUIT País", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("CUIT País:");
      expect(html).toContain("55000002126 (ESTADOS UNIDOS - Persona Jurídica)");
    });

    it("should show ID Impositivo", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("ID Impositivo:");
      expect(html).toContain("261907945");
    });

    it("should show Divisa", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Divisa:");
      expect(html).toContain("USD - Dólar Estadounidense");
    });

    it("should show Destino del Comprobante", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Destino del Comprobante:");
      expect(html).toContain("ESTADOS UNIDOS");
    });

    it("should show Forma de Pago row", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Forma de Pago:");
      expect(html).toContain("Transferencia SWIFT");
    });

    it("should show Fecha de Pago", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Fecha de Pago:");
      expect(html).toContain("10/06/2026");
    });

    it("should omit Incoterms label when not provided", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ incoterms: undefined }),
        options: baseOptions,
      });
      expect(html).not.toContain("Incoterms:");
    });

    it("should show export items table with Ítem column", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("Ítem");
      expect(html).toContain("Descripción");
      expect(html).toContain("Precio Unit. (USD)");
      expect(html).toContain("Total por ítem (USD)");
    });

    it("should render cantidad without currency and unit price in invoice currency", () => {
      const data = makeExportInvoice({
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
        importeTotal: 1500,
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).not.toContain("$ 1,00");
      expect(html).not.toContain("$\u00a01,00");
      expect(html).toMatch(/>1</);
      expect(html).toContain("US$\u00a01.500,00");
    });

    it("should show Tipo de Cambio without currency symbol and with full decimals", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ cotizacion: 1180.552 }),
        options: baseOptions,
      });
      expect(html).toContain("Tipo de Cambio:");
      expect(html).toContain("1.180,552");
      expect(html).not.toContain("Tipo de Cambio:</b> $");
    });

    it("should omit Tipo de Cambio when cotizacion is missing", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ cotizacion: undefined }),
        options: baseOptions,
      });
      expect(html).not.toContain("Tipo de Cambio:");
    });

    it("should render incoterms value", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ incoterms: "FOB" }),
        options: baseOptions,
      });
      expect(html).toContain("Incoterms:");
      expect(html).toContain("FOB");
    });

    it("should omit payment table when formaPago is missing", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ formaPago: undefined }),
        options: baseOptions,
      });
      expect(html).not.toContain("Forma de Pago:");
      expect(html).not.toContain("Fecha de Pago:");
    });

    it("should show condicionIvaExportacion in header", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).toContain("IVA EXENTO OPERACIÓN DE EXPORTACIÓN");
    });

    it("should NOT show tributos table", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("Otros Tributos");
    });

    it("should NOT show IVA breakdown", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("IVA 21%");
    });

    it("should show Importe Total once with currency only in the value", () => {
      const html = InvoiceDocument({
        data: makeExportInvoice({ importeTotal: 700 }),
        options: baseOptions,
      });
      expect(html).toContain("Importe Total:");
      expect(html).not.toContain("Importe Total: USD");
      expect(html).toContain("US$\u00a0700,00");
    });
  });

  // ── Default template source ──

  describe("defaultTemplateSource", () => {
    it("should export the raw Handlebars source", () => {
      expect(typeof defaultTemplateSource).toBe("string");
      expect(defaultTemplateSource).toContain("{{");
      expect(defaultTemplateSource).toContain("data.emisor.razonSocial");
    });

    it("should be compilable and produce same output as InvoiceDocument", () => {
      const render = compileTemplate(defaultTemplateSource);
      const props = { data: makeInvoice(), options: baseOptions };
      const fromExport = InvoiceDocument(props);
      const fromCompiled = render(props);
      expect(fromCompiled).toBe(fromExport);
    });
  });

  // ── Logo ──

  describe("logo", () => {
    it("should render logo img when provided", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: { ...baseOptions, logo: "data:image/png;base64,LOGO123" },
      });
      expect(html).toContain('src="data:image/png;base64,LOGO123"');
    });

    it("should not render logo img when not provided", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("<img");
    });

    it("should use custom logoWidth", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: {
          ...baseOptions,
          logo: "data:image/png;base64,X",
          logoWidth: 100,
        },
      });
      expect(html).toContain("width:100px");
    });

    it("should default logoWidth to 60", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: { ...baseOptions, logo: "data:image/png;base64,X" },
      });
      expect(html).toContain("width:60px");
    });
  });

  // ── importeTotalPesos override ──

  describe("importeTotalPesos override", () => {
    it("should use importeTotalPesos when provided for foreign currency", () => {
      const data = makeInvoice({
        moneda: "DOL",
        cotizacion: 1200,
        importeTotal: 100,
        importeTotalPesos: 125000,
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("$ 125.000,00");
      expect(html).not.toContain("$ $");
    });

    it("should fallback to importeTotal * cotizacion when importeTotalPesos is not provided", () => {
      const data = makeInvoice({
        moneda: "DOL",
        cotizacion: 1200,
        importeTotal: 100,
      });
      const html = InvoiceDocument({ data, options: baseOptions });
      expect(html).toContain("$ 120.000,00");
      expect(html).not.toContain("$ $");
    });
  });

  // ── Leyendas obligatorias ──

  describe("leyendas", () => {
    const consumidorFinal = {
      ...baseReceptor,
      razonSocial: "CONSUMIDOR FINAL",
      condicionIva: "Consumidor Final",
      condicionIvaId: 5,
      documentoTipo: "DNI",
      documentoNro: "30111222",
    };

    function facturaB(overrides: Partial<InvoiceData> = {}): InvoiceData {
      return makeInvoice({
        cbteTipo: 6,
        cbteLetra: "B",
        receptor: consumidorFinal,
        importeNetoGravado: 60500,
        importeIva: 10500,
        ...overrides,
      });
    }

    it("should not render any legend for an invoice without the new fields", () => {
      const html = InvoiceDocument({
        data: makeInvoice(),
        options: baseOptions,
      });
      expect(html).not.toContain("Transparencia Fiscal");
      expect(html).not.toContain("Ley Nº 27.618");
      expect(html).not.toContain('class="voucher-legend"');
      expect(html).not.toContain('class="legends"');
    });

    it("should render the transparency regime for consumidor final", () => {
      const html = InvoiceDocument({ data: facturaB(), options: baseOptions });
      expect(html).toContain(
        "Régimen de Transparencia Fiscal al Consumidor (Ley 27.743)",
      );
      expect(html).toContain(
        "<span>IVA Contenido:</span><span>$\u00a010.500,00</span>",
      );
      expect(html).toContain(
        "<span>Otros Impuestos Nacionales Indirectos:</span><span>$\u00a00,00</span>",
      );
    });

    it("should sum tributos 1 and 4 as otros impuestos nacionales indirectos", () => {
      const html = InvoiceDocument({
        data: facturaB({
          tributos: [
            {
              id: 1,
              descripcion: "Impuestos nacionales",
              baseImponible: 1000,
              alicuota: 1,
              importe: 10,
            },
            {
              id: 4,
              descripcion: "Impuestos Internos",
              baseImponible: 1000,
              alicuota: 2,
              importe: 20,
            },
            {
              id: 2,
              descripcion: "Impuestos provinciales",
              baseImponible: 1000,
              alicuota: 3,
              importe: 30,
            },
          ],
        }),
        options: baseOptions,
      });
      expect(html).toContain(
        "<span>Otros Impuestos Nacionales Indirectos:</span><span>$\u00a030,00</span>",
      );
    });

    it("should not render the transparency regime for responsable inscripto", () => {
      const html = InvoiceDocument({
        data: makeInvoice({
          receptor: { ...baseReceptor, condicionIvaId: 1 },
        }),
        options: baseOptions,
      });
      expect(html).not.toContain("Transparencia Fiscal");
    });

    it("should not render the transparency regime when there is nothing to report", () => {
      const html = InvoiceDocument({
        data: facturaB({ cbteTipo: 11, cbteLetra: "C", importeIva: 0 }),
        options: baseOptions,
      });
      expect(html).not.toContain("Transparencia Fiscal");
    });

    it("should use explicit transparency amounts for any receptor", () => {
      const html = InvoiceDocument({
        data: facturaB({
          receptor: { ...consumidorFinal, condicionIvaId: 4 },
          transparenciaFiscal: {
            ivaContenido: 1234.5,
            otrosImpuestosNacionalesIndirectos: 99,
          },
        }),
        options: baseOptions,
      });
      expect(html).toContain("Régimen de Transparencia Fiscal al Consumidor");
      expect(html).toContain("$\u00a01.234,50");
      expect(html).toContain("$\u00a099,00");
    });

    it("should render the transparency regime in factura C layout", () => {
      const html = InvoiceDocument({
        data: facturaB({
          cbteTipo: 11,
          cbteLetra: "C",
          transparenciaFiscal: { ivaContenido: 0 },
        }),
        options: baseOptions,
      });
      expect(html).toContain(
        '<div class="bottom-col-left"><div class="legends">',
      );
    });

    it.each([6, 13, 16])(
      "should render the Ley 27.618 legend on clase A to condicionIvaId %i",
      (condicionIvaId) => {
        const html = InvoiceDocument({
          data: makeInvoice({
            receptor: { ...baseReceptor, condicionIvaId },
          }),
          options: baseOptions,
        });
        expect(html).toContain(
          "Régimen de Sostenimiento e Inclusión Fiscal para Pequeños Contribuyentes de la Ley Nº 27.618",
        );
      },
    );

    it("should not render the Ley 27.618 legend on clase B", () => {
      const html = InvoiceDocument({
        data: facturaB({
          receptor: { ...consumidorFinal, condicionIvaId: 6 },
        }),
        options: baseOptions,
      });
      expect(html).not.toContain("Ley Nº 27.618");
    });

    it.each([
      [51, "FACTURA"],
      [52, "NOTA DE DÉBITO"],
      [53, "NOTA DE CRÉDITO"],
      [54, "RECIBO"],
    ])(
      "should render type %i as clase A with OPERACIÓN SUJETA A RETENCIÓN",
      (cbteTipo, descripcion) => {
        const html = InvoiceDocument({
          data: makeInvoice({ cbteTipo, cbteLetra: "M" }),
          options: baseOptions,
        });
        expect(html).toContain('<div class="letter-box">A</div>');
        expect(html).toContain(`COD.${cbteTipo}`);
        expect(html).toContain(`${descripcion} A</div>`);
        expect(html).toContain(
          '<div class="voucher-legend">OPERACIÓN SUJETA A RETENCIÓN</div>',
        );
        expect(html).toContain("%IVA");
        expect(html).toContain("IVA 21%:");
        expect(html).not.toContain(">M<");
      },
    );

    it("should render the Ley 27.618 legend on type 51 to a monotributista", () => {
      const html = InvoiceDocument({
        data: makeInvoice({
          cbteTipo: 51,
          cbteLetra: "M",
          receptor: { ...baseReceptor, condicionIvaId: 6 },
        }),
        options: baseOptions,
      });
      expect(html).toContain("Ley Nº 27.618");
    });

    it("should render PAGO EN CBU INFORMADA on clase A", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ pagoEnCbuInformada: true }),
        options: baseOptions,
      });
      expect(html).toContain(
        '<div class="voucher-legend">PAGO EN CBU INFORMADA</div>',
      );
    });

    it("should ignore PAGO EN CBU INFORMADA outside clase A", () => {
      const html = InvoiceDocument({
        data: facturaB({ pagoEnCbuInformada: true }),
        options: baseOptions,
      });
      expect(html).not.toContain("PAGO EN CBU INFORMADA");
    });

    it("should render free legends after the transparency regime", () => {
      const html = InvoiceDocument({
        data: facturaB({
          leyendas: ["Alícuota IBMza 3,00% – Ley N.º 9655", "Línea 1\nLínea 2"],
        }),
        options: baseOptions,
      });
      const transparencia = html.indexOf("Transparencia Fiscal al Consumidor");
      const mendoza = html.indexOf("Alícuota IBMza 3,00% – Ley N.º 9655");
      expect(transparencia).toBeGreaterThan(-1);
      expect(mendoza).toBeGreaterThan(transparencia);
      expect(html).toContain('<div class="legend-text">Línea 1\nLínea 2</div>');
    });

    it("should render free legends without condicionIvaId", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ leyendas: ["Leyenda provincial"] }),
        options: baseOptions,
      });
      expect(html).toContain(
        '<div class="legend-text">Leyenda provincial</div>',
      );
    });

    it("should escape HTML in free legends", () => {
      const html = InvoiceDocument({
        data: makeInvoice({
          leyendas: ['<img src=x onerror="alert(1)"> & Ley'],
        }),
        options: baseOptions,
      });
      expect(html).not.toContain("<img src=x");
      expect(html).toContain(
        '<div class="legend-text">&lt;img src&#x3D;x onerror&#x3D;&quot;alert(1)&quot;&gt; &amp; Ley</div>',
      );
    });

    it("should render free legends on factura E", () => {
      const html = InvoiceDocument({
        data: makeInvoice({
          cbteTipo: 19,
          cbteLetra: "E",
          leyendas: ["Leyenda de exportación"],
        }),
        options: baseOptions,
      });
      expect(html).toContain(
        '<div class="legend-text">Leyenda de exportación</div>',
      );
    });

    it("should keep the factura E layout without legends", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ cbteTipo: 19, cbteLetra: "E" }),
        options: baseOptions,
      });
      expect(html).not.toContain('<div class="bottom-columns">');
    });

    it("should label CAEA vouchers", () => {
      const html = InvoiceDocument({
        data: makeInvoice({ modoAutorizacion: "CAEA" }),
        options: baseOptions,
      });
      expect(html).toContain("CAEA N°: 72643218900001");
      expect(html).toContain("Fecha de Vto. de CAEA:");
    });
  });
});
