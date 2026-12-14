// Comprueba que el arte entregado cumple lo que pide docs/arte/ARTE.md
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ART_REQUIRED, ART_OPTIONAL } = require('../src/main/parts');

const DIR = path.join(__dirname, '..', 'src', 'renderer', 'art');
const read = (n) => fs.readFileSync(path.join(DIR, n + '.svg'), 'utf8');

test('el manifiesto activa el arte', () => {
  assert.strictEqual(JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')).activo, true);
});

test('están todas las piezas obligatorias', () => {
  const missing = ART_REQUIRED.filter((n) => !fs.existsSync(path.join(DIR, n + '.svg')));
  assert.deepStrictEqual(missing, []);
});

test('cada pieza usa el lienzo y los elementos permitidos', () => {
  for (const n of [...ART_REQUIRED, ...ART_OPTIONAL]) {
    if (!fs.existsSync(path.join(DIR, n + '.svg'))) continue;
    const svg = read(n);
    const root = svg.match(/<svg\b[^>]*>/);
    assert.ok(root, n + ': sin <svg>');
    assert.match(root[0], /viewBox="0 0 512 768"/, n + ': lienzo distinto de 512 x 768');
    assert.doesNotMatch(root[0], /\s(width|height)=/, n + ': el <svg> no debe llevar width ni height');
    assert.doesNotMatch(svg, /<(image|text|filter|foreignObject|script)\b/, n + ': elemento no permitido');
  }
});

test('no sobran archivos que el programa no conoce', () => {
  const known = new Set([...ART_REQUIRED, ...ART_OPTIONAL]);
  const extra = fs.readdirSync(DIR).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).filter((n) => !known.has(n));
  assert.deepStrictEqual(extra, []);
});
