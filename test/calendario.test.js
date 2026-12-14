const test = require('node:test');
const assert = require('node:assert');
const { easter, costume } = require('../src/renderer/calendar');

const at = (y, m, d, h = 10, min = 0) => new Date(y, m - 1, d, h, min);

test('domingo de Pascua', () => {
  for (const [y, m, d] of [[2024, 3, 31], [2025, 4, 20], [2026, 4, 5], [2027, 3, 28], [2030, 4, 21]]) {
    assert.deepStrictEqual(easter(y), new Date(y, m - 1, d), String(y));
  }
});

test('disfraces de temporada', () => {
  assert.strictEqual(costume(at(2026, 12, 1)), 'navidad');
  assert.strictEqual(costume(at(2027, 1, 6)), 'navidad');
  assert.strictEqual(costume(at(2027, 1, 7)), null);
  assert.strictEqual(costume(at(2026, 10, 31)), 'halloween');
  assert.strictEqual(costume(at(2026, 11, 2)), null);
  assert.strictEqual(costume(at(2026, 8, 12)), 'verano');
  // Carnaval 2026: Pascua el 5 de abril, de 52 a 46 días antes
  assert.strictEqual(costume(at(2026, 2, 12)), 'carnaval');
  assert.strictEqual(costume(at(2026, 2, 18)), 'carnaval');
  assert.strictEqual(costume(at(2026, 2, 19)), null);
});

test('cumpleaños y despliegue mandan sobre la temporada', () => {
  assert.strictEqual(costume(at(2026, 12, 14), { birthday: '12-14' }), 'cumple');
  assert.strictEqual(costume(at(2026, 12, 14), { deployDay: '2026-12-14' }), 'despliegue');
  assert.strictEqual(costume(at(2026, 12, 15), { deployDay: '2026-12-14' }), 'navidad');
});

test('viernes por la tarde desde la hora de salida', () => {
  assert.strictEqual(costume(at(2026, 3, 13, 14, 59)), null);
  assert.strictEqual(costume(at(2026, 3, 13, 15, 0)), 'viernes');
  assert.strictEqual(costume(at(2026, 3, 13, 14, 0), { leaveFriday: '14:00' }), 'viernes');
  assert.strictEqual(costume(at(2026, 3, 12, 18, 0)), null);
});
