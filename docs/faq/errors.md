# Errores Frecuentes

## ❌ Error: (11002) El punto de venta no se encuentra habilitado para usar este WS. Consulta el método FEParamGetPtosVenta

Debes habilitar el punto de venta para que sea accesible desde los servicios web. Esto se hace desde la página de ARCA.

## 💥 Error Fatal: Uncaught Exception: SOAP Fault: ns1:coe.alreadyAuthenticated El CEE ya posee un TA válido para el acceso al WSN solicitado

Este error ocurre cuando ya se ha creado un Token de Acceso (TA) para el certificado que estás utilizando. WSAA entrega un solo TA por certificado y servicio hasta que vence (12 horas), y rechaza cualquier otro pedido mientras tanto. Esto puede suceder si borras el archivo del Token y debes esperar un tiempo para obtener uno nuevo o si estás utilizando el mismo certificado en otro servidor o computadora. En este último caso, debes crear un certificado nuevo para el servidor que estás utilizando, ya que no se debe usar el mismo certificado en servidores diferentes.

La SDK lo evita en dos casos:

- **Llamadas simultáneas en la misma instancia de `Arca`:** comparten un único login a WSAA por servicio, en lugar de pedir un TA cada una.
- **Varias instancias o procesos con el mismo `ticketStorage`:** si WSAA responde `coe.alreadyAuthenticated`, la SDK vuelve a leer el storage y usa el TA que guardó la otra instancia.

