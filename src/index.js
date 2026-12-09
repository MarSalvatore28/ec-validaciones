// ec-validaciones · cédula, RUC y clave de acceso del SRI (Ecuador), sin dependencias.

export const PROVINCIAS = Object.freeze({
  '01': 'Azuay', '02': 'Bolívar', '03': 'Cañar', '04': 'Carchi', '05': 'Cotopaxi', '06': 'Chimborazo',
  '07': 'El Oro', '08': 'Esmeraldas', '09': 'Guayas', '10': 'Imbabura', '11': 'Loja', '12': 'Los Ríos',
  '13': 'Manabí', '14': 'Morona Santiago', '15': 'Napo', '16': 'Pastaza', '17': 'Pichincha', '18': 'Tungurahua',
  '19': 'Zamora Chinchipe', '20': 'Galápagos', '21': 'Sucumbíos', '22': 'Orellana',
  '23': 'Santo Domingo de los Tsáchilas', '24': 'Santa Elena', '30': 'Ecuatorianos en el exterior'
});

export const TIPOS_COMPROBANTE = Object.freeze({
  '01': 'Factura', '03': 'Liquidación de compra', '04': 'Nota de crédito',
  '05': 'Nota de débito', '06': 'Guía de remisión', '07': 'Comprobante de retención'
});

const ALIAS_COMPROBANTE = {
  factura: '01', liquidacion: '03', notacredito: '04', notadebito: '05', guia: '06', guiaremision: '06', retencion: '07'
};

const resultado = (valido, error, extra = {}) => (valido ? {valido: true, ...extra} : {valido: false, error, ...extra});

// Acepta solo texto: un número pierde los ceros iniciales (0912345678 → 912345678)
function texto(valor, nombre) {
  if (typeof valor !== 'string') return {error: `La ${nombre} debe ser un texto (string) para no perder los ceros iniciales`};
  return {v: valor.trim()};
}

/** Dígito verificador de cédula (módulo 10) para los 9 primeros dígitos. */
export function digitoCedula(nueveDigitos) {
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    let p = Number(nueveDigitos[i]) * (i % 2 === 0 ? 2 : 1);
    if (p > 9) p -= 9;
    suma += p;
  }
  return (10 - (suma % 10)) % 10;
}

/** Valida una cédula ecuatoriana de 10 dígitos. */
export function validarCedula(cedula) {
  const t = texto(cedula, 'cédula');
  if (t.error) return resultado(false, t.error);
  const c = t.v;
  if (!/^\d{10}$/.test(c)) return resultado(false, 'La cédula debe tener 10 dígitos');
  const prov = c.slice(0, 2);
  if (!PROVINCIAS[prov]) return resultado(false, `El código de provincia ${prov} no existe`);
  if (Number(c[2]) > 5) return resultado(false, 'El tercer dígito de una cédula va de 0 a 5');
  if (digitoCedula(c) !== Number(c[9])) return resultado(false, 'El dígito verificador no coincide');
  return resultado(true, null, {provincia: PROVINCIAS[prov]});
}

function modulo11(digitos, coeficientes) {
  const suma = coeficientes.reduce((s, k, i) => s + Number(digitos[i]) * k, 0);
  const r = suma % 11;
  return r === 0 ? 0 : 11 - r;
}

/**
 * Valida un RUC de 13 dígitos y dice de qué tipo es.
 * opciones.verificarDigito (por defecto true): el SRI ha emitido RUC de sociedades que no cumplen
 * el módulo 11; con false, en sociedades privadas y públicas solo se revisa la estructura.
 */
export function validarRuc(ruc, opciones = {}) {
  const {verificarDigito = true} = opciones;
  const t = texto(ruc, 'RUC');
  if (t.error) return resultado(false, t.error);
  const r = t.v;
  if (!/^\d{13}$/.test(r)) return resultado(false, 'El RUC debe tener 13 dígitos');
  const prov = r.slice(0, 2);
  if (!PROVINCIAS[prov]) return resultado(false, `El código de provincia ${prov} no existe`);
  const tercero = Number(r[2]);

  if (tercero <= 5) {
    const ced = validarCedula(r.slice(0, 10));
    if (!ced.valido) return resultado(false, ced.error.replace('cédula', 'parte de cédula del RUC'), {tipo: 'natural'});
    if (r.slice(10) === '000') return resultado(false, 'El establecimiento no puede ser 000', {tipo: 'natural'});
    return resultado(true, null, {tipo: 'natural', provincia: PROVINCIAS[prov], establecimiento: r.slice(10)});
  }
  if (tercero === 9) {
    if (verificarDigito) {
      const v = modulo11(r, [4, 3, 2, 7, 6, 5, 4, 3, 2]);
      if (v === 10 || v !== Number(r[9])) return resultado(false, 'El dígito verificador no coincide', {tipo: 'privada'});
    }
    if (r.slice(10) === '000') return resultado(false, 'El establecimiento no puede ser 000', {tipo: 'privada'});
    return resultado(true, null, {tipo: 'privada', provincia: PROVINCIAS[prov], establecimiento: r.slice(10)});
  }
  if (tercero === 6) {
    if (verificarDigito) {
      const v = modulo11(r, [3, 2, 7, 6, 5, 4, 3, 2]);
      if (v === 10 || v !== Number(r[8])) return resultado(false, 'El dígito verificador no coincide', {tipo: 'publica'});
    }
    if (r.slice(9) === '0000') return resultado(false, 'El establecimiento no puede ser 0000', {tipo: 'publica'});
    return resultado(true, null, {tipo: 'publica', provincia: PROVINCIAS[prov], establecimiento: r.slice(9)});
  }
  return resultado(false, 'El tercer dígito no corresponde a ningún tipo de RUC (0-5, 6 o 9)');
}

