'use strict';
/* Imposición: qué página va en qué lugar de cada hoja. Índices desde 0; null = página en blanco. */
function conBlancas(n, multiplo) {
  const a = Array.from({ length: n }, (_, i) => i), falta = (multiplo - n % multiplo) % multiplo;
  a.splice(Math.max(0, n - 1), 0, ...Array(falta).fill(null));   // las blancas van antes de la contratapa
  return a;
}
function cuadernillo(n) {
  const o = conBlancas(n, 4), t = o.length, caras = [];
  for (let i = 0; i < t / 4; i++) caras.push({ hoja: i + 1, cara: 'frente', p: [o[t - 2 * i - 1], o[2 * i]] }, { hoja: i + 1, cara: 'dorso', p: [o[2 * i + 1], o[t - 2 * i - 2]] });
  return caras;
}
/* Mini de una hoja: arriba 7 6 5 4 cabeza abajo, abajo 8 1 2 3; tajo al centro */
function miniOcho(n) {
  const o = conBlancas(n, 8), hojas = [];
  for (let b = 0; b < o.length; b += 8) hojas.push({ arriba: [6, 5, 4, 3].map(i => o[b + i]), abajo: [7, 0, 1, 2].map(i => o[b + i]) });
  return hojas;
}
const imp = { modo: 'cuadernillo', caras: 'ambas', largo: false, tintas: 'todas', marcas: false };
const tieneColorPleno = () => doc.pages.some(p => [...p.els, p.fondo].some(e => e && e.type === 'image' && e.asset && e.mode === 'original'));
const separaciones = () => [...doc.inks.map(t => [t.id, t.name]), ...(tieneColorPleno() ? [['color', 'Color pleno']] : [])];

