import { describe, expect, it, beforeAll } from "@jest/globals";
import type { Arca } from "@arcasdk/core";
import { createArcaForWsfecredHomologation } from "./utils/homologation-arca-register";

const enableIntegration = process.env.ENABLE_INTEGRATION_TESTS === "true";
const describeOrSkip = enableIntegration ? describe : describe.skip;

describeOrSkip(
  "WSFECred homologación — factura de crédito electrónica (consumidor npm)",
  () => {
    let arca: Arca;

    beforeAll(() => {
      arca = createArcaForWsfecredHomologation();
    });

    describe("consultarTiposRetenciones", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsfecredService.consultarTiposRetenciones();
        expect(result).toBeDefined();
        expect(result.consultarTiposRetencionesReturn).toBeDefined();
      });
    });

    describe("consultarTiposMotivosRechazo", () => {
      it("devuelve resultado definido", async () => {
        const result =
          await arca.wsfecredService.consultarTiposMotivosRechazo();
        expect(result).toBeDefined();
        expect(result.codigoDescripcionReturn).toBeDefined();
      });
    });

    describe("consultarTiposFormasCancelacion", () => {
      it("devuelve resultado definido", async () => {
        const result =
          await arca.wsfecredService.consultarTiposFormasCancelacion();
        expect(result).toBeDefined();
        expect(result.codigoDescripcionReturn).toBeDefined();
      });
    });

    describe("consultarTiposAjustesOperacion", () => {
      it("devuelve resultado definido", async () => {
        const result =
          await arca.wsfecredService.consultarTiposAjustesOperacion();
        expect(result).toBeDefined();
        expect(result.codigoDescripcionReturn).toBeDefined();
      });
    });

    describe("consultarCuentasEnAgtDptoCltv", () => {
      it("devuelve resultado definido", async () => {
        const result =
          await arca.wsfecredService.consultarCuentasEnAgtDptoCltv();
        expect(result).toBeDefined();
        expect(result.consultarCuentasEnAgtDptoCltvReturn).toBeDefined();
      });
    });

    describe("consultarObligadoRecepcion", () => {
      it("devuelve resultado definido para CUIT de test", async () => {
        const testCuit = parseInt(
          process.env.TEST_CUIT ?? process.env.CUIT ?? "20111111112",
          10,
        );
        const result = await arca.wsfecredService.consultarObligadoRecepcion({
          cuitConsultada: testCuit,
        } as never);
        expect(result).toBeDefined();
        expect(result.consultarObligadoRecepcionReturn).toBeDefined();
      });
    });

    describe("consultarMontoObligadoRecepcion", () => {
      it("devuelve resultado definido para CUIT de test", async () => {
        const testCuit = parseInt(
          process.env.TEST_CUIT ?? process.env.CUIT ?? "20111111112",
          10,
        );
        const result =
          await arca.wsfecredService.consultarMontoObligadoRecepcion({
            cuitConsultada: testCuit,
          } as never);
        expect(result).toBeDefined();
        expect(result.consultarMontoObligadoRecepcionReturn).toBeDefined();
      });
    });

    describe("consultarComprobantes", () => {
      it("devuelve resultado definido (consulta sin comprobantes)", async () => {
        const result = await arca.wsfecredService.consultarComprobantes({
          rolCUITRepresentada: "Emisor",
          CUITContraparte: 0,
          codTipoCmp: 0,
          estadoCmp: "Aceptado",
          fecha: { desde: "2024-01-01", hasta: "2024-01-02" },
          codCtaCte: 0,
          estadoCtaCte: "Aceptada",
          nroPagina: 1,
        } as never);
        expect(result).toBeDefined();
        expect(result.consultarCmpReturn).toBeDefined();
      });
    });

    describe("consultarCtasCtes", () => {
      it("devuelve resultado definido (consulta sin ctas ctes)", async () => {
        const result = await arca.wsfecredService.consultarCtasCtes({
          rolCUITRepresentada: "Emisor",
          CUITContraparte: 0,
          fecha: { desde: "2024-01-01", hasta: "2024-01-02" },
          estadoCtaCte: "Aceptada",
          nroPagina: 1,
          opcionTransferencia: "SCA",
        } as never);
        expect(result).toBeDefined();
        expect(result.consultarCtasCtesReturn).toBeDefined();
      });
    });

    describe("consultas con datos / mutaciones (condicional a FCE en homologación)", () => {
      type IdCtaCteFixture = {
        codCtaCte: number;
        idFactura: {
          CUITEmisor: number;
          codTipoCmp: number;
          ptoVta: number;
          nroCmp: number;
        };
      };

      function idCtaCteFromEnv(): IdCtaCteFixture | null {
        const codCtaCte = process.env.TEST_FCE_COD_CTA_CTE;
        const cuitEmisor = process.env.TEST_FCE_CUIT_EMISOR;
        const codTipoCmp = process.env.TEST_FCE_COD_TIPO_CMP;
        const ptoVta = process.env.TEST_FCE_PTO_VTA;
        const nroCmp = process.env.TEST_FCE_NRO_CMP;
        if (!codCtaCte || !cuitEmisor || !codTipoCmp || !ptoVta || !nroCmp) {
          return null;
        }
        return {
          codCtaCte: parseInt(codCtaCte, 10),
          idFactura: {
            CUITEmisor: parseInt(cuitEmisor, 10),
            codTipoCmp: parseInt(codTipoCmp, 10),
            ptoVta: parseInt(ptoVta, 10),
            nroCmp: parseInt(nroCmp, 10),
          },
        };
      }

      async function resolveIdCtaCteFixture(): Promise<IdCtaCteFixture | null> {
        const fromEnv = idCtaCteFromEnv();
        if (fromEnv) return fromEnv;

        const year = new Date().getFullYear();
        const result = await arca.wsfecredService.consultarCtasCtes({
          rolCUITRepresentada: "Emisor",
          CUITContraparte: 0,
          fecha: { desde: `${year - 1}-01-01`, hasta: `${year}-12-31` },
          estadoCtaCte: "Modificable",
          nroPagina: 1,
          opcionTransferencia: "SCA",
        } as never);

        const info =
          result.consultarCtasCtesReturn?.arrayInfosCtaCte?.infoCtaCte?.[0];
        if (!info?.idFacturaCredito) return null;

        return {
          codCtaCte: info.codCtaCte,
          idFactura: {
            CUITEmisor: info.idFacturaCredito.CUITEmisor,
            codTipoCmp: info.idFacturaCredito.codTipoCmp,
            ptoVta: info.idFacturaCredito.ptoVta,
            nroCmp: info.idFacturaCredito.nroCmp,
          },
        };
      }

      function expectOperacionEstructurada(label: string, ret: {
        resultado?: string;
        arrayErrores?: {
          codigoDescripcion?: Array<{ codigo?: number; descripcion?: string }>;
        };
      }): void {
        expect(ret).toBeDefined();
        expect(["A", "O", "R"]).toContain(ret.resultado);
        if (ret.resultado === "R") {
          const errs = ret.arrayErrores?.codigoDescripcion ?? [];
          // En homologación el rechazo puede venir solo con resultado R
          for (const e of errs) {
            expect(typeof e.codigo).toBe("number");
            expect(String(e.descripcion ?? "").trim().length).toBeGreaterThan(0);
          }
          console.info(
            `[WSFECRED homologación] ${label}: resultado=${ret.resultado}` +
              (errs.length
                ? ` — ${errs.map((e) => `${e.codigo} ${e.descripcion}`).join("; ")}`
                : ""),
          );
        }
      }

      it("consultarCtaCte / historiales / remitos / facturas agt (skip si no hay FCE)", async () => {
        const fixture = await resolveIdCtaCteFixture();
        if (!fixture) {
          console.info(
            "[WSFECRED homologación] Sin FCE en cuenta ni TEST_FCE_*; se omiten consultas con datos.",
          );
          return;
        }

        const idCtaCte = fixture;
        const idComprobante = {
          CUITEmisor: fixture.idFactura.CUITEmisor,
          codTipoCmp: fixture.idFactura.codTipoCmp,
          ptoVta: fixture.idFactura.ptoVta,
          nroCmp: fixture.idFactura.nroCmp,
        };

        const cta = await arca.wsfecredService.consultarCtaCte({ idCtaCte });
        expect(cta).toBeDefined();
        expect(cta.consultarCtaCteReturn).toBeDefined();

        const histCta =
          await arca.wsfecredService.consultarHistorialEstadosCtaCte({
            idCtaCte,
          });
        expect(histCta.consultarHistorialEstadosCtaCteReturn).toBeDefined();

        const histCmp =
          await arca.wsfecredService.consultarHistorialEstadosComprobante({
            idComprobante,
          });
        expect(
          histCmp.consultarHistorialEstadosComprobanteReturn,
        ).toBeDefined();

        const remitos = await arca.wsfecredService.obtenerRemitos({
          idComprobante,
        });
        expect(remitos.obtenerRemitosReturn).toBeDefined();

        const year = new Date().getFullYear();
        const facturasAgt = await arca.wsfecredService.consultarFacturasAgtDptoCltv(
          {
            idCtaCte,
            filtroFecha: {
              tipo: "Emision",
              desde: `${year - 1}-01-01`,
              hasta: `${year}-12-31`,
            },
          },
        );
        expect(facturasAgt.consultarFacturasAgtDptoCltvReturn).toBeDefined();
      }, 90000);

      it("rechazarFECred / aceptarFECred / informarCancelacionTotalFECred (skip sin fixture)", async () => {
        const allowMutations =
          process.env.TEST_FCE_ALLOW_MUTATIONS === "true";
        const fixture = await resolveIdCtaCteFixture();
        if (!fixture || !allowMutations) {
          console.info(
            "[WSFECRED homologación] Mutaciones omitidas: seteá TEST_FCE_* y TEST_FCE_ALLOW_MUTATIONS=true con FCE de prueba.",
          );
          return;
        }

        const motivos =
          await arca.wsfecredService.consultarTiposMotivosRechazo();
        const motivo =
          motivos.codigoDescripcionReturn?.arrayCodigoDescripcion
            ?.codigoDescripcion?.[0];
        const motivoCodigo = motivo?.codigo ?? 1;
        const motivoDesc = motivo?.descripcion ?? "homologacion";

        const rechazo = await arca.wsfecredService.rechazarFECred({
          idCtaCte: fixture,
          arrayMotivosRechazo: {
            motivoRechazo: [
              {
                codMotivo: motivoCodigo,
                descMotivo: motivoDesc,
                justificacion: "homologacion arcasdk",
              },
            ],
          },
        });
        expectOperacionEstructurada(
          "rechazarFECred",
          rechazo.operacionFECredReturn,
        );

        // Aceptar / cancelar: asserts flexibles (la cta puede ya no ser mutable tras rechazo).
        const formas =
          await arca.wsfecredService.consultarTiposFormasCancelacion();
        const forma =
          formas.codigoDescripcionReturn?.arrayCodigoDescripcion
            ?.codigoDescripcion?.[0] ?? {
            codigo: 1,
            descripcion: "Efectivo",
          };

        const aceptar = await arca.wsfecredService.aceptarFECred({
          idCtaCte: fixture,
          arrayConfirmarNotasDC: { confirmarNota: [] },
          arrayFormasCancelacion: {
            codigoDescripcion: [forma],
          },
          arrayRetenciones: { retencion: [] },
          arrayAjustesOperacion: { ajuste: [] },
          tipoCancelacion: "TOT",
          importeCancelado: 0,
          importeTotalRetPesos: 0,
          importeEmbargoPesos: 0,
          saldoAceptado: 0,
          codMoneda: "PES",
          cotizacionMonedaUlt: 1,
          informaCBU: "N",
          CBUComprador: "",
        });
        expectOperacionEstructurada(
          "aceptarFECred",
          aceptar.operacionFECredReturn,
        );

        const cancelacion =
          await arca.wsfecredService.informarCancelacionTotalFECred({
            idCtaCte: fixture,
            arrayFormasCancelacion: {
              codigoDescripcion: [forma],
            },
            importeCancelacion: 0,
          });
        expectOperacionEstructurada(
          "informarCancelacionTotalFECred",
          cancelacion.operacionFECredReturn,
        );
      }, 120000);
    });
  },
);

if (!enableIntegration) {
  console.info("Omitiendo tests WSFECred: ENABLE_INTEGRATION_TESTS=true");
}