/** Dígito verificador de la clave de acceso (módulo 11, pesos 2 a 7 desde la derecha). */
export function digitoClaveAcceso(cuarentaYOcho) {
  let suma = 0, peso = 2;
  for (let i = cuarentaYOcho.length - 1; i >= 0; i--) {
    suma += Number(cuarentaYOcho[i]) * peso;
    peso = peso === 7 ? 2 : peso + 1;
  }
  const v = 11 - (suma % 11);
  return v === 11 ? 0 : v === 10 ? 1 : v;
}

/** Separa una clave de acceso de 49 dígitos en sus partes, sin validarla. */
export function desarmarClaveAcceso(clave) {
  const c = String(clave).trim();
  const tipo = c.slice(8, 10);
  return {
    fecha: `${c.slice(0, 2)}/${c.slice(2, 4)}/${c.slice(4, 8)}`,
    tipoComprobante: tipo,
    nombreComprobante: TIPOS_COMPROBANTE[tipo] || null,
    ruc: c.slice(10, 23),
    ambiente: c[23] === '1' ? 'pruebas' : c[23] === '2' ? 'produccion' : null,
    establecimiento: c.slice(24, 27),
    puntoEmision: c.slice(27, 30),
    secuencial: c.slice(30, 39),
    numero: `${c.slice(24, 27)}-${c.slice(27, 30)}-${c.slice(30, 39)}`,
    codigoNumerico: c.slice(39, 47),
    tipoEmision: c[47],
    digitoVerificador: c[48]
  };
}

/** Valida una clave de acceso de comprobante electrónico del SRI (49 dígitos). */
export function validarClaveAcceso(clave) {
  const t = texto(clave, 'clave de acceso');
  if (t.error) return resultado(false, t.error);
  const c = t.v;
  if (!/^\d{49}$/.test(c)) return resultado(false, 'La clave de acceso debe tener 49 dígitos');
  const d = desarmarClaveAcceso(c);
  const [dia, mes, anio] = d.fecha.split('/').map(Number);
  const f = new Date(Date.UTC(anio, mes - 1, dia));
  if (f.getUTCDate() !== dia || f.getUTCMonth() !== mes - 1) return resultado(false, `La fecha ${d.fecha} no existe`, {datos: d});
  if (!d.nombreComprobante) return resultado(false, `El tipo de comprobante ${d.tipoComprobante} no existe`, {datos: d});
  if (!d.ambiente) return resultado(false, 'El ambiente debe ser 1 (pruebas) o 2 (producción)', {datos: d});
  if (!validarRuc(d.ruc, {verificarDigito: false}).valido) return resultado(false, 'El RUC dentro de la clave no es válido', {datos: d});
  if (digitoClaveAcceso(c.slice(0, 48)) !== Number(c[48])) return resultado(false, 'El dígito verificador no coincide', {datos: d});
  return resultado(true, null, {datos: d});
}

const ceros = (v, n) => String(v).padStart(n, '0');

/** Genera una clave de acceso de 49 dígitos con su dígito verificador. */
export function generarClaveAcceso(o) {
  const fecha = o.fecha instanceof Date
    ? `${ceros(o.fecha.getDate(), 2)}${ceros(o.fecha.getMonth() + 1, 2)}${o.fecha.getFullYear()}`
    : String(o.fecha).replace(/\D/g, '');
  const tipo = ALIAS_COMPROBANTE[String(o.tipoComprobante).toLowerCase().replace(/[\s_-]/g, '')] || ceros(o.tipoComprobante, 2);
  const ambiente = {pruebas: '1', produccion: '2', 'producción': '2'}[o.ambiente] || String(o.ambiente);
  const codigo = o.codigoNumerico != null ? ceros(o.codigoNumerico, 8) : ceros(Math.floor(Math.random() * 1e8), 8);
  const base = fecha + tipo + String(o.ruc) + ambiente + ceros(o.establecimiento, 3) + ceros(o.puntoEmision, 3) +
    ceros(o.secuencial, 9) + codigo + String(o.tipoEmision ?? 1);
  if (!/^\d{48}$/.test(base)) throw new Error('Datos inválidos: la clave sin el dígito verificador debe tener 48 dígitos');
  if (!TIPOS_COMPROBANTE[tipo]) throw new Error(`El tipo de comprobante ${tipo} no existe`);
  if (!['1', '2'].includes(ambiente)) throw new Error('El ambiente debe ser 1 (pruebas) o 2 (producción)');
  return base + digitoClaveAcceso(base);
}

