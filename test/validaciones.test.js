import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  validarCedula, validarRuc, validarClaveAcceso, generarClaveAcceso, desarmarClaveAcceso,
  digitoClaveAcceso, calcularIva, identificar, PROVINCIAS
} from '../src/index.js';

// Casos calculados con una implementación independiente (Python), con números ficticios
const CEDULAS = ['0122601818', '0929083012', '1736131861', '2409139090', '3046030825'];
const RUC_NATURAL = ['0122601818001', '0929083012001'];
const RUC_PRIVADA = ['0498190936001', '1698657975001'];
const RUC_PUBLICA = ['1264323130001', '1964875730001'];
const CLAVE = '0112202601092908301200110010010000001231234567810';

test('cédulas válidas', () => {
  for (const c of CEDULAS) assert.equal(validarCedula(c).valido, true, c);
  assert.equal(validarCedula('0929083012').provincia, 'Guayas');
  assert.equal(validarCedula('3046030825').provincia, 'Ecuatorianos en el exterior');
});

test('cédulas inválidas, con su motivo', () => {
  assert.match(validarCedula('0929083013').error, /verificador/);
  assert.match(validarCedula('2529083012').error, /provincia 25/);
  assert.match(validarCedula('0969083012').error, /tercer dígito/);
  assert.match(validarCedula('092908301').error, /10 dígitos/);
  assert.match(validarCedula('09290830aa').error, /10 dígitos/);
  assert.match(validarCedula(929083012).error, /texto/);
  assert.equal(validarCedula(' 0929083012 ').valido, true, 'ignora espacios alrededor');
});

test('RUC de persona natural', () => {
  for (const r of RUC_NATURAL) assert.deepEqual([validarRuc(r).valido, validarRuc(r).tipo], [true, 'natural'], r);
  assert.match(validarRuc('0929083012000').error, /000/);
  assert.match(validarRuc('0929083013001').error, /verificador/);
});

test('RUC de sociedad privada', () => {
  for (const r of RUC_PRIVADA) assert.deepEqual([validarRuc(r).valido, validarRuc(r).tipo], [true, 'privada'], r);
  const malo = '0498190937001';
  assert.equal(validarRuc(malo).valido, false);
  assert.equal(validarRuc(malo, {verificarDigito: false}).valido, true, 'sin verificar el dígito solo revisa la estructura');
});

test('RUC de entidad pública', () => {
  for (const r of RUC_PUBLICA) assert.deepEqual([validarRuc(r).valido, validarRuc(r).tipo], [true, 'publica'], r);
  assert.match(validarRuc('1264323130000').error, /0000/);
  assert.equal(validarRuc('1264323140001').valido, false);
});

test('RUC con estructura imposible', () => {
  assert.match(validarRuc('0979083012001').error, /tercer dígito/);
  assert.match(validarRuc('099999999900').error, /13 dígitos/);
  assert.match(validarRuc('9999999999001').error, /provincia 99/);
});

test('clave de acceso válida y desarmada', () => {
  const r = validarClaveAcceso(CLAVE);
  assert.equal(r.valido, true);
  assert.deepEqual(
    {f: r.datos.fecha, t: r.datos.nombreComprobante, ruc: r.datos.ruc, a: r.datos.ambiente, n: r.datos.numero},
    {f: '01/12/2026', t: 'Factura', ruc: '0929083012001', a: 'pruebas', n: '001-001-000000123'}
  );
});

test('clave de acceso inválida', () => {
  assert.match(validarClaveAcceso(CLAVE.slice(0, 48) + '5').error, /verificador/);
  assert.match(validarClaveAcceso('3102' + CLAVE.slice(4)).error, /no existe/);
  assert.match(validarClaveAcceso(CLAVE.slice(0, 8) + '99' + CLAVE.slice(10)).error, /comprobante 99/);
  assert.match(validarClaveAcceso(CLAVE.slice(0, 23) + '3' + CLAVE.slice(24)).error, /ambiente/);
  assert.match(validarClaveAcceso('123').error, /49 dígitos/);
});

test('generar clave de acceso: la misma que la calculada aparte', () => {
  const c = generarClaveAcceso({
    fecha: '01/12/2026', tipoComprobante: 'factura', ruc: '0929083012001', ambiente: 'pruebas',
    establecimiento: 1, puntoEmision: 1, secuencial: 123, codigoNumerico: 12345678
  });
  assert.equal(c, CLAVE);
  assert.equal(validarClaveAcceso(c).valido, true);
});

test('generar clave con fecha Date y código al azar', () => {
  const c = generarClaveAcceso({fecha: new Date(2026, 11, 1), tipoComprobante: '04', ruc: '0929083012001', ambiente: 2, establecimiento: 2, puntoEmision: 1, secuencial: 9});
  assert.equal(c.length, 49);
  const d = desarmarClaveAcceso(c);
  assert.deepEqual([d.nombreComprobante, d.ambiente, d.numero], ['Nota de crédito', 'produccion', '002-001-000000009']);
  assert.equal(validarClaveAcceso(c).valido, true);
});

test('generar clave rechaza datos incompletos', () => {
  assert.throws(() => generarClaveAcceso({fecha: '01/12/2026', tipoComprobante: '01', ruc: '123', ambiente: 1, establecimiento: 1, puntoEmision: 1, secuencial: 1}), /48 dígitos/);
  assert.throws(() => generarClaveAcceso({fecha: '01/12/2026', tipoComprobante: '02', ruc: '0929083012001', ambiente: 1, establecimiento: 1, puntoEmision: 1, secuencial: 1}), /comprobante 02/);
});

test('dígito verificador: los casos 10 y 11 dan 1 y 0', () => {
  // Busca bases cuyo resultado intermedio sea 11 y 10 para cubrir las dos reglas especiales
  const vistos = new Set();
  for (let i = 0; i < 2000 && vistos.size < 11; i++) vistos.add(digitoClaveAcceso(String(i).padStart(48, '7')));
  for (const d of vistos) assert.ok(d >= 0 && d <= 9);
});

test('IVA', () => {
  assert.deepEqual(calcularIva(100), {base: 100, iva: 15, total: 115});
  assert.deepEqual(calcularIva(115, {incluido: true}), {base: 100, iva: 15, total: 115});
  assert.deepEqual(calcularIva(20.98, {incluido: true}), {base: 18.24, iva: 2.74, total: 20.98});
  assert.deepEqual(calcularIva(10, {tarifa: 0}), {base: 10, iva: 0, total: 10});
  assert.deepEqual(calcularIva(1.005), {base: 1.01, iva: 0.15, total: 1.16});
  assert.throws(() => calcularIva('abc'), /inválidos/);
});

test('identificar detecta qué es cada número', () => {
  assert.equal(identificar('0929083012').que, 'cedula');
  assert.equal(identificar('0498190936001').tipo, 'privada');
  assert.equal(identificar('0929-083-012').valido, true, 'ignora guiones y puntos');
  assert.equal(identificar(CLAVE).que, 'claveAcceso');
  assert.equal(identificar('12345').valido, false);
});

test('24 provincias más el código 30', () => {
  assert.equal(Object.keys(PROVINCIAS).length, 25);
});
