## Unreleased

### 💥 Breaking Changes

- `@arcasdk/pdf`: `VOUCHER_TYPE_LETTER` maps types 51 to 53 to `"A"` instead of `"M"`. Under RG 5762/2025, ARCA no longer grants class M authorizations and these types are class A with the "OPERACIÓN SUJETA A RETENCIÓN" legend. Code that checks for `"M"` must be updated

### 🚀 Features

- add `wsctService` for class T tourism vouchers (WSCT): authorization, queries and catalogs via `arca.wsctService` — see [Comprobantes T de turismo](https://ralcorta.github.io/arcasdk/services/comprobantes_turismo)
- add `wscdcService` for voucher verification (WSCDC): `constatarComprobante` checks a CAE, CAEA or CAI voucher against ARCA, plus the modality, voucher type, document type and optional-data catalogs — see [Constatación de comprobantes](https://ralcorta.github.io/arcasdk/services/constatacion_comprobantes)
- add `keepAlive` SOAP client option; WSCDC uses `keepAlive: false` because ARCA rejects WSCDC calls sent over a keep-alive connection opened by WSFE on the same host
- add `registerScopeHundredService` for padrón A100 parameter tables (`ws_sr_padron_a100`): `getParameterCollection(collectionName)` returns provinces, address types, legal forms and the rest of the padrón catalogs — see [Padrón alcance 100](https://ralcorta.github.io/arcasdk/services/consulta_padron_alcance_100)
- add `PeriodoAsoc` on WSFE vouchers so credit/debit notes can satisfy ARCA error 10197 without a specific `CbtesAsoc`
- add `onEvent` to the `Arca` context: it receives `request`, `response` and `error` events for every call to ARCA, WSAA included, with the call parameters, the parsed result or fault and the XML (WSAA token, sign and signed login request redacted), the duration and an id that ties each request to its outcome, to log, measure or react without a specific logger — see [`onEvent`](https://ralcorta.github.io/arcasdk/config#onevent)
- complete `getVoucherInfo`: it now returns everything `FECompConsultar` reports — sales point and voucher type, receiver IVA condition, service period and payment due date, `canMisMonExt`, IVA and tax breakdowns, associated vouchers or period, optionals, buyers, activities, and every observation with its code in `observacionesDetalle` (`observaciones` keeps the first message)

### 🩹 Fixes

- `@arcasdk/pdf`: Factura E quantity is no longer formatted as currency, and unit prices use the invoice currency (e.g. `US$` for `DOL`) instead of a hard-coded `$` ([#246](https://github.com/ralcorta/arcasdk/issues/246))
- `@arcasdk/pdf`: Factura E exchange rate keeps full decimals without a `$` prefix, and the total label no longer duplicates the currency code next to `US$`/`$` ([#248](https://github.com/ralcorta/arcasdk/issues/248))
- `@arcasdk/pdf`: show `fechaVtoPago` even when `condicionVenta` is omitted ([#241](https://github.com/ralcorta/arcasdk/issues/241))
- `@arcasdk/pdf`: foreign-currency conversion line no longer prefixes an extra `$` on top of `formatCurrency`
- `@arcasdk/pdf`: Otros Tributos lists each provided `tributos[]` row (description, alícuota, importe) instead of only matching five fixed labels
- `@arcasdk/pdf`: class C totals show `Subtotal` and `Importe Otros Tributos` like ARCA Comprobantes en línea ([#247](https://github.com/ralcorta/arcasdk/issues/247))
- `@arcasdk/pdf`: Factura E payment row omits empty `Fecha de Pago` / `Incoterms` labels
- expose `resultado`, `observaciones` and `errors` on `CreateVoucherResultDto` (additive) and document that `createVoucher` resolves with empty `cae` when ARCA rejects (`R`/`P`) instead of throwing ([#234](https://github.com/ralcorta/arcasdk/issues/234))
- propagate `CbteFchHsGen` (`yyyymmddhhmiss`) on CAEA usage reports (`informCaeaUsage` / `FECAEARegInformativo`), required for contingency points of sale (ARCA 1440; mandatory for all CAEA PV from RG 5782) ([#228](https://github.com/ralcorta/arcasdk/issues/228))
- share a single WSAA login between concurrent calls for the same service, and recover from `coe.alreadyAuthenticated` by re-reading the ticket storage, where another instance may have saved the ticket
- `getVoucherInfo` returns the ARCA errors (`{ errors }`) instead of `null` when `FECompConsultar` answers without `ResultGet`, so a voucher that does not exist (602) can be told from an invalid request (10202, 10204); it still returns `null` when ARCA answers nothing at all. **Migration:** callers that treated any falsy/`null` result as “voucher not found” must now check `errors.err` for code `602` (see [Información de Comprobante](https://ralcorta.github.io/arcasdk/services/facturacion_electronica.html#informacion-de-comprobante))
- accept `DocTipo` 0 (CI Policía Federal) in WSFE vouchers: it is a valid ARCA document type, so only a missing or negative value is rejected before the SOAP call
- stop pre-validating WSFE `ImpTotal` in the SDK (ARCA error 10048), so fiscally valid exempt vouchers such as Recibo A (`ImpOpEx = ImpTotal`) are no longer rejected before the SOAP call
- expand `isTypeA/B/C/M()` to Recibos, NC and ND of that class, so type-C IVA rules apply to Recibo/NC/ND C and not only Factura C (`CbteTipo` 11)
- map XSD restricted numeric simpleTypes to `number` in generated SOAP DTOs (WSCT, WSFECRED)

## 1.2.0 (2026-05-11)

### 🚀 Features

- add WSFEX and WSFECred services ([60ed7cf](https://github.com/ralcorta/arcasdk/commit/60ed7cf))

### 🩹 Fixes

- remove orphaned WSFECred dummy use-case file ([753ab9a](https://github.com/ralcorta/arcasdk/commit/753ab9a))
- update moduleResolution to Node16 in consumer-app tsconfig ([b434ac7](https://github.com/ralcorta/arcasdk/commit/b434ac7))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 1.0.1 (2026-05-09)

### 🩹 Fixes

- add TLS production tests and docs for issue 112 ([0e510f9](https://github.com/ralcorta/arcasdk/commit/0e510f9))
- deps ([27d8b98](https://github.com/ralcorta/arcasdk/commit/27d8b98))
- deps ([cbe1c52](https://github.com/ralcorta/arcasdk/commit/cbe1c52))
- deps ([9d0b291](https://github.com/ralcorta/arcasdk/commit/9d0b291))
- **ci:** use strict conventional commit format for BREAKING CHANGE detection ([11739d8](https://github.com/ralcorta/arcasdk/commit/11739d8))
- **ci:** use strict conventional commit format for BREAKING CHANGE detection ([39d3f2e](https://github.com/ralcorta/arcasdk/commit/39d3f2e))
- **ci:** skip tag creation if tag already exists ([579be37](https://github.com/ralcorta/arcasdk/commit/579be37))
- **ci:** remove redundant GitHub Release step from npm-publish workflow ([81e6280](https://github.com/ralcorta/arcasdk/commit/81e6280))
- **core:** use ignoreDeprecations 5.0 for tsc compatibility ([ddc0318](https://github.com/ralcorta/arcasdk/commit/ddc0318))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.6 (2025-12-03)

### 🩹 Fixes

- default agent false ([a423e7d](https://github.com/ralcorta/arcasdk/commit/a423e7d))
- circular dep ([b3bd829](https://github.com/ralcorta/arcasdk/commit/b3bd829))
- tests ([7843f49](https://github.com/ralcorta/arcasdk/commit/7843f49))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.5 (2025-12-03)

### 🩹 Fixes

- arca as adapter ([96b2fc8](https://github.com/ralcorta/arcasdk/commit/96b2fc8))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.4 (2025-12-02)

### 🩹 Fixes

- tsconfig paths ([3a1d8fd](https://github.com/ralcorta/arcasdk/commit/3a1d8fd))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.3 (2025-12-02)

### 🩹 Fixes

- deploy ([92cb171](https://github.com/ralcorta/arcasdk/commit/92cb171))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.2 (2025-12-02)

### 🩹 Fixes

- deploy ([9455ac1](https://github.com/ralcorta/arcasdk/commit/9455ac1))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.1 (2025-12-02)

### 🩹 Fixes

- caea ([ed264a6](https://github.com/ralcorta/arcasdk/commit/ed264a6))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.3.0 (2025-12-02)

### 🚀 Features

- auth for register ([2f2aee6](https://github.com/ralcorta/arcasdk/commit/2f2aee6))
- auth for register ([19411fa](https://github.com/ralcorta/arcasdk/commit/19411fa))

### 🩹 Fixes

- old cname ([f30bc2d](https://github.com/ralcorta/arcasdk/commit/f30bc2d))
- logs removed ([5e50291](https://github.com/ralcorta/arcasdk/commit/5e50291))
- unused code ([31989a2](https://github.com/ralcorta/arcasdk/commit/31989a2))

### ❤️ Thank You

- Rodrigo Alcorta @ralcorta

## 0.2.0 (2025-12-01)

### 🚀 Features

- new login for auto handle credentials ([e23cea6](https://github.com/ralcorta/arcasdk/commit/e23cea6))
- hexa arch implemented ([511f57d](https://github.com/ralcorta/arcasdk/commit/511f57d))
- docs and intrusive generic service ([2143a94](https://github.com/ralcorta/arcasdk/commit/2143a94))
- **ci:** github actions updated ([6bf89f3](https://github.com/ralcorta/arcasdk/commit/6bf89f3))
- **doc:** more doc of electronic billings ([d5d8ad2](https://github.com/ralcorta/arcasdk/commit/d5d8ad2))
- **docs:** base docs ([7d167bb](https://github.com/ralcorta/arcasdk/commit/7d167bb))
- **padron4:** RegisterScopeFourService created ([48f902e](https://github.com/ralcorta/arcasdk/commit/48f902e))
- **padron4:** RegisterScopeTenService created ([14c204a](https://github.com/ralcorta/arcasdk/commit/14c204a))
- **padron4:** RegisterScopeThirteenService created ([d50e40d](https://github.com/ralcorta/arcasdk/commit/d50e40d))
- **padron5:** RegisterScopeFiveService created ([7286f9c](https://github.com/ralcorta/arcasdk/commit/7286f9c))
- **proxy:** add proxy for auth methods ([af717bd](https://github.com/ralcorta/arcasdk/commit/af717bd))
- **soap:** change soap to version 12 ([9cf734f](https://github.com/ralcorta/arcasdk/commit/9cf734f))

### 🩹 Fixes

- test env fixed ([5976cc2](https://github.com/ralcorta/arcasdk/commit/5976cc2))
- improved gitignore ([8c6745a](https://github.com/ralcorta/arcasdk/commit/8c6745a))
- thirteen service method typo fixed with new test for other services ([5a15a28](https://github.com/ralcorta/arcasdk/commit/5a15a28))
- thirteen service method typo fixed with new test for other services ([dd0e4ac](https://github.com/ralcorta/arcasdk/commit/dd0e4ac))
- add comprehensive electronic billing tests ([6e466ce](https://github.com/ralcorta/arcasdk/commit/6e466ce))
- workflows ([ee3a57c](https://github.com/ralcorta/arcasdk/commit/ee3a57c))
- npm config ([24185c1](https://github.com/ralcorta/arcasdk/commit/24185c1))
- fallback ([5aafa43](https://github.com/ralcorta/arcasdk/commit/5aafa43))
- clean up ([5fdab6b](https://github.com/ralcorta/arcasdk/commit/5fdab6b))
- truncate old package versions ([54c8802](https://github.com/ralcorta/arcasdk/commit/54c8802))
- merge ([267975a](https://github.com/ralcorta/arcasdk/commit/267975a))
- tests ([40a7d4f](https://github.com/ralcorta/arcasdk/commit/40a7d4f))
- old services ([d03eb41](https://github.com/ralcorta/arcasdk/commit/d03eb41))
- build ([643552a](https://github.com/ralcorta/arcasdk/commit/643552a))
- build ([3884b69](https://github.com/ralcorta/arcasdk/commit/3884b69))
- nx versions comp ([feac3d6](https://github.com/ralcorta/arcasdk/commit/feac3d6))
- strings instead of wsdl ([38d6a7e](https://github.com/ralcorta/arcasdk/commit/38d6a7e))
- old imports ([5095004](https://github.com/ralcorta/arcasdk/commit/5095004))
- nx release ([f3d67d6](https://github.com/ralcorta/arcasdk/commit/f3d67d6))
- **.ts:** revert .ts name ([369748e](https://github.com/ralcorta/arcasdk/commit/369748e))
- **README:** Add readme lines for commits messages ([9eac9c8](https://github.com/ralcorta/arcasdk/commit/9eac9c8))
- **auth:** date parsed for re use auth tokens ([76f1bcf](https://github.com/ralcorta/arcasdk/commit/76f1bcf))
- **branch:** change github-pages branch ([81fb16b](https://github.com/ralcorta/arcasdk/commit/81fb16b))
- **changelog:** add changelog.md file ([ea30157](https://github.com/ralcorta/arcasdk/commit/ea30157))
- **ci:** readme changes and ci configurated ([bd804e2](https://github.com/ralcorta/arcasdk/commit/bd804e2))
- **doc:** deploy ([3901bd5](https://github.com/ralcorta/arcasdk/commit/3901bd5))
- **doc:** test ([908c38a](https://github.com/ralcorta/arcasdk/commit/908c38a))
- **doc:** add only main deploy ([27e2dc2](https://github.com/ralcorta/arcasdk/commit/27e2dc2))
- **doc:** branch ([084cdb1](https://github.com/ralcorta/arcasdk/commit/084cdb1))
- **doc:** new domine ([a4f624b](https://github.com/ralcorta/arcasdk/commit/a4f624b))
- **doc:** base vuepress ([ed4155e](https://github.com/ralcorta/arcasdk/commit/ed4155e))
- **doc:** Add docs ([366472a](https://github.com/ralcorta/arcasdk/commit/366472a))
- **doc:** new doc ([78814c1](https://github.com/ralcorta/arcasdk/commit/78814c1))
- **doc:** change service names ([43439cc](https://github.com/ralcorta/arcasdk/commit/43439cc))
- **doc:** workflow ([d4e418d](https://github.com/ralcorta/arcasdk/commit/d4e418d))
- **docs:** remove old docs ([32eeeca](https://github.com/ralcorta/arcasdk/commit/32eeeca))
- **electronic-billings:** createNextInvoice param type fixed ([55ad851](https://github.com/ralcorta/arcasdk/commit/55ad851))
- **generic:** generic service availible ([3d06e61](https://github.com/ralcorta/arcasdk/commit/3d06e61))
- **git:** repo transfered ([ee039c3](https://github.com/ralcorta/arcasdk/commit/ee039c3))
- **name:** package name changes with wsdl updated ([af1d9c0](https://github.com/ralcorta/arcasdk/commit/af1d9c0))
- **raedme:** change docs ([02a794d](https://github.com/ralcorta/arcasdk/commit/02a794d))
- **readme:** doc updated ([4102f30](https://github.com/ralcorta/arcasdk/commit/4102f30))
- **readme:** change urls ([42079df](https://github.com/ralcorta/arcasdk/commit/42079df))
- **repo:** name ([5a4655a](https://github.com/ralcorta/arcasdk/commit/5a4655a))
- **types:** types moved to a single file ([0a09f3b](https://github.com/ralcorta/arcasdk/commit/0a09f3b))
- **types:** export types file ([a1583b5](https://github.com/ralcorta/arcasdk/commit/a1583b5))
- **v:** Update ([85aecbb](https://github.com/ralcorta/arcasdk/commit/85aecbb))

### ❤️ Thank You

- Rodrigo @ralcorta
- Rodrigo Alcorta @ralcorta

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

## 0.1.0 - 2025-11-28

### Changed

- Rebranding from `afip.ts` to `@arcasdk/core`.
