const test = require('node:test');
const assert = require('node:assert');
const { LIST, newlyUnlocked } = require('../src/main/achievements');
const { classify } = require('../src/main/clipwatch');
const { step, bar } = require('../src/main/pet');

test('logros: se desbloquean al llegar y solo una vez', () => {
  assert.deepStrictEqual(newlyUnlocked({ pokes: 99 }, {}).map((a) => a.id), []);
  assert.deepStrictEqual(newlyUnlocked({ pokes: 100 }, {}).map((a) => a.id), ['pokes']);
  assert.deepStrictEqual(newlyUnlocked({ pokes: 500 }, { pokes: '2026-12-18' }), []);
});

test('logros: cada uno con un disfraz que existe y distinto', () => {
  const known = ['navidad', 'halloween', 'carnaval', 'verano', 'cumple', 'despliegue', 'viernes'];
  for (const a of LIST) assert.ok(known.includes(a.costume), a.id);
  assert.strictEqual(new Set(LIST.map((a) => a.costume)).size, LIST.length);
});

test('portapapeles: errores, gritos y texto normal', () => {
  assert.strictEqual(classify('PHP Fatal error: Uncaught TypeError in index.php:12'), 'error');
  assert.strictEqual(classify('Traceback (most recent call last):\n  File "x.py"'), 'error');
  assert.strictEqual(classify('    at Object.<anonymous> (C:\\app\\main.js:10:5)'), 'error');
  assert.strictEqual(classify('ESTO TIENE QUE ESTAR PARA HOY SIN FALTA'), 'shout');
  assert.strictEqual(classify('SELECT_ALL_FROM'), null);
  assert.strictEqual(classify('Hola, ¿qué tal va el informe?'), null);
  assert.strictEqual(classify('corto'), null);
});

test('voz: sin Piper no se rompe y devuelve null', async () => {
  const { createTTS } = require('../src/main/tts');
  const tts = createTTS({ dirs: ['C:/no/existe'] });
  assert.strictEqual(tts.available(), false);
  assert.strictEqual(await tts.speak('hola'), null);
});

test('mascota: come, se cansa y duerme', () => {
  const s = { food: 50, energy: 50, mood: 50 };
  const awake = step(s, { sleeping: false, active: true });
  assert.ok(awake.food < 50 && awake.energy < 50);
  const asleep = step(s, { sleeping: true, active: false });
  assert.ok(asleep.energy > 50 && asleep.food === 50);
  assert.strictEqual(step({ food: 0, energy: 0, mood: 0 }, { sleeping: false, active: true }).food, 0);
  assert.strictEqual(bar(100), '▰▰▰▰▰');
  assert.strictEqual(bar(0), '▱▱▱▱▱');
});
