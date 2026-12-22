import { describe, expect, it, beforeAll } from "@jest/globals";
import type { Arca } from "@arcasdk/core";
import { createArcaForWsfexHomologation } from "./utils/homologation-arca-register";
import { expectNonEmptyString } from "./utils/wsfe-expect";

const enableIntegration = process.env.ENABLE_INTEGRATION_TESTS === "true";
const describeOrSkip = enableIntegration ? describe : describe.skip;

describeOrSkip(
  "WSFEX homologación — facturación electrónica de exportación (consumidor npm)",
  () => {
    let arca: Arca;

    beforeAll(() => {
      arca = createArcaForWsfexHomologation();
    });

    describe("FEXDummy / estado de servidores", () => {
      it("dummy responde con texto no vacío en cada servidor", async () => {
        const result = await arca.wsfexService.dummy();
        expect(result).toBeDefined();
        expect(result.FEXDummyResult).toBeDefined();
        expectNonEmptyString("AppServer", result.FEXDummyResult.AppServer);
        expectNonEmptyString("DbServer", result.FEXDummyResult.DbServer);
        expectNonEmptyString("AuthServer", result.FEXDummyResult.AuthServer);
      });
    });

    describe("FEXGetPARAM_Cbte_Tipo", () => {
      it("getParamCbteTipo devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamCbteTipo({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_Cbte_TipoResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Tipo_Expo", () => {
      it("getParamTipoExpo devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamTipoExpo({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_Tipo_ExpoResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Incoterms", () => {
      it("getParamIncoterms devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamIncoterms({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_IncotermsResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Idiomas", () => {
      it("getParamIdiomas devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamIdiomas({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_IdiomasResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_UMed", () => {
      it("getParamUMed devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamUMed({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_UMedResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_DST_pais", () => {
      it("getParamDstPais devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamDstPais({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_DST_paisResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_DST_CUIT", () => {
      it("getParamDstCuit devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamDstCuit({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_DST_CUITResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_MON", () => {
      it("getParamMon devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamMon({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_MONResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_MON_CON_COTIZACION", () => {
      it("getParamMonConCotizacion devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamMonConCotizacion({
          Fecha_CTZ: "",
        });
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_MON_CON_COTIZACIONResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Ctz", () => {
      it("getParamCtz devuelve cotización para USD", async () => {
        const result = await arca.wsfexService.getParamCtz({
          Mon_id: "DOL",
          FchCotiz: "",
        });
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_CtzResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_PtoVenta", () => {
      it("getParamPtoVenta devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamPtoVenta({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_PtoVentaResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Opcionales", () => {
      it("getParamOpcionales devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamOpcionales({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_OpcionalesResult).toBeDefined();
      });
    });

    describe("FEXGetPARAM_Actividades", () => {
      it("getParamActividades devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getParamActividades({});
        expect(result).toBeDefined();
        expect(result.FEXGetPARAM_ActividadesResult).toBeDefined();
      });
    });

    describe("FEXGetLast_CMP", () => {
      it("getLastCmp devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getLastCmp({});
        expect(result).toBeDefined();
        expect(result.FEXGetLast_CMPResult).toBeDefined();
      });
    });

    describe("FEXGetLast_ID", () => {
      it("getLastId devuelve resultado definido", async () => {
        const result = await arca.wsfexService.getLastId({});
        expect(result).toBeDefined();
        expect(result.FEXGetLast_IDResult).toBeDefined();
      });
    });

    describe("FEXAuthorize / FEXGetCMP / FEXCheck_Permiso", () => {
      function homologacionFechaYyyymmdd(): string {
        return new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
          .toISOString()
          .split("T")[0]!
          .replace(/-/g, "");
      }

      function expectFexPayloadOrErr(
        label: string,
        fexErr: { ErrCode?: number; ErrMsg?: string } | undefined,
        hasPayload: boolean,
      ): void {
        if (hasPayload) return;
        expect(fexErr).toBeDefined();
        expect(typeof fexErr!.ErrCode).toBe("number");
        expect(String(fexErr!.ErrMsg ?? "").trim().length).toBeGreaterThan(0);
        console.info(
          `[WSFEX homologación] ${label}: FEXErr ${fexErr!.ErrCode} — ${fexErr!.ErrMsg}`,
        );
      }

      it("authorize Factura E mínima + getCmp del comprobante (o FEXErr bien formado)", async () => {
        const ptoVentaResult = await arca.wsfexService.getParamPtoVenta({});
        const puntos =
          ptoVentaResult.FEXGetPARAM_PtoVentaResult?.FEXResultGet
            ?.ClsFEXResponse_PtoVenta ?? [];
        const puntoVenta =
          puntos.find((p) => p.Pve_Bloqueado !== "S")?.Pve_Nro ??
          puntos[0]?.Pve_Nro;

        if (puntoVenta == null) {
          expectFexPayloadOrErr(
            "getParamPtoVenta (sin PV exportación)",
            ptoVentaResult.FEXGetPARAM_PtoVentaResult?.FEXErr,
            false,
          );
          return;
        }

        const cbteTipo = 19;
        const lastCmp = await arca.wsfexService.getLastCmp({
          Pto_venta: puntoVenta,
          Cbte_Tipo: cbteTipo,
        } as never);
        const lastNro =
          lastCmp.FEXGetLast_CMPResult?.FEXResult_LastCMP?.Cbte_nro ?? 0;
        const hasLast =
          lastCmp.FEXGetLast_CMPResult?.FEXResult_LastCMP != null &&
          (lastCmp.FEXGetLast_CMPResult?.FEXErr?.ErrCode ?? 0) === 0;
        if (!hasLast) {
          expectFexPayloadOrErr(
            "getLastCmp previo a authorize",
            lastCmp.FEXGetLast_CMPResult?.FEXErr,
            false,
          );
        }
        const cbteNro = (typeof lastNro === "number" ? lastNro : 0) + 1;

        const lastIdResult = await arca.wsfexService.getLastId({});
        const lastId =
          lastIdResult.FEXGetLast_IDResult?.FEXResultGet?.Id ?? 0;
        const id = (typeof lastId === "number" ? lastId : 0) + 1;

        const fecha = homologacionFechaYyyymmdd();
        let monCtz = 1;
        try {
          const ctz = await arca.wsfexService.getParamCtz({
            Mon_id: "DOL",
            FchCotiz: fecha,
          });
          const raw = ctz.FEXGetPARAM_CtzResult?.FEXResultGet?.Mon_ctz;
          if (typeof raw === "number" && raw > 0) monCtz = raw;
        } catch {
          // cotización opcional en homologación
        }

        const authorize = await arca.wsfexService.authorize({
          Cmp: {
            Id: id,
            Fecha_cbte: fecha,
            Cbte_Tipo: cbteTipo,
            Punto_vta: puntoVenta,
            Cbte_nro: cbteNro,
            Tipo_expo: 2,
            Permiso_existente: "",
            Permisos: { Permiso: [] },
            Dst_cmp: 203,
            Cliente: "Cliente Exportacion Homologacion SA",
            Cuit_pais_cliente: 50000000016,
            Domicilio_cliente: "Av. Paulista 1000, Sao Paulo",
            Id_impositivo: "123456789",
            Moneda_Id: "DOL",
            Moneda_ctz: monCtz,
            CanMisMonExt: "N",
            Obs_comerciales: "",
            Imp_total: 100,
            Obs: "homologacion arcasdk",
            Cmps_asoc: { Cmp_asoc: [] },
            Forma_pago: "Transferencia",
            Incoterms: "FOB",
            Incoterms_Ds: "Free on Board",
            Idioma_cbte: 1,
            Items: {
              Item: [
                {
                  Pro_codigo: "001",
                  Pro_ds: "Servicio de consultoria",
                  Pro_qty: 1,
                  Pro_umed: 7,
                  Pro_precio_uni: 100,
                  Pro_bonificacion: 0,
                  Pro_total_item: 100,
                },
              ],
            },
            Opcionales: { Opcional: [] },
            Fecha_pago: fecha,
            Actividades: { Actividad: [] },
          },
        });

        expect(authorize).toBeDefined();
        expect(authorize.FEXAuthorizeResult).toBeDefined();
        const authResult = authorize.FEXAuthorizeResult;
        const authOk =
          authResult.FEXResultAuth?.Resultado === "A" &&
          String(authResult.FEXResultAuth?.Cae ?? "").length > 0;
        expectFexPayloadOrErr(
          "authorize Factura E",
          authResult.FEXErr,
          authOk || (authResult.FEXResultAuth != null &&
            String(authResult.FEXResultAuth.Resultado ?? "").length > 0),
        );

        if (!authOk) {
          return;
        }

        const cmp = await arca.wsfexService.getCmp({
          Cmp: {
            Cbte_tipo: cbteTipo,
            Punto_vta: puntoVenta,
            Cbte_nro: cbteNro,
          },
        });
        expect(cmp).toBeDefined();
        expect(cmp.FEXGetCMPResult).toBeDefined();
        const getOk = cmp.FEXGetCMPResult.FEXResultGet != null;
        expectFexPayloadOrErr(
          "getCmp tras authorize",
          cmp.FEXGetCMPResult.FEXErr,
          getOk,
        );
        if (getOk) {
          expect(cmp.FEXGetCMPResult.FEXResultGet!.Cbte_nro).toBe(cbteNro);
          expect(cmp.FEXGetCMPResult.FEXResultGet!.Punto_vta).toBe(puntoVenta);
        }
      }, 120000);

      it("checkPermiso responde Status o FEXErr bien formado", async () => {
        const result = await arca.wsfexService.checkPermiso({
          ID_Permiso: "00000000000000",
          Dst_merc: 203,
        });
        expect(result).toBeDefined();
        expect(result.FEXCheck_PermisoResult).toBeDefined();
        const status = result.FEXCheck_PermisoResult.FEXResultGet?.Status;
        const hasStatus = typeof status === "string" && status.length > 0;
        expectFexPayloadOrErr(
          "checkPermiso",
          result.FEXCheck_PermisoResult.FEXErr,
          hasStatus,
        );
      });
    });
  },
);

if (!enableIntegration) {
  console.info("Omitiendo tests WSFEX: ENABLE_INTEGRATION_TESTS=true");
}
