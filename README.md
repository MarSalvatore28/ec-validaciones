# ec-validaciones

[![Pruebas](https://github.com/MarSalvatore28/ec-validaciones/actions/workflows/ci.yml/badge.svg)](https://github.com/MarSalvatore28/ec-validaciones/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/ec-validaciones)](https://www.npmjs.com/package/ec-validaciones)
![Sin dependencias](https://img.shields.io/badge/dependencias-0-brightgreen)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-blue)

Valida **cédula**, **RUC** y **clave de acceso** de los comprobantes electrónicos del SRI de Ecuador, genera claves de acceso y calcula el **IVA**. Sin dependencias, para Node.js y el navegador, con tipos de TypeScript.

**Demo:** https://ec-validaciones.pages.dev

## Instalación

```bash
npm install ec-validaciones
```

## Uso

```js
import {
  validarCedula, validarRuc, validarClaveAcceso,
  generarClaveAcceso, desarmarClaveAcceso, calcularIva, identificar
} from 'ec-validaciones';

validarCedula('0929083012');
// { valido: true, provincia: 'Guayas' }

validarCedula('0929083013');
// { valido: false, error: 'El dígito verificador no coincide' }

validarRuc('0498190936001');
// { valido: true, tipo: 'privada', provincia: 'Carchi', establecimiento: '001' }

const clave = generarClaveAcceso({
  fecha: '01/12/2026', tipoComprobante: 'factura', ruc: '0929083012001', ambiente: 'pruebas',
  establecimiento: 1, puntoEmision: 1, secuencial: 123, codigoNumerico: 12345678
});
// '0112202601092908301200110010010000001231234567810'

validarClaveAcceso(clave).datos;
// { fecha: '01/12/2026', nombreComprobante: 'Factura', ruc: '0929083012001',
//   ambiente: 'pruebas', numero: '001-001-000000123', ... }

calcularIva(20.98, { incluido: true });
// { base: 18.24, iva: 2.74, total: 20.98 }

calcularIva(100, { tarifa: 5 }); // la tarifa va en porcentaje
// { base: 100, iva: 5, total: 105 }

identificar('0929-083-012');
// { que: 'cedula', valido: true, provincia: 'Guayas' }
```

Pasa siempre los números como **texto**: como número, `0912345678` pierde el cero inicial.

## Funciones

| Función | Qué hace |
|---|---|
| `validarCedula(cedula)` | 10 dígitos, provincia (01 a 24 o 30), tercer dígito de 0 a 5 y dígito verificador (módulo 10) |
| `validarRuc(ruc, { verificarDigito })` | 13 dígitos. Distingue persona natural (tercer dígito 0-5), sociedad privada (9) y entidad pública (6), con su módulo 11 y el establecimiento |
| `validarClaveAcceso(clave)` | 49 dígitos: fecha real, tipo de comprobante, RUC, ambiente y dígito verificador (módulo 11) |
| `generarClaveAcceso(opciones)` | Arma la clave de 49 dígitos con su dígito verificador |
| `desarmarClaveAcceso(clave)` | Separa la clave en fecha, comprobante, RUC, ambiente, serie, secuencial y código |
| `calcularIva(valor, { tarifa, incluido })` | IVA con redondeo a 2 decimales; separa el IVA de un precio que ya lo incluye. `tarifa` va en porcentaje y por defecto es 15 |
| `identificar(valor)` | Detecta si es cédula, RUC o clave de acceso, y la valida |
| `PROVINCIAS`, `TIPOS_COMPROBANTE` | Tablas de códigos |

### La tarifa del IVA va en porcentaje

`tarifa` es el porcentaje tal como se escribe en la factura: `15`, `5` o `0`. No es una fracción: con `0.15` la función calcula el 0,15 % y no avisa, porque esa tarifa también es un número válido.

```js
calcularIva(100, { tarifa: 15 });   // { base: 100, iva: 15, total: 115 }
calcularIva(100, { tarifa: 0.15 }); // { base: 100, iva: 0.15, total: 100.15 }: 0,15 %, no 15 %
```

Si tu sistema guarda la tarifa como fracción, multiplícala por 100 antes de pasarla.

### Redondeo

`calcularIva` y `redondear` redondean a centavos con la mitad hacia arriba; en negativos, la mitad se aleja de cero. La cuenta se hace en decimal exacto, no en flotante, así que los bordes de medio centavo no se pierden:

```js
calcularIva(13.70); // { base: 13.7, iva: 2.06, total: 15.76 }: 13,70 × 15 % = 2,055 → 2,06
redondear(-2.055);  // -2.06
```

Un número se toma por cómo se escribe (`2.055`, no `2.05499…` en binario); un texto como `'2.055'` se toma tal cual. El IVA se calcula sobre la base ya redondeada y cada valor se redondea una sola vez, así que la base y el IVA siempre suman el total, al centavo.

### Sobre los RUC de sociedades

El SRI ha emitido RUC de sociedades que no cumplen el dígito verificador por módulo 11. Si tu sistema los recibe, usa `validarRuc(ruc, { verificarDigito: false })`: en sociedades privadas y públicas solo revisa la estructura. Para confirmar que un RUC existe y está activo hay que consultar al SRI; esta librería solo revisa que el número esté bien formado.

## Pruebas

```bash
npm test
```

Los casos de prueba se calcularon con una implementación independiente y usan números ficticios. El algoritmo de la clave de acceso se comprobó también contra una clave real autorizada por el SRI. Las pruebas corren en GitHub Actions con Node 18, 20 y 22.

## Licencia

MIT © Marlo Valle
