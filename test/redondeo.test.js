import {test} from 'node:test';
import assert from 'node:assert/strict';
import {redondear, calcularIva} from '../src/index.js';

// Referencia exacta en enteros: n / d con la mitad alejándose de cero (d > 0)
function dividir(n, d) {
  const signo = n < 0n ? -1n : 1n;
  return signo * ((signo * n * 2n + d) / (2n * d));
}
const aDolares = centavos => Number(centavos) / 100;

const TARIFAS = [0, 5, 8, 12, 13, 14, 15];

test('IVA de un borde exacto de medio centavo: 13,70 × 15 % = 2,055 → 2,06', () => {
  assert.deepEqual(calcularIva(13.7), {base: 13.7, iva: 2.06, total: 15.76});
  assert.deepEqual(calcularIva('13.70'), {base: 13.7, iva: 2.06, total: 15.76});
  assert.deepEqual(calcularIva(0.1, {tarifa: 5}), {base: 0.1, iva: 0.01, total: 0.11});
});

test('IVA: de 0,01 a 1000,00 en cada tarifa, igual que la cuenta en enteros', () => {
  for (const tarifa of TARIFAS) {
    const t = BigInt(tarifa);
    for (let c = 1; c <= 100000; c++) {
      const iva = dividir(BigInt(c) * t, 100n);
      const esperado = {base: aDolares(c), iva: aDolares(iva), total: aDolares(BigInt(c) + iva)};
      const r = calcularIva(c / 100, {tarifa});
      if (r.base !== esperado.base || r.iva !== esperado.iva || r.total !== esperado.total) {
        assert.deepEqual(r, esperado, `${c / 100} al ${tarifa} %`);
      }
    }
  }
});

test('IVA incluido: de 0,01 a 1000,00 en cada tarifa, igual que la cuenta en enteros', () => {
  for (const tarifa of TARIFAS) {
    const d = BigInt(100 + tarifa);
    for (let c = 1; c <= 100000; c++) {
      const base = dividir(BigInt(c) * 100n, d);
      const esperado = {base: aDolares(base), iva: aDolares(BigInt(c) - base), total: aDolares(c)};
      const r = calcularIva(c / 100, {tarifa, incluido: true});
      if (r.base !== esperado.base || r.iva !== esperado.iva || r.total !== esperado.total) {
        assert.deepEqual(r, esperado, `${c / 100} con el ${tarifa} % incluido`);
      }
    }
  }
});

test('redondear: la mitad sube', () => {
  assert.equal(redondear(2.055), 2.06);
  assert.equal(redondear(1.005), 1.01);
  assert.equal(redondear(0.125), 0.13);
  assert.equal(redondear(8.345), 8.35);
  assert.equal(redondear(1.0049999), 1);
  assert.equal(redondear(1.23456), 1.23);
});

test('redondear: de 0,000 a 100,000 en milésimas, igual que la cuenta en enteros', () => {
  for (let k = 0; k <= 100000; k++) {
    assert.equal(redondear(k / 1000), aDolares(dividir(BigInt(k), 10n)), String(k / 1000));
    assert.equal(redondear(-k / 1000), aDolares(dividir(BigInt(-k), 10n)), String(-k / 1000));
  }
});

test('redondear: negativos, simétricos (la mitad se aleja de cero)', () => {
  assert.equal(redondear(-2.055), -2.06);
  assert.equal(redondear(-0.005), -0.01);
  assert.equal(redondear(-1.004), -1);
  assert.equal(redondear(-1.23456), -1.23);
  assert.equal(redondear(-0.001), 0, 'cero sin signo');
});

test('redondear: más decimales, textos y valores grandes o pequeños', () => {
  assert.equal(redondear('3.145'), 3.15);
  assert.equal(redondear(' 3.144 '), 3.14);
  assert.equal(redondear('2.0549999999999999'), 2.05, 'un texto se toma tal cual, sin pasar por flotante');
  assert.equal(redondear(0.00499999), 0);
  assert.equal(redondear(1e-7), 0);
  assert.equal(redondear(123456789.125), 123456789.13);
  assert.equal(redondear(1e21), 1e21);
  assert.equal(redondear(10), 10);
  assert.ok(Number.isNaN(redondear(NaN)));
  assert.equal(redondear(Infinity), Infinity);
});

test('IVA con valores de más decimales y tarifas con decimales', () => {
  assert.deepEqual(calcularIva(13.695), {base: 13.7, iva: 2.06, total: 15.76});
  assert.deepEqual(calcularIva(13.6949), {base: 13.69, iva: 2.05, total: 15.74});
  assert.deepEqual(calcularIva(1, {tarifa: 2.5}), {base: 1, iva: 0.03, total: 1.03});
  assert.deepEqual(calcularIva(0.33, {tarifa: 12.5}), {base: 0.33, iva: 0.04, total: 0.37});
  assert.deepEqual(calcularIva(4.06, {tarifa: 12, incluido: true}), {base: 3.63, iva: 0.43, total: 4.06});
  assert.deepEqual(calcularIva(115.004, {incluido: true}), {base: 100, iva: 15, total: 115});
  assert.deepEqual(calcularIva(12345678.9), {base: 12345678.9, iva: 1851851.84, total: 14197530.74});
});

test('IVA: los casos de siempre no cambian', () => {
  assert.deepEqual(calcularIva(100), {base: 100, iva: 15, total: 115});
  assert.deepEqual(calcularIva('100'), {base: 100, iva: 15, total: 115});
  assert.deepEqual(calcularIva(100, {tarifa: 5}), {base: 100, iva: 5, total: 105});
  assert.deepEqual(calcularIva(100, {tarifa: 0.15}), {base: 100, iva: 0.15, total: 100.15});
  assert.deepEqual(calcularIva(20.98, {incluido: true}), {base: 18.24, iva: 2.74, total: 20.98});
  assert.deepEqual(calcularIva(19.99), {base: 19.99, iva: 3, total: 22.99});
  assert.deepEqual(calcularIva(-10), {base: -10, iva: -1.5, total: -11.5});
  assert.throws(() => calcularIva('abc'), /inválidos/);
  assert.throws(() => calcularIva(10, {tarifa: -1}), /inválidos/);
  assert.throws(() => calcularIva(Infinity), /inválidos/);
});
