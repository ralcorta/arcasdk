import { describe, expect, it, beforeAll } from "@jest/globals";
import type { Arca } from "@arcasdk/core";
import { createArcaForWsctHomologation } from "./utils/homologation-arca-register";
import { expectNonEmptyString } from "./utils/wsfe-expect";

const enableIntegration = process.env.ENABLE_INTEGRATION_TESTS === "true";
const describeOrSkip = enableIntegration ? describe : describe.skip;

describeOrSkip(
  "WSCT homologación — comprobantes T de turismo (consumidor npm)",
  () => {
    let arca: Arca;

    beforeAll(() => {
      arca = createArcaForWsctHomologation();
    });

    // WSCT dummy endpoint returns [common_001] Acceso Denegado in homologación
    describe.skip("dummy / estado de servidores", () => {
      it("dummy responde con texto no vacío en cada servidor", async () => {
        const result = await arca.wsctService.dummy();
        expect(result).toBeDefined();
        expect(result.dummyReturn).toBeDefined();
        expectNonEmptyString("appserver", result.dummyReturn.appserver);
        expectNonEmptyString("dbserver", result.dummyReturn.dbserver);
        expectNonEmptyString("authserver", result.dummyReturn.authserver);
      });
    });

    describe("consultarTiposComprobantes", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposComprobantes();
        expect(result).toBeDefined();
        expect(result.consultarTiposComprobantesReturn).toBeDefined();
      });
    });

    describe("consultarPuntosVenta", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarPuntosVenta();
        expect(result).toBeDefined();
        expect(result.consultarPuntosVentaReturn).toBeDefined();
      });
    });

    describe("consultarMonedas", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarMonedas();
        expect(result).toBeDefined();
        expect(result.consultarMonedasReturn).toBeDefined();
      });
    });

    describe("consultarTiposDocumento", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposDocumento();
        expect(result).toBeDefined();
        expect(result.consultarTiposDocumentoReturn).toBeDefined();
      });
    });

    describe("consultarPaises", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarPaises();
        expect(result).toBeDefined();
        expect(result.consultarPaisesReturn).toBeDefined();
      });
    });

    describe("consultarTiposIVA", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposIVA();
        expect(result).toBeDefined();
        expect(result.consultarTiposIVAReturn).toBeDefined();
      });
    });

    describe("consultarTiposItem", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposItem();
        expect(result).toBeDefined();
        expect(result.consultarTiposItemReturn).toBeDefined();
      });
    });

    describe("consultarCodigosItemTurismo", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarCodigosItemTurismo();
        expect(result).toBeDefined();
        expect(result.consultarCodigosItemTurismoReturn).toBeDefined();
      });
    });

    describe("consultarFormasPago", () => {
      it("devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarFormasPago();
        expect(result).toBeDefined();
        expect(result.consultarFormasPagoReturn).toBeDefined();
      });
    });

    describe("catálogos adicionales", () => {
      it("consultarCUITsPaises devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarCUITsPaises();
        expect(result).toBeDefined();
        expect(result.consultarCUITsPaisesReturn).toBeDefined();
      });

      it("consultarTiposTributo devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposTributo();
        expect(result).toBeDefined();
        expect(result.consultarTiposTributoReturn).toBeDefined();
      });

      it("consultarCondicionesIVA devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarCondicionesIVA();
        expect(result).toBeDefined();
        expect(result.consultarCondicionesIVAReturn).toBeDefined();
      });

      it("consultarTiposDatosAdicionales devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposDatosAdicionales();
        expect(result).toBeDefined();
        expect(result.consultarTiposDatosAdicionalesReturn).toBeDefined();
      });

      it("consultarNovedades devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarNovedades();
        expect(result).toBeDefined();
        expect(result.ConsultarNovedadesReturn).toBeDefined();
      });

      it("consultarTiposCuenta devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarTiposCuenta();
        expect(result).toBeDefined();
        expect(result.consultarTiposCuentaReturn).toBeDefined();
      });

      it("consultarCotizacion PES responde cotización o errores estructurados", async () => {
        const fecha = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .split("T")[0]!;
        const result = await arca.wsctService.consultarCotizacion({
          codigoMoneda: "PES",
          fechaCotizacion: fecha,
        });
        expect(result).toBeDefined();
        expect(result.consultarCotizacionReturn).toBeDefined();
      });

      it("consultarRelacionEmisorReceptor devuelve resultado definido", async () => {
        const result = await arca.wsctService.consultarRelacionEmisorReceptor();
        expect(result).toBeDefined();
        expect(result.consultarRelacionEmisorReceptorReturn).toBeDefined();
      });

      it("consultarTiposTarjeta usa primera forma de pago del catálogo", async () => {
        const formas = await arca.wsctService.consultarFormasPago();
        const codigo =
          formas.consultarFormasPagoReturn?.arrayFormasPago?.codigoDescripcion?.[0]
            ?.codigo ?? 1;
        const result = await arca.wsctService.consultarTiposTarjeta({
          formaPago: codigo,
        });
        expect(result).toBeDefined();
        expect(result.consultarTiposTarjetaReturn).toBeDefined();
      });
    });

    describe("autorizarComprobante / consulta", () => {
      function expectWsctErrOrOk(
        label: string,
        arrayErrores:
          | { codigoDescripcion?: Array<{ codigo?: number; descripcion?: string }> }
          | undefined,
        ok: boolean,
      ): void {
        if (ok) return;
        const errs = arrayErrores?.codigoDescripcion ?? [];
        expect(errs.length).toBeGreaterThan(0);
        for (const e of errs) {
          expect(typeof e.codigo).toBe("number");
          expect(String(e.descripcion ?? "").trim().length).toBeGreaterThan(0);
        }
        console.info(
          `[WSCT homologación] ${label}: ${errs.map((e) => `${e.codigo} ${e.descripcion}`).join("; ")}`,
        );
      }

      it("autorizar T mínima + consultar último + consultar comprobante", async () => {
        const tipos = await arca.wsctService.consultarTiposComprobantes();
        const codigoTipoComprobante =
          tipos.consultarTiposComprobantesReturn?.arrayTiposComprobantes
            ?.codigoDescripcion?.[0]?.codigo;
        expect(codigoTipoComprobante).toEqual(expect.any(Number));

        const pvs = await arca.wsctService.consultarPuntosVenta();
        const puntos =
          pvs.consultarPuntosVentaReturn?.arrayPuntosVenta?.puntoVenta ?? [];
        const puntoVenta =
          puntos.find((p) => p.bloqueado !== "S")?.numeroPuntoVenta ??
          puntos[0]?.numeroPuntoVenta;

        if (puntoVenta == null) {
          expectWsctErrOrOk(
            "consultarPuntosVenta (sin PV T)",
            pvs.consultarPuntosVentaReturn?.arrayErrores,
            false,
          );
          return;
        }

        const ultimo =
          await arca.wsctService.consultarUltimoComprobanteAutorizado({
            codigoTipoComprobante: codigoTipoComprobante!,
            numeroPuntoVenta: puntoVenta,
          });
        expect(ultimo.consultarUltimoComprobanteAutorizadoReturn).toBeDefined();
        const lastNro =
          ultimo.consultarUltimoComprobanteAutorizadoReturn.numeroComprobante ??
          0;
        const proximo = Number(lastNro) + 1;

        const fechaEmision = new Date(
          Date.now() - new Date().getTimezoneOffset() * 60000,
        )
          .toISOString()
          .split("T")[0]!;

        const codigosTurismo =
          await arca.wsctService.consultarCodigosItemTurismo();
        const codigoTurismo =
          codigosTurismo.consultarCodigosItemTurismoReturn?.arrayCodigosItem
            ?.codigoDescripcion?.[0]?.codigo ?? 1;

        const auth = await arca.wsctService.autorizarComprobante({
          comprobanteRequest: {
            codigoTipoComprobante: codigoTipoComprobante!,
            numeroPuntoVenta: puntoVenta,
            numeroComprobante: proximo,
            fechaEmision,
            codigoTipoDocumento: 91,
            numeroDocumento: "AB123456",
            idImpositivo: "IVAEX",
            codigoPais: 212,
            domicilioReceptor: "Hotel homologacion WSCT",
            codigoRelacionEmisorReceptor: 1,
            importeGravado: 100,
            importeNoGravado: 0,
            importeExento: 0,
            importeOtrosTributos: 0,
            importeReintegro: 0,
            importeTotal: 121,
            codigoMoneda: "PES",
            cotizacionMoneda: 1,
            cancelaEnMismaMonedaExtranjera: "N",
            observaciones: "homologacion arcasdk",
            arrayItems: {
              item: [
                {
                  tipo: 0,
                  codigoTurismo,
                  codigo: "ALOJ",
                  descripcion: "Alojamiento",
                  codigoAlicuotaIVA: 5,
                  importeIVA: 21,
                  importeItem: 121,
                },
              ],
            },
            arraySubtotalesIVA: {
              subtotalIVA: [{ codigo: 5, importe: 21 }],
            },
          } as never,
        });

        expect(auth.autorizarComprobanteReturn).toBeDefined();
        const { resultado, comprobanteResponse, arrayErrores } =
          auth.autorizarComprobanteReturn;
        const aprobado = resultado === "A" || resultado === "O";
        expectWsctErrOrOk(
          "autorizarComprobante",
          arrayErrores,
          aprobado || resultado === "R",
        );
        expect(["A", "O", "R"]).toContain(resultado);

        if (!aprobado || comprobanteResponse == null) {
          return;
        }

        expect(comprobanteResponse.CAE).toBeDefined();

        const consulta = await arca.wsctService.consultarComprobanteTipoPVentaNro(
          {
            codigoTipoComprobante: codigoTipoComprobante!,
            numeroPuntoVenta: puntoVenta,
            numeroComprobante: proximo,
          },
        );
        expect(consulta.consultarComprobanteReturn).toBeDefined();
        const cmp = consulta.consultarComprobanteReturn.comprobante;
        if (cmp != null) {
          expect(cmp.numeroComprobante).toBe(proximo);
          expect(cmp.numeroPuntoVenta).toBe(puntoVenta);
        } else {
          expectWsctErrOrOk(
            "consultarComprobanteTipoPVentaNro",
            consulta.consultarComprobanteReturn.arrayErrores,
            false,
          );
        }
      }, 120000);
    });
  },
);

if (!enableIntegration) {
  console.info("Omitiendo tests WSCT: ENABLE_INTEGRATION_TESTS=true");
}