// Dinero sin flotantes: los importes se cuentan en centavos con BigInt.

// Un número o texto como decimal exacto {m, e}, que vale m / 10^e (e >= 0), o null si no es finito.
// Un número se toma por su forma decimal más corta: 2.055 es '2.055', no 2.05499... en binario.
// Un texto decimal se toma tal cual, sin pasar por flotante.
const DECIMAL = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i;
function decimal(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n)) return null;
  const s = typeof valor === 'string' ? valor.trim() : '';
  let p = DECIMAL.exec(s);
  if (!p || !(p[2] || p[3]) || Math.abs(Number(p[4] || 0)) > 400) p = DECIMAL.exec(String(n));
  const [, signo, entero = '', fraccion = '', exp = '0'] = p;
  const m = BigInt(signo + (entero + fraccion || '0'));
  const e = fraccion.length - Number(exp);
  return e < 0 ? {m: m * 10n ** BigInt(-e), e: 0n} : {m, e: BigInt(e)};
}

// n / d en enteros (d > 0), con la mitad alejándose de cero
function dividir(n, d) {
  const signo = n < 0n ? -1n : 1n;
  return signo * ((signo * n * 2n + d) / (2n * d));
}

const centavos = ({m, e}) => (e <= 2n ? m * 10n ** (2n - e) : dividir(m, 10n ** (e - 2n)));

// Centavos al número más cercano en dólares. Hasta 2^53 la división da ese mismo número.
const SEGURO = BigInt(Number.MAX_SAFE_INTEGER);
function aNumero(c) {
  const a = c < 0n ? -c : c;
  if (a <= SEGURO) return Number(c) / 100;
  const n = Number(`${a / 100n}.${String(a % 100n).padStart(2, '0')}`);
  return c < 0n ? -n : n;
}

/**
 * Redondea a 2 decimales, como se presentan los valores en los comprobantes.
 * La mitad sube (en negativos, se aleja de cero): 2.055 → 2.06, -2.055 → -2.06.
 * La cuenta es exacta, en decimal, sin errores de flotante.
 */
export function redondear(n) {
  const d = decimal(n);
  return d ? aNumero(centavos(d)) : Number(n);
}

/**
 * IVA de un valor. Con incluido: true, separa el IVA de un precio que ya lo incluye.
 * La tarifa va en porcentaje: 15 para el 15 %. Con 0.15 calcula el 0,15 %.
 * calcularIva(100) → {base: 100, iva: 15, total: 115}
 * calcularIva(100, {tarifa: 5}) → {base: 100, iva: 5, total: 105}
 * calcularIva(115, {incluido: true}) → {base: 100, iva: 15, total: 115}
 * @param {number|string} valor
 * @param {{tarifa?: number, incluido?: boolean}} [opciones] tarifa en porcentaje (15 por defecto)
 */
export function calcularIva(valor, {tarifa = 15, incluido = false} = {}) {
  const v = decimal(valor), t = decimal(tarifa);
  if (!v || !t || t.m < 0n) throw new Error('Valor o tarifa inválidos');
  const cien = 100n * 10n ** t.e; // 100 % en la escala de la tarifa
  if (incluido) {
    // base = valor × 100 / (100 + tarifa), redondeada una sola vez
    const total = centavos(v);
    const base = dividir(v.m * 100n * cien, (cien + t.m) * 10n ** v.e);
    return {base: aNumero(base), iva: aNumero(total - base), total: aNumero(total)};
  }
  const base = centavos(v), iva = dividir(base * t.m, cien);
  return {base: aNumero(base), iva: aNumero(iva), total: aNumero(base + iva)};
}

/** Detecta qué es un número de identificación y lo valida: cédula (10), RUC (13) o clave de acceso (49). */
export function identificar(valor) {
  const v = typeof valor === 'string' ? valor.replace(/[\s.-]/g, '') : valor;
  if (typeof v !== 'string') return resultado(false, 'El valor debe ser un texto (string)');
  if (v.length === 10) return {que: 'cedula', ...validarCedula(v)};
  if (v.length === 13) return {que: 'ruc', ...validarRuc(v)};
  if (v.length === 49) return {que: 'claveAcceso', ...validarClaveAcceso(v)};
  return resultado(false, 'Debe tener 10 (cédula), 13 (RUC) o 49 dígitos (clave de acceso)');
}