Si el TA no está en el storage (por ejemplo, instancias con storages distintos o un `MemoryTicketStorage` que se perdió al reiniciar), el error se propaga: compartí el storage entre instancias (ver [Almacenamiento personalizado](/credential_management#opcion-3-almacenamiento-personalizado-ticketstorage)) o esperá a que venza el TA.

## `createVoucher` resolvió pero `cae` está vacío

No es un fallo de red: ARCA rechazó o devolvió parcial el comprobante (`resultado` `"R"` o `"P"`). El SDK **no lanza** en ese caso; devolvé `cae: ""` y el motivo en `observaciones` / `errors`. Antes de marcar la factura como emitida, chequéá `resultado === "A"` o que `cae` no esté vacío. Ver [Facturación electrónica — Respuesta](/services/facturacion_electronica#respuesta-createvoucherresultdto).

## (10048) El campo ImpTotal no coincide con la suma de los importes

ARCA exige `ImpTotal = ImpTotConc + ImpNeto + ImpOpEx + ImpTrib + ImpIVA`. Un Recibo A 100% exento es válido con `ImpOpEx = ImpTotal` e `ImpNeto`/`ImpIVA` en 0. El SDK no pre-valida esa suma: si no cierra, el error lo devuelve ARCA.

## (10023) La suma de los importes de `Iva` no coincide con `ImpIVA`

ARCA acepta una diferencia de hasta 0,01 por cada alícuota informada, o de hasta el 0,01 % del importe. Alcanza para el redondeo: si redondeás cada alícuota y el total por separado, pueden diferir en algún centavo. El SDK valida con el mismo margen antes de llamar a ARCA y, si la diferencia es mayor, lanza `El campo ImpIVA (…) debe ser igual a la suma de los importes del array Iva (…)`.

## (10016) El número o la fecha del comprobante no se corresponden con el próximo a autorizar

Asegúrate de que en los campos CbteDesde y CbteHasta estés ingresando el número del siguiente comprobante a autorizar. La documentación de la librería te muestra cómo obtener el número del último comprobante. Este error también puede ocurrir si intentas enviar un comprobante con una fecha anterior a la del último comprobante enviado. Para solucionarlo, debes enviarlo con una fecha igual o posterior.

## (10197) Si el comprobante es Débito o Crédito, enviar estructura CbteAsoc o PeriodoAsoc

En notas de crédito o débito ARCA exige asociar el comprobante original. Enviá `CbtesAsoc` (comprobante puntual) o `PeriodoAsoc` (`FchDesde` / `FchHasta` en `YYYYMMDD`) en `createVoucher` / `createNextVoucher`.

## 📜 Certificado no emitido por AC de confianza

Este error se produce cuando intentas utilizar certificados de prueba en modo producción o viceversa. Se soluciona cambiando los certificados por los correspondientes o cambiando el modo de la librería (modo de prueba o producción).

## ⚠️ Advertencia: openssl_pkcs7_sign(): error al obtener el certificado

Este error suele aparecer cuando se confunde el certificado con el CSR. Asegúrate de que la primera línea del certificado diga "--BEGIN CERTIFICATE--". Si encuentras algo diferente, ese no es el certificado correcto. Si este método no soluciona el problema, puedes generar un certificado nuevamente siguiendo los tutoriales en la página de ARCA.

## (600) Validación de Token: Error al verificar el hash: Validación de Hash: No se validó la firma digital

Este error suele aparecer al cambiar entre los modos de producción y prueba.

## (600) Validación de Token: CUIT no aparece en la lista de relaciones

Este error ocurre cuando intentas usar la librería con un CUIT diferente al que se utilizó al generar el certificado. Para solucionarlo, debes utilizar el mismo CUIT.

## (501) Error Interno de la Base de Datos

Este es un error interno de ARCA. La única solución es esperar a que lo solucionen.

## SOAP Fault: ns1:coe.notAuthorized Computador no autorizado a acceder al servicio

El problema radica en la falta de autorización para acceder al servicio web con el certificado que estás utilizando. Consulta el tutorial "Autorizar Servicio Web de Testing" para obtener instrucciones sobre cómo autorizar en modo de prueba y el tutorial "Autorizar Servicio Web de Producción" para autorizar en modo de producción.

## Unable to verify the first certificate

Este problema surge cuando tus certificados no tienen permisos para acceder al servicio solicitado, como por ejemplo, al consultar el padrón 5. Para solucionarlo, es necesario otorgar permisos de acceso, de manera similar a cómo lo hicimos al habilitar el servicio de facturación desde el sitio de ARCA.

## Errores de conexión SSL/TLS (Diffie-Hellman, handshake, etc.)

Si experimentas errores relacionados con SSL/TLS como:

- `Error: error:0308010C:digital envelope routines::unsupported`
- `Error: error:1408A0C1:SSL routines:ssl3_get_client_hello:no shared cipher`
- `EPROTO` o errores de handshake SSL

Estos errores pueden ocurrir cuando te conectas a servidores ARCA/AFIP legacy que utilizan parámetros Diffie-Hellman débiles.

**Solución:**

Si estás ejecutando en un entorno **Node.js** (no en Cloudflare Workers u otros edge runtimes), puedes habilitar el agente HTTPS legacy:

```ts
const arca = new Arca({
  cuit: 20111111112,
  cert: "contenido_del_certificado",
  key: "contenido_de_la_clave_privada",
  production: true,
  useHttpsAgent: true, // Habilita el agente HTTPS legacy
});
```

Checklist rápido para evitar confusiones:

- Si querés producción, usá `production: true`
- `useHttpsAgent: true` solo ajusta la capa TLS; no cambia el entorno
- Si omitís `production: true`, el SDK sigue apuntando a homologación

::: warning Importante

- Solo habilita `useHttpsAgent: true` si estás en **Node.js** y experimentas estos errores
- En entornos edge (Cloudflare Workers, etc.), este parámetro se ignora automáticamente
- Por defecto, `useHttpsAgent` es `false` para mejorar la compatibilidad con entornos modernos

Ver más detalles en la [documentación de configuración](/config#usehttpsagent).
:::

## Errores de conexión SSL/TLS en Producción (Issue #112)

Esta sección aplica cuando estás facturando contra AFIP en producción y aparecen errores como:

- `EPROTO`
- `dh key too small`
- fallas de handshake TLS

### Qué validar

1. Confirmá que realmente estás en producción con `production: true`
2. Si estás en Node.js, activá `useHttpsAgent: true`
3. Reintentá la operación contra WSFE

```ts
const arca = new Arca({
  cuit: 20111111112,
  cert: "contenido_del_certificado",
  key: "contenido_de_la_clave_privada",
  production: true,
  useHttpsAgent: true,
});
```

### Importante

- `useHttpsAgent: true` solo ajusta la capa TLS
- El entorno (producción/homologación) lo define únicamente `production`
- Si omitís `production: true`, el SDK sigue apuntando a homologación
