// node pruebas/imposicion.cjs: el orden de páginas en el papel, sin navegador
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const c = vm.createContext({}); vm.runInContext(fs.readFileSync(__dirname + '/../js/imprenta.js', 'utf8').split('const imp =')[0], c);
const J = x => JSON.parse(JSON.stringify(x));
assert.deepEqual(J(c.cuadernillo(8)).map(x => x.p), [[7, 0], [1, 6], [5, 2], [3, 4]]);
// 6 páginas: dos blancas antes de la contratapa, y la contratapa sigue afuera
assert.deepEqual(J(c.cuadernillo(6)).map(x => x.p), [[5, 0], [1, null], [null, 2], [3, 4]]);
for (let n = 1; n < 60; n++) {
  const caras = J(c.cuadernillo(n)), v = caras.flatMap(x => x.p).filter(x => x != null).sort((a, b) => a - b);
  assert.deepEqual(v, Array.from({ length: n }, (_, i) => i));
  // en cada hoja, lo que queda espalda con espalda son páginas consecutivas
  const o = J(c.conBlancas(n, 4)); for (let i = 0; i < caras.length; i += 2) assert.equal(caras[i].p[1] ?? -1, o[i] ?? -1), assert.equal(caras[i + 1].p[0] ?? -1, o[i + 1] ?? -1);
}
const m = J(c.miniOcho(8))[0]; assert.deepEqual([m.arriba, m.abajo], [[6, 5, 4, 3], [7, 0, 1, 2]]);
console.log('imposición: bien');
