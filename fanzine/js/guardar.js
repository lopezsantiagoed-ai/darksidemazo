'use strict';
/* Guardado: IndexedDB en este navegador + archivo .fanzine para compartir y respaldar. */
let _db = null, _mem = { docs: new Map(), recursos: new Map() }, guardadosR = new Set();
function abrirDB() {
  return new Promise(ok => {
    try {
      const q = indexedDB.open('taller-fanzine', 1);
      q.onupgradeneeded = () => { q.result.createObjectStore('docs', { keyPath: 'id' }); q.result.createObjectStore('recursos', { keyPath: 'id' }); };
      q.onsuccess = () => { _db = q.result; ok(true); }; q.onerror = () => ok(false); q.onblocked = () => ok(false);
    } catch { ok(false); }
  });
}
function db(st, fn, modo = 'readonly') {
  if (!_db) { const m = _mem[st]; return Promise.resolve(fn({ get: k => m.get(k), getAll: () => [...m.values()], put: v => { m.set(v.id, v); }, delete: k => { m.delete(k); } })); }
  return new Promise((ok, mal) => { const t = _db.transaction(st, modo), r = fn(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => mal(t.error); });
}
const idsRecursos = d => new Set(d.pages.flatMap(p => [...p.els, p.fondo]).map(e => e && e.asset).filter(a => a && !a.startsWith('dib:')));
async function guardarDoc() {
  const d = copia(doc), ids = [...idsRecursos(d)];
  for (const id of ids) if (recursos[id] && !guardadosR.has(id)) { await db('recursos', s => s.put(recursos[id]), 'readwrite'); guardadosR.add(id); }
  await db('docs', s => s.put({ id: d.id, name: d.name, updated: Date.now(), doc: d }), 'readwrite');
  try { localStorage.setItem('ultimo-fanzine', d.id); } catch {}
}
async function leerDoc(id) {
  const r = await db('docs', s => s.get(id)); if (!r) return null;
  const rec = {}; for (const a of idsRecursos(r.doc)) { const x = await db('recursos', s => s.get(a)); if (x) { rec[a] = x; guardadosR.add(a); } }
  return sanear({ formato: 'taller-fanzine', doc: r.doc, recursos: rec });   // de paso completa lo que falte en fanzines viejos
}
async function borrarDoc(id) {
  await db('docs', s => s.delete(id), 'readwrite');
  const usados = new Set((await db('docs', s => s.getAll())).flatMap(d => [...idsRecursos(d.doc)]));
  for (const r of await db('recursos', s => s.getAll())) if (!usados.has(r.id) && !recursos[r.id]) await db('recursos', s => s.delete(r.id), 'readwrite');
}
function empaquetar() {
  const rec = {}; for (const id of idsRecursos(doc)) if (recursos[id]) rec[id] = recursos[id];
  return JSON.stringify({ formato: 'taller-fanzine', v: 1, doc, recursos: rec });
}
function bajar(nombre, contenido, tipo) {
  const u = URL.createObjectURL(new Blob([contenido], { type: tipo })), a = h('a', { href: u, download: nombre });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
}
const nombreArchivo = () => (doc.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'fanzine') + '.fanzine';

/* Un archivo puede venir de cualquiera: se rearma con campos y tipos conocidos */
function sanear(j) {
  if (!j || j.formato !== 'taller-fanzine' || !j.doc || !Array.isArray(j.doc.pages)) throw new Error('Este archivo no es un fanzine del taller.');
  const d = j.doc, N = (v, def, a = -5000, b = 5000) => Number.isFinite(+v) && v !== null ? clamp(+v, a, b) : def, X = (v, def = '') => typeof v === 'string' ? v : def;
  const ID = v => typeof v === 'string' && /^[\w:-]{1,40}$/.test(v) ? v : null, de = (v, l, def) => l.includes(v) ? v : def;
  const base = docNuevo(X(d.name, 'Sin título').slice(0, 120), de(d.size, Object.keys(FORMATOS), 'a5'));
  const mold = { text: texto('', 0, 0, 1, 1), image: imagen(null, 0, 0, 1, 1), shape: forma('rect', 0, 0, 1, 1) };
  const rangos = { op: [0, 1], size: [1, 400], tam: [0, 400], cols: [1, 4], cell: [.3, 30], zoom: [1, 12], fx: [0, 1], fy: [0, 1], bri: [-100, 100], con: [-100, 100], w: [.2, 3000], h: [.2, 3000] };
  const elem = e => {
    if (!e || !mold[e.type]) return null;
    const m = copia(mold[e.type]), o = {};
    for (const [k, v] of Object.entries(m)) o[k] = typeof v === 'number' ? N(e[k], v, ...(rangos[k] || [])) : typeof v === 'boolean' ? !!e[k] : typeof v === 'string' ? X(e[k], v) : null;
    o.type = e.type; o.id = ID(e.id) || uid(); o.ink = ID(e.ink) || 't1';
    if (e.type === 'text') { o.bg = ID(e.bg); o.flow = ID(e.flow); o.cols = Math.round(o.cols); }
    if (e.type === 'image') { o.asset = ID(e.asset); o.cut = e.cut && Array.isArray(e.cut.pts) && e.cut.pts.length > 2 ? { pts: e.cut.pts.slice(0, 4000).map(p => [N(p && p[0], 0, 0, 1), N(p && p[1], 0, 0, 1)]), edge: de(e.cut.edge, ['rasgado', 'tijera', 'limpio'], 'rasgado') } : null; }
    return o;
  };
  const f = FORMATOS[base.size];
  const fondo = q => { const e = q && elem({ ...q, type: 'image' }); return e && e.asset ? { ...e, cut: null, lado: de(q.lado, ['izq', 'der'], null), par: ID(q.par) } : null; };
  const out = {
    ...base, id: ID(d.id) || base.id, W: f.W, H: f.H, paper: HEX.test(d.paper) ? d.paper : '#ffffff', misreg: N(d.misreg, 0, 0, 3), estilo: ESTILOS[d.estilo] ? d.estilo : null,
    inks: (Array.isArray(d.inks) ? d.inks : []).filter(i => i && HEX.test(i.hex) && ID(i.id)).slice(0, 8).map(i => ({ id: i.id, name: X(i.name, 'Tinta'), hex: i.hex })),
    chapters: (Array.isArray(d.chapters) ? d.chapters : []).filter(Boolean).map(c => ({ id: ID(c.id) || uid(), name: X(c.name, 'Capítulo'), ink: ID(c.ink) || 't1', pieces: (Array.isArray(c.pieces) ? c.pieces : []).filter(Boolean).map(p => ({ id: ID(p.id) || uid(), type: de(p.type, Object.keys(TIPOS), 'ensayo'), title: X(p.title), status: de(p.status, Object.keys(ESTADOS), 'idea'), who: X(p.who), notes: X(p.notes), body: X(p.body) })) })),
    pages: d.pages.filter(Boolean).map(p => ({ id: ID(p.id) || uid(), bg: ID(p.bg), fondo: fondo(p.fondo), piece: ID(p.piece), ch: ID(p.ch), els: (Array.isArray(p.els) ? p.els : []).map(elem).filter(Boolean) })),
  };
  if (!out.inks.length) out.inks = base.inks;
  if (!out.pages.length) out.pages = [pagina()];
  const k = d.deck;
  if (k && Array.isArray(k.ejes) && Array.isArray(k.formas) && Array.isArray(k.gestos)) {
    const ejes = k.ejes.filter(e => e && Array.isArray(e.q)).map(e => ({ n: X(e.n, 'Eje'), q: e.q.map(q => X(q)).filter(Boolean) })).filter(e => e.q.length);
    const formas = k.formas.filter(Boolean).map(q => ({ n: X(q.n), type: de(q.type, Object.keys(TIPOS), 'ensayo'), regla: X(q.regla) })), gestos = k.gestos.map(q => X(q)).filter(Boolean);
    if (ejes.length && formas.length && gestos.length) out.deck = { ejes, formas, gestos };
  }
  const rec = {};
  for (const [id, r] of Object.entries(j.recursos || {})) if (ID(id) && r && /^data:image\/(png|jpeg|webp|gif);base64,/.test(r.src)) rec[id] = { id, name: X(r.name, 'imagen'), w: N(r.w, 100, 1, 20000), h: N(r.h, 100, 1, 20000), src: r.src };
  return { doc: out, recursos: rec };
}
async function leerArchivoFanzine(f) {
  let j; try { j = JSON.parse(await f.text()); } catch { throw new Error('No pude leer el archivo. ¿Es un .fanzine?'); }
  return sanear(j);
}
/* Compara con lo que trae otra persona: páginas y textos nuevos o distintos */
function diferencias(otro) {
  const limpio = p => JSON.stringify({ ...p, els: p.els.map(e => e.flow ? { ...e, t: '' } : e) });
  const mias = new Map(doc.pages.map(p => [p.id, limpio(p)])), misP = new Map(piezas().map(p => [p.id, JSON.stringify(p)]));
  return {
    pages: otro.doc.pages.map((p, i) => ({ p, n: i + 1, est: !mias.has(p.id) ? 'nueva' : mias.get(p.id) !== limpio(p) ? 'cambió' : '' })).filter(x => x.est),
    pieces: otro.doc.chapters.flatMap(c => c.pieces.map(p => ({ p, c, est: !misP.has(p.id) ? 'nueva' : misP.get(p.id) !== JSON.stringify(p) ? 'cambió' : '' }))).filter(x => x.est),
  };
}
function sumarDe(otro, pages, pieces) {
  for (const { p, c } of pieces) {
    const ch = capDePieza(p.id);
    if (ch) ch.pieces[ch.pieces.findIndex(x => x.id === p.id)] = p;
    else {
      let d = doc.chapters.find(x => x.id === c.id) || doc.chapters.find(x => x.name === c.name);
      if (!d) { d = { ...c, pieces: [] }; doc.chapters.push(d); }
      d.pieces.push(p);
    }
  }
  const sx = doc.W / otro.doc.W, sy = doc.H / otro.doc.H;
  for (const { p, n } of pages) {
    ajustarFondo(p);
    if (sx !== 1 || sy !== 1) escalarPagina(p, sx, sy);
    const i = doc.pages.findIndex(x => x.id === p.id);
    if (i >= 0) { doc.pages[i] = p; continue; }
    // página nueva: después de la que la precedía en el archivo de la otra persona
    const prev = otro.doc.pages[n - 2], j = prev ? doc.pages.findIndex(x => x.id === prev.id) : -1;
    doc.pages.splice(j >= 0 ? j + 1 : Math.max(0, doc.pages.length - 1), 0, p);
  }
  for (const id of idsRecursos(doc)) if (!recursos[id] && otro.recursos[id]) recursos[id] = otro.recursos[id];
}
function escalarPagina(p, sx, sy) {
  const s = Math.min(sx, sy);
  for (const e of p.els) { e.x *= sx; e.w *= sx; e.y *= sy; e.h *= sy; if (e.size) e.size = Math.round(e.size * s * 10) / 10; }
}
/* Fotos importadas: se achican a 3000 px de lado (alcanza para A5 a 300 dpi a sangre) */
async function importarImagen(f) {
  const u = URL.createObjectURL(f);
  try {
    const i = new Image(); await new Promise((ok, mal) => { i.onload = ok; i.onerror = () => mal(new Error(`No pude abrir "${f.name}". Probá con JPG o PNG.`)); i.src = u; });
    const w0 = i.naturalWidth || 1000, h0 = i.naturalHeight || 1000, s = Math.min(1, 3000 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * s)), hh = Math.max(1, Math.round(h0 * s));
    const c = document.createElement('canvas'); c.width = w; c.height = hh; c.getContext('2d').drawImage(i, 0, 0, w, hh);
    const alfa = /png|webp|gif|svg/.test(f.type), r = { id: 'r' + uid(), name: f.name || 'imagen', w, h: hh, src: alfa ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .9) };
    recursos[r.id] = r; return r;
  } finally { URL.revokeObjectURL(u); }
}
