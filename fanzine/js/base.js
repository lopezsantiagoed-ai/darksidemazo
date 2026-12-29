'use strict';
/* Base: constantes, utilidades y modelo de datos.
   Todas las medidas de página están en milímetros; los cuerpos de letra, en puntos. */
const MM = 96 / 25.4;
const uid = () => Math.random().toString(36).slice(2, 10);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const copia = o => JSON.parse(JSON.stringify(o));
/* h('div.clase', {attrs}, ...hijos): crea nodos siempre con textContent, nunca con HTML ajeno */
function h(tag, attrs, ...kids) {
  const [t, ...cl] = tag.split('.');
  const n = document.createElement(t || 'div');
  if (cl.length) n.className = cl.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(n.style, v);
    else if (k === 'data') Object.assign(n.dataset, v);
    else if (k in n && k !== 'list' && k !== 'form') n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.flat().filter(x => x != null && x !== false));
  return n;
}
/* Azar con semilla: los bordes rasgados salen siempre iguales */
function azar(seed) {
  let a = 2166136261;
  for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FUENTES = {
  'Anton': 'Afiche', 'Abril Fatface': 'Revista', 'EB Garamond': 'Libro',
  'Courier Prime': 'Máquina de escribir', 'Work Sans': 'Manual', 'Reenie Beanie': 'A mano',
};
const FORMATOS = {
  a5: { n: 'A5, hojas A4 dobladas al medio', W: 148, H: 210, hoja: [297, 210], hn: 'A4' },
  mini: { n: 'Mini de 8 páginas, una sola hoja A4', W: 74.25, H: 105, hoja: [297, 210], hn: 'A4' },
  a6: { n: 'A6, hojas A5 dobladas al medio', W: 105, H: 148, hoja: [210, 148], hn: 'A5' },
  media: { n: 'Media carta, hojas carta dobladas', W: 139.7, H: 215.9, hoja: [279.4, 215.9], hn: 'carta' },
  cuadrado: { n: 'Cuadrado 14 cm, hojas A4 con corte', W: 140, H: 140, hoja: [297, 210], hn: 'A4' },
};
const TINTAS = [
  ['Rosa flúo', '#ff48b0'], ['Azul medio', '#3255a4'], ['Amarillo', '#ffe800'], ['Negro', '#1a1a1a'],
  ['Rojo', '#f15060'], ['Naranja', '#ff6c2f'], ['Verde', '#00a95c'], ['Turquesa', '#00838a'], ['Violeta', '#765ba7'],
];
const TIPOS = {
  ensayo: 'Ensayo', poema: 'Poema', cuento: 'Cuento', receta: 'Receta', manual: 'Manual',
  foto: 'Foto', ilustracion: 'Ilustración', serigrafia: 'Serigrafía', recorte: 'Recorte', consigna: 'Consigna',
};
const ESTADOS = { idea: 'Idea', borrador: 'Borrador', listo: 'Listo' };

/* Paletas de tres tintas. La segunda siempre es la oscura: con ella se escribe. */
const PALETAS = [
  ['Riso', ['#ff48b0', '#3255a4', '#ffe800'], '#ffffff'],
  ['Colodión', ['#b98a5e', '#3b2a20', '#e3c9a0'], '#f7f1e6'],
  ['Fotocopia', ['#f15060', '#1a1a1a', '#c4c4c4'], '#ffffff'],
  ['Cianotipo', ['#4fb8dc', '#1d3a7a', '#cfe3f1'], '#ffffff'],
  ['Kiosco', ['#ff6c2f', '#1f2a44', '#ffd23f'], '#f4efe3'],
  ['Selva', ['#00a95c', '#3d2b6b', '#ffe800'], '#ffffff'],
  ['Siesta', ['#ff8a5c', '#6b1f3a', '#ffc2d1'], '#fffaf3'],
];
/* Un estilo viste letras y tratamiento de imagen; la paleta se elige aparte. */
const ESTILOS = {
  serigrafia: { n: 'Serigrafía', d: 'Afiche y trama de puntos', tit: 'Anton', sub: 'Abril Fatface', cuerpo: 'EB Garamond', modo: 'trama', pal: 0 },
  fotocopia: { n: 'Fotocopia', d: 'Máquina de escribir y alto contraste', tit: 'Anton', sub: 'Courier Prime', cuerpo: 'Courier Prime', modo: 'umbral', pal: 2 },
  cuaderno: { n: 'Cuaderno', d: 'A mano y con grano', tit: 'Reenie Beanie', sub: 'Reenie Beanie', cuerpo: 'Courier Prime', modo: 'grano', pal: 6 },
  poemario: { n: 'Poemario', d: 'Letra de libro, tono suave', tit: 'EB Garamond', sub: 'EB Garamond', cuerpo: 'EB Garamond', modo: 'tono', pal: 1 },
  revista: { n: 'Revista', d: 'Titulares gordos y líneas', tit: 'Abril Fatface', sub: 'Abril Fatface', cuerpo: 'Work Sans', modo: 'lineas', pal: 4 },
};

/* Documento abierto. `recursos` (imágenes) vive aparte para que deshacer sea liviano. */
let doc = null;
let recursos = {};

const pieza = (type, title, o = {}) => ({ id: uid(), type, title, status: 'idea', who: '', notes: '', body: '', ...o });
const capitulo = (name, ink, pieces = []) => ({ id: uid(), name, ink, pieces });
const pagina = (els = [], o = {}) => ({ id: uid(), bg: null, fondo: null, piece: null, ch: null, els, ...o });

const texto = (t, x, y, w, hh, o = {}) => ({
  id: uid(), type: 'text', t, x, y, w, h: hh, rot: 0, op: 1, blend: 'multiply',
  font: 'EB Garamond', size: 11, tam: 0, lead: 1.35, track: 0, align: 'left', va: 'top', cols: 1,
  bold: false, ital: false, upper: false, ink: 't2', bg: null, ransom: false, ph: '', flow: null, ...o,
});
const imagen = (asset, x, y, w, hh, o = {}) => ({
  id: uid(), type: 'image', asset, x, y, w, h: hh, rot: 0, op: 1, blend: 'multiply',
  mode: asset ? 'trama' : 'original', ink: 't2', cell: 1.1, ang: 45, bri: 0, con: 0, inv: false,
  zoom: 1, fx: .5, fy: .5, cut: null, ph: '', ...o,
});
const forma = (shape, x, y, w, hh, o = {}) => ({
  id: uid(), type: 'shape', shape, x, y, w, h: hh, rot: 0, op: 1, blend: 'multiply',
  ink: 't1', fill: 'lleno', cell: 2.5, ...o,
});

function docNuevo(name, size = 'a5', inks = [0, 1, 2]) {
  const f = FORMATOS[size];
  return {
    v: 1, id: uid(), name, size, W: f.W, H: f.H, paper: '#ffffff', misreg: 0, estilo: null,
    inks: inks.map((i, k) => ({ id: 't' + (k + 1), name: TINTAS[i][0], hex: TINTAS[i][1] })),
    chapters: [], pages: [], deck: mazoInicial(),
  };
}
const HEX = /^#[0-9a-f]{6}$/i;
const tinta = id => doc.inks.find(i => i.id === id);
/* Color de una tinta según el contexto. En una separación (plate) la tinta pedida va en negro
   y todo lo demás en blanco: con "multiply" el blanco no molesta y con "normal" cala lo de abajo. */
function colorTinta(id, plate) {
  if (plate) return id === plate ? '#000000' : '#ffffff';
  if (id === 'papel') return HEX.test(doc.paper) ? doc.paper : '#ffffff';
  const t = tinta(id);
  return t && HEX.test(t.hex) ? t.hex : '#1a1a1a';
}
const piezas = () => doc.chapters.flatMap(c => c.pieces);
const buscarPieza = id => piezas().find(p => p.id === id);
const capDePieza = id => doc.chapters.find(c => c.pieces.some(p => p.id === id));

/* ---- fondo de página: una imagen detrás de todo, con 3 mm de sangrado ----
   Si tiene `par`, es media imagen: la otra mitad la lleva la página con el mismo `par`. */
function ajustarFondo(p) {
  const f = p.fondo; if (!f) return;
  Object.assign(f, { x: f.lado === 'der' ? -doc.W - 3 : -3, y: -3, w: (f.lado ? 2 : 1) * doc.W + 6, h: doc.H + 6, rot: 0, cut: null });
}
function crearFondo(asset, o = {}) {
  const dib = asset.startsWith('dib:');
  return { ...imagen(asset, 0, 0, 1, 1, { mode: dib ? ESTILOS[doc.estilo]?.modo || 'trama' : 'original', blend: 'normal', ink: doc.inks[0].id, cell: 1.5 }), lado: null, par: null, ...o };
}
const parejaDe = p => p.fondo && p.fondo.par ? doc.pages.find(q => q !== p && q.fondo && q.fondo.par === p.fondo.par) : null;
function ponerFondo(p, asset) { const q = parejaDe(p); if (q) return unirTapa(asset); p.fondo = crearFondo(asset); ajustarFondo(p); }
/* Abierto el fanzine, la contratapa queda a la izquierda y la tapa a la derecha */
function unirTapa(asset, o = {}) {
  const t = doc.pages[0], c = doc.pages[doc.pages.length - 1], par = uid(), f = crearFondo(asset, { ...o, par });
  t.fondo = { ...f, lado: 'der' }; c.fondo = { ...copia(f), id: uid(), lado: 'izq' }; ajustarFondo(t); ajustarFondo(c);
}
function sincronizarPar(p) { const q = parejaDe(p); if (q) { const { id, lado } = q.fondo; q.fondo = { ...copia(p.fondo), id, lado }; ajustarFondo(q); } return q; }

/* ---- estilo y paleta ---- */
function aplicarPaleta([, cols, papel]) {
  cols.forEach((hex, i) => { const c = TINTAS.find(t => t[1] === hex), n = c ? c[0] : ['Tinta clara', 'Tinta oscura', 'Tinta de acento'][i]; if (doc.inks[i]) Object.assign(doc.inks[i], { name: n, hex }); else doc.inks.push({ id: 't' + uid(), name: n, hex }); });
  doc.paper = papel;
}
function vestir(p) {
  const s = ESTILOS[doc.estilo]; if (!s) return p;
  for (const e of [...p.els, p.fondo].filter(Boolean)) {
    if (e.type === 'image' && e.mode !== 'original') e.mode = s.modo;
    if (e.type !== 'text' || e.ransom) continue;
    const b = e.tam || e.size; if (e.font === 'Reenie Beanie' && b < 26) continue;
    e.tam = e.size = b; e.font = b * 148 / doc.W >= 45 ? s.tit : b * 148 / doc.W >= 16 ? s.sub : s.cuerpo;
    if (e.font === 'Reenie Beanie') e.size = Math.round(b * 1.35);   // la manuscrita es menuda
    if (!e.flow) for (let i = 0; i < 24 && e.t && !cabeEntero(e); i++) e.size = Math.round(e.size * 9.4) / 10;
  }
  return p;
}