/* Lista de hojas: {w,h,items:[{i,x,y,rot}],plate,rotulo,tajo,marcas} */
function armarHojas() {
  const { W, H } = doc, n = doc.pages.length, F = FORMATOS[doc.size], [hw, hh] = F.hoja; let hojas = [];
  if (imp.modo === 'cuadernillo') {
    const mx = (hw - 2 * W) / 2, my = (hh - H) / 2;
    hojas = cuadernillo(n).filter(c => imp.caras === 'ambas' || c.cara === imp.caras).map(c => {
      const giro = c.cara === 'dorso' && imp.largo ? 180 : 0, p = giro ? [c.p[1], c.p[0]] : c.p;
      return { w: hw, h: hh, items: p.map((i, k) => ({ i, x: mx + k * W, y: my, rot: giro })), rotulo: `Hoja ${c.hoja}, ${c.cara}` };
    });
  } else if (imp.modo === 'mini') {
    hojas = miniOcho(n).map((m, k) => ({ w: 297, h: 210, tajo: true, rotulo: `Hoja ${k + 1}`, items: [...m.arriba.map((i, c) => ({ i, x: c * W, y: 0, rot: 180 })), ...m.abajo.map((i, c) => ({ i, x: c * W, y: H, rot: 0 }))] }));
  } else if (imp.modo === 'tapa') {
    const m = imp.marcas ? 10 : 0;
    hojas = [{ w: 2 * W + 2 * m, h: H + 2 * m, ancho: 2 * W, items: [{ i: n - 1, x: m, y: m, rot: 0, lomo: 'der' }, { i: 0, x: m + W, y: m, rot: 0, lomo: 'izq' }], bleed: m ? 3 : 0, marcas: m, rotulo: 'Contratapa y tapa' }];
  } else {
    const m = imp.marcas ? 10 : 0;
    hojas = doc.pages.map((_, i) => ({ w: W + 2 * m, h: H + 2 * m, items: [{ i, x: m, y: m, rot: 0 }], bleed: m ? 3 : 0, marcas: m, rotulo: `Página ${i + 1}` }));
  }
  if (imp.tintas === 'todas') return hojas;
  const seps = separaciones().filter(s => imp.tintas === 'separadas' || s[0] === imp.tintas);
  return hojas.flatMap(x => seps.map(([id, nom]) => ({ ...x, plate: id, rotulo: `${x.rotulo}, tinta ${nom}` })));
}
function nodoHoja(x, ppmm) {
  const n = h('div.hojaimp', { style: { width: x.w + 'mm', height: x.h + 'mm' } });
  for (const it of x.items) {
    const b = x.bleed || 0, p = nodoPagina(it.i == null ? null : doc.pages[it.i], { plate: x.plate, bleed: b, ppmm });
    Object.assign(p.style, { position: 'absolute', left: it.x - b + 'mm', top: it.y - b + 'mm', transform: it.rot ? `rotate(${it.rot}deg)` : '', clipPath: b && it.lomo ? `inset(0 ${it.lomo === 'der' ? b : 0}mm 0 ${it.lomo === 'izq' ? b : 0}mm)` : '' });
    n.append(p);
  }
  if (x.marcas) {
    const m = x.marcas, W = x.ancho || doc.W, H = doc.H, L = (l, t, w, hh) => n.append(h('i.corte', { style: { left: l + 'mm', top: t + 'mm', width: w + 'mm', height: hh + 'mm' } }));
    if (x.ancho) { L(m + W / 2, 0, .1, 5); L(m + W / 2, m + H + 5, .1, 5); }
    for (const X of [m, m + W]) { L(X, 0, .1, 5); L(X, m + H + 5, .1, 5); }
    for (const Y of [m, m + H]) { L(0, Y, 5, .1); L(m + W + 5, Y, 5, .1); }
    n.append(h('span.rot', { style: { left: m + 4 + 'mm', top: '1mm' } }, `${doc.name}, ${x.rotulo}`));
  }
  return n;
}
async function imprimir() {
  const c = $('#impresion'), hojas = armarHojas(); if (!hojas.length) return;
  aviso('Preparando las hojas en alta resolución…', 0);
  c.replaceChildren(...hojas.map(x => nodoHoja(x, 12)));
  $('#regla-pagina').textContent = `@page{size:${hojas[0].w}mm ${hojas[0].h}mm;margin:0}`;
  await esperarImagenes(c);
  aviso('');
  window.print();
}
/* Control previo */
function revisar() {
  const a = [], n = doc.pages.length, m = doc.size === 'mini' ? 8 : 4;
  if (n % m) a.push({ t: `Hay ${n} páginas. Para plegar tienen que ser múltiplo de ${m}: se agregan ${m - n % m} en blanco antes de la contratapa.` });
  doc.pages.forEach((p, i) => {
    const vI = p.els.filter(e => e.type === 'image' && !recurso(e.asset)).length, vT = p.els.filter(e => e.type === 'text' && !e.t && e.ph).length;
    if (vI) a.push({ i, t: `${vI > 1 ? vI + ' marcos' : 'Un marco'} sin imagen` });
    if (vT) a.push({ i, t: `${vT > 1 ? vT + ' cajas' : 'Una caja'} de texto sin completar` });
    for (const e of [...p.els, p.fondo].filter(Boolean)) {
      if (e.type === 'text' && !e.flow && desborda(e)) a.push({ i, grave: 1, t: `El texto "${e.t.slice(0, 24)}…" no entra en su caja` });
      const r = e.type === 'image' && recurso(e.asset);
      if (r && !r.vector) { const dpi = Math.round(Math.min(encuadre(e, r).w * r.w / e.w, encuadre(e, r).h * r.h / e.h) * 25.4); if (dpi < 150) a.push({ i, grave: 1, t: `"${r.name}" va a salir pixelada (${dpi} puntos por pulgada; lo ideal es 300)` }); }
    }
  });
  const pt = doc.pages.map((p, i) => p.fondo && p.fondo.par ? i : -1).filter(i => i >= 0);
  if (pt.some(i => (i !== 0 && i !== n - 1) || !parejaDe(doc.pages[i]))) a.push({ i: pt.find(i => i) ?? 0, grave: 1, t: 'La imagen que une tapa y contratapa quedó en otra página: ponelas de nuevo al principio y al final' });
  for (const pz of piezas()) { const cs = cajasDe(pz.id); if (cs.length && encadenar(pz.id)) a.push({ i: doc.pages.indexOf(cs[cs.length - 1].p), grave: 1, t: `"${pz.title}" no entra completo: faltan páginas` }); }
  return a.sort((x, y) => (y.grave || 0) - (x.grave || 0) || (x.i ?? -1) - (y.i ?? -1));
}
