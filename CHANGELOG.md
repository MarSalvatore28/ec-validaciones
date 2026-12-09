# Cambios

## Sin publicar

- `redondear` y `calcularIva` redondean con aritmética exacta. Antes la cuenta iba en flotante y los bordes de medio centavo bajaban: `calcularIva(13.70)` daba 2,05 de IVA en vez de 2,06. Ahora la mitad siempre sube, y en negativos se aleja de cero (`redondear(-2.055)` da -2,06; antes, -2,05). Entre 0,01 y 1000,00 cambia un centavo en 1277 casos al 15 %, 96 al 5 % y, con el IVA incluido, 2179 al 12 %; los demás resultados quedan igual.
- `redondear` ya no devuelve `-0`: un negativo que redondea a cero da `0`.

## 1.0.0

- Primera versión: cédula, RUC, clave de acceso del SRI e IVA.
