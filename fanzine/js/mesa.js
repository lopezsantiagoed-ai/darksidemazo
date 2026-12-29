'use strict';
/* La mesa: pliego, selección, arrastre, tijera e inspector. */
let pliego = 0, zoom = 1, ajustar = true, sel = [], activa = 0, vista = 'mesa', editando = null, portapapeles = [];
const hist = { a: [], r: [] };
let foto0 = '', tGuardar = 0;

/* ---- historial y guardado ---- */
function commit() {
  for (const pz of piezas()) if (cajasDe(pz.id).length) encadenar(pz.id);
  const s = JSON.stringify(doc); if (s === foto0) return;
  hist.a.push(foto0); if (hist.a.length > 120) hist.a.shift(); hist.r = []; foto0 = s;
  programarGuardado(); botonesHist();
}
function programarGuardado() {
  $('#estado').textContent = 'Guardando…'; clearTimeout(tGuardar); tGuardar = setTimeout(guardarYa, 700);
}
async function guardarYa() {
  clearTimeout(tGuardar); tGuardar = 0;
  try { await guardarDoc(); $('#estado').textContent = _db ? 'Guardado en este navegador' : 'Sin guardado automático: bajá el archivo'; }
  catch (e) { $('#estado').textContent = 'No se pudo guardar: bajá el archivo'; }
}
function viajar(de, a) {
  if (!hist[de].length) return;
  hist[a].push(foto0); foto0 = hist[de].pop(); doc = JSON.parse(foto0);
  activa = clamp(activa, 0, doc.pages.length - 1); pliego = Math.ceil(activa / 2);
  sel = sel.filter(id => buscarEl(id)); programarGuardado(); todo(); botonesHist();
}
const deshacer = () => viajar('a', 'r'), rehacer = () => viajar('r', 'a');
function botonesHist() { $('#deshacer').disabled = !hist.a.length; $('#rehacer').disabled = !hist.r.length; }

/* ---- consultas ---- */
const paginasPliego = k => [2 * k - 1, 2 * k].map(i => i >= 0 && i < doc.pages.length ? i : null);
function buscarEl(id) { for (let i = 0; i < doc.pages.length; i++) { const e = doc.pages[i].els.find(x => x.id === id); if (e) return { e, i, p: doc.pages[i] }; } return null; }
const elegidos = () => sel.map(buscarEl).filter(Boolean);

/* ---- dibujar el pliego ---- */
function dibujarPliego() {
  const m = $('#mesa'), r = m.getBoundingClientRect(), par = paginasPliego(pliego);
  const angosto = r.width < 560, muestra = angosto ? [activa] : par;
  const cols = muestra.length;
  if (ajustar && r.width) zoom = clamp(Math.min((r.width - (angosto ? 24 : 72)) / (cols * doc.W * MM), (r.height - 64) / (doc.H * MM)), .15, 4);
  const sp = h('div.pliego', { style: { width: cols * doc.W * MM * zoom + 'px', height: doc.H * MM * zoom + 'px' } });
  muestra.forEach((i, c) => {
    if (i == null) return;
    const hoja = h('div.hoja', { data: { i }, style: { left: c * doc.W * MM * zoom + 'px', transform: `scale(${zoom})`, width: doc.W + 'mm', height: doc.H + 'mm' } }, nodoPagina(doc.pages[i], { edit: true }), h('div.capa'));
    if (i === activa) hoja.classList.add('activa');
    sp.append(hoja);
    sp.append(h('span.npag', { style: { left: (c + .5) * doc.W * MM * zoom + 'px' } }, i === 0 ? 'Tapa' : i === doc.pages.length - 1 && i > 0 ? 'Contratapa' : String(i + 1)));
  });
  if (cols === 2 && par[0] != null && par[1] != null) sp.append(h('i.lomo', { style: { left: doc.W * MM * zoom + 'px' } }));
  $('#lienzo').replaceChildren(sp);
  $('#zoomv').textContent = Math.round(zoom * 100) + '%';
  dibujarSel();
}
function refrescarPag(i) {
  const n = $(`.hoja[data-i="${i}"] .page`); if (n) n.replaceWith(nodoPagina(doc.pages[i], { edit: true }));
  dibujarSel(); mini(i);
}
let tMini = {};
function mini(i) { clearTimeout(tMini[i]); tMini[i] = setTimeout(() => { const n = $(`#tira [data-i="${i}"] .mini`); if (n && doc.pages[i]) n.replaceChildren(nodoPagina(doc.pages[i], { edit: true, ppmm: 4 })); }, 250); }
function dibujarTira() {
  const t = $('#tira'), s = t.scrollTop, k = 84 / (doc.W * MM);
  t.style.setProperty('--k', k); t.style.setProperty('--mh', doc.H * MM * k + 'px');
  let cap = null;
  t.replaceChildren(...doc.pages.flatMap((p, i) => {
    const o = [], c = doc.chapters.find(x => x.id === p.ch);
    if (c && c.id !== cap) { cap = c.id; o.push(h('div.capt', { style: { borderColor: colorTinta(c.ink) } }, c.name)); }
    o.push(h('button.tp', { data: { i }, draggable: true, title: 'Arrastrá para reordenar', 'aria-label': 'Página ' + (i + 1), 'aria-current': i === activa ? 'page' : null, onclick: () => irA(i) }, h('div.mini', {}, nodoPagina(p, { edit: true, ppmm: 4 })), h('span', {}, String(i + 1))));
    return o;
  }));
  t.scrollTop = s;
}
function irA(i, sx = []) {
  activa = clamp(i, 0, doc.pages.length - 1); pliego = Math.ceil(activa / 2); sel = sx; cerrarTexto();
  if (vista !== 'mesa') return ver('mesa');
  $$('#tira .tp').forEach(n => +n.dataset.i === activa ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  const tn = $(`#tira [data-i="${activa}"]`); if (tn) tn.scrollIntoView({ block: 'nearest' });
  dibujarPliego(); inspector();
}
function dibujarSel(guias) {
  $$('.capa').forEach(c => c.replaceChildren());
  $$('.hoja').forEach(x => x.classList.toggle('activa', +x.dataset.i === activa));
  for (const { e, i } of elegidos()) {
    const c = $(`.hoja[data-i="${i}"] .capa`); if (!c) continue;
    const b = h('div.sel', { style: { left: e.x + 'mm', top: e.y + 'mm', width: e.w + 'mm', height: e.h + 'mm', transform: `rotate(${e.rot}deg)`, '--iz': 1 / zoom } });
    b.style.setProperty('--iz', 1 / zoom);
    if (sel.length === 1 && editando !== e.id) for (const d of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'rot']) b.append(h('i.' + d, { data: { m: d } }));
    if (desborda(e)) b.classList.add('desborda');
    c.append(b);
  }
  for (const g of guias || []) { const c = $(`.hoja[data-i="${g.i}"] .capa`); if (c) c.append(h('i.guia', { style: g.v != null ? { left: g.v + 'mm', top: 0, width: 1 / zoom + 'px', height: '100%' } : { top: g.u + 'mm', left: 0, height: 1 / zoom + 'px', width: '100%' } })); }
}

/* ---- puntero ---- */
function aMM(ev, hoja) { const r = hoja.getBoundingClientRect(); return [(ev.clientX - r.left) / (MM * zoom), (ev.clientY - r.top) / (MM * zoom)]; }
function iman(e, i, x, y) {
  if (e.rot) return { x, y, g: [] };
  const tol = 6 / (MM * zoom), VX = [0, doc.W / 2, doc.W], VY = [0, doc.H / 2, doc.H], m = 10;
  VX.push(m, doc.W - m); VY.push(m, doc.H - m);
  for (const o of doc.pages[i].els) if (!sel.includes(o.id) && !o.rot) { VX.push(o.x, o.x + o.w / 2, o.x + o.w); VY.push(o.y, o.y + o.h / 2, o.y + o.h); }
  const mejor = (v, t, L) => { let b = null; for (const q of [0, t / 2, t]) for (const l of L) { const d = l - (v + q); if (Math.abs(d) < tol && (!b || Math.abs(d) < Math.abs(b.d))) b = { d, l }; } return b; };
  const bx = mejor(x, e.w, VX), by = mejor(y, e.h, VY), g = [];
  if (bx) { x += bx.d; g.push({ i, v: bx.l }); } if (by) { y += by.d; g.push({ i, u: by.l }); }
  return { x, y, g };
}
function alPresionar(ev) {
  if (ev.button > 0) return;
  const hoja = ev.target.closest('.hoja');
  if (editando && !ev.target.closest('[contenteditable]')) cerrarTexto();
  if (editando) return;
  if (!hoja) { sel = []; dibujarSel(); inspector(); return; }
  const i = +hoja.dataset.i, man = ev.target.dataset.m;
  if (man) return tirador(ev, hoja, man);
  if (activa !== i) { activa = i; $$('#tira .tp').forEach(n => +n.dataset.i === i ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current')); }
  const nodo = ev.target.closest('.el') || (ev.target.closest('.sel') && null), id = nodo && nodo.dataset.el;
  if (!id) { sel = []; dibujarSel(); inspector(); return; }
  if (ev.shiftKey) { sel = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]; dibujarSel(); inspector(); return; }
  if (!sel.includes(id)) { sel = [id]; dibujarSel(); inspector(); }
  const ini = elegidos().map(q => ({ ...q, x: q.e.x, y: q.e.y })), p0 = [ev.clientX, ev.clientY]; let movio = false;
  seguir(ev, e2 => {
    const dx = (e2.clientX - p0[0]) / (MM * zoom), dy = (e2.clientY - p0[1]) / (MM * zoom);
    if (!movio && Math.hypot(e2.clientX - p0[0], e2.clientY - p0[1]) < 4) return; movio = true;
    const pr = ini.find(q => q.e.id === id) || ini[0], im = e2.altKey ? { x: pr.x + dx, y: pr.y + dy, g: [] } : iman(pr.e, pr.i, pr.x + dx, pr.y + dy);
    for (const q of ini) { q.e.x = q.x + im.x - pr.x; q.e.y = q.y + im.y - pr.y; posicionar(q.e); }
    dibujarSel(im.g);
  }, () => {
    if (!movio) return;
    // si el centro cruzó el lomo, el elemento se muda a la otra página
    const tocadas = new Set(ini.map(q => q.i));
    if ($$('.hoja').length > 1) for (const q of ini) {
      const c = q.e.x + q.e.w / 2, dest = c > doc.W && q.i % 2 === 1 ? q.i + 1 : c < 0 && q.i % 2 === 0 ? q.i - 1 : q.i;
      if (dest !== q.i && doc.pages[dest]) { q.p.els.splice(q.p.els.indexOf(q.e), 1); q.e.x += dest > q.i ? -doc.W : doc.W; doc.pages[dest].els.push(q.e); tocadas.add(dest); activa = dest; }
    }
    commit(); tocadas.forEach(refrescarPag); inspector();
  });
}
function seguir(ev, mover, fin) {
  ev.preventDefault();
  const f = e => { removeEventListener('pointermove', mover); removeEventListener('pointerup', f); removeEventListener('pointercancel', f); fin(e); };
  addEventListener('pointermove', mover); addEventListener('pointerup', f); addEventListener('pointercancel', f);
}
function posicionar(e) {
  const n = $(`.hoja [data-el="${e.id}"]`); if (!n) return;
  Object.assign(n.style, { left: e.x + 'mm', top: e.y + 'mm', width: e.w + 'mm', height: e.h + 'mm', transform: e.rot ? `rotate(${e.rot}deg)` : '' });
}
function tirador(ev, hoja, m) {
  const { e, i } = elegidos()[0], a = { x: e.x, y: e.y, w: e.w, h: e.h, rot: e.rot }, cx = a.x + a.w / 2, cy = a.y + a.h / 2, p0 = aMM(ev, hoja);
  seguir(ev, e2 => {
    const [x, y] = aMM(e2, hoja);
    if (m === 'rot') { let r = Math.atan2(y - cy, x - cx) * 180 / Math.PI + 90; const paso = e2.shiftKey ? 15 : 1; r = Math.round(r / paso) * paso; if (Math.abs(r) < 2) r = 0; e.rot = ((r + 180) % 360 + 360) % 360 - 180; posicionar(e); return dibujarSel(); }
    const t = a.rot * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), gx = x - p0[0], gy = y - p0[1], dx = gx * c + gy * s, dy = -gx * s + gy * c;
    const sx = m.includes('e') ? 1 : m.includes('w') ? -1 : 0, sy = m.includes('s') ? 1 : m.includes('n') ? -1 : 0;
    let w = Math.max(2, a.w + sx * dx), hh = Math.max(.3, a.h + sy * dy);
    const fijo = sx && sy && (e.type === 'image' ? !e2.shiftKey : e2.shiftKey);
    if (fijo) { const q = Math.max(w / a.w, hh / a.h); w = a.w * q; hh = a.h * q; }
    const ox = sx * (w - a.w) / 2, oy = sy * (hh - a.h) / 2;
    e.w = w; e.h = hh; e.x = cx + ox * c - oy * s - w / 2; e.y = cy + ox * s + oy * c - hh / 2;
    posicionar(e); dibujarSel();
  }, () => { commit(); refrescarPag(i); inspector(); });
}

/* ---- edición de texto ---- */
function editarTexto(id) {
  const q = buscarEl(id); if (!q || q.e.type !== 'text') return;
  if (q.e.flow && buscarPieza(q.e.flow)) return abrirPieza(q.e.flow);
  editando = id; sel = [id]; dibujarSel();
  const n = $(`.hoja [data-el="${id}"]`), i = n.firstChild; n.classList.remove('vacio');
  i.textContent = q.e.t; i.contentEditable = 'plaintext-only'; if (i.contentEditable !== 'plaintext-only') i.contentEditable = 'true';
  n.classList.add('escribiendo'); i.focus();
  const s = getSelection(); s.selectAllChildren(i); if (q.e.t) s.collapseToEnd();
  i.addEventListener('paste', ev => { ev.preventDefault(); ev.stopPropagation(); document.execCommand('insertText', false, ev.clipboardData.getData('text/plain')); });
}
function cerrarTexto() {
  if (!editando) return; const id = editando; editando = null;
  const q = buscarEl(id), n = $(`.hoja [data-el="${id}"] [contenteditable]`);
  if (q && n) { q.e.t = n.innerText.replace(/\u00a0/g, ' ').replace(/\n$/, ''); commit(); refrescarPag(q.i); }
}

/* ---- acciones ---- */
function agregar(e, i = activa) { doc.pages[i].els.push(e); sel = [e.id]; commit(); refrescarPag(i); inspector(); }
function borrarSel() { const t = new Set(); for (const q of elegidos()) { q.p.els.splice(q.p.els.indexOf(q.e), 1); t.add(q.i); } sel = []; commit(); t.forEach(refrescarPag); inspector(); }
function pegar(els, d = 5) { const n = els.map(e => ({ ...copia(e), id: uid(), x: e.x + d, y: e.y + d })); doc.pages[activa].els.push(...n); sel = n.map(e => e.id); commit(); refrescarPag(activa); inspector(); }
function orden(d) {
  for (const { e, p, i } of elegidos()) { const k = p.els.indexOf(e); p.els.splice(k, 1); p.els.splice(d === 9 ? p.els.length : d === -9 ? 0 : clamp(k + d, 0, p.els.length), 0, e); refrescarPag(i); }
  commit();
}
function dobleAPagina() {
  const { e, i } = elegidos()[0], j = i === 0 ? null : i % 2 ? i + 1 : i - 1;
  if (j == null || !doc.pages[j]) return aviso('Esta página no tiene una al lado: la tapa y la contratapa van solas.');
  doc.pages[j].els.unshift({ ...copia(e), id: uid(), x: e.x + (j > i ? -doc.W : doc.W) }); commit(); refrescarPag(j);
}
function nuevaPagina(tpl, tras = activa) {
  const p = desdePlantilla(tpl, null, doc.pages[tras] && doc.pages[tras].ch);
  const d = tras === doc.pages.length - 1 && tras > 0 ? tras : tras + 1; doc.pages.splice(d, 0, p); commit(); dibujarTira(); irA(d);
}
function medidaInicial(r, max = .7) { const s = Math.min(doc.W * max / r.w, doc.H * max / r.h); return [r.w * s, r.h * s]; }
async function sumarImagenes(files, pos, i = activa) {
  const l = [...files].filter(f => f.type.startsWith('image/')); if (!l.length) return;
  for (const f of l) try {
    const r = await importarImagen(f), hueco = pos ? doc.pages[i].els.slice().reverse().find(e => e.type === 'image' && !recurso(e.asset) && pos[0] > e.x && pos[0] < e.x + e.w && pos[1] > e.y && pos[1] < e.y + e.h) : elegidos().map(q => q.e).find(e => e.type === 'image' && !recurso(e.asset));
    if (hueco) { hueco.asset = r.id; hueco.mode = 'original'; hueco.blend = 'normal'; sel = [hueco.id]; commit(); refrescarPag(buscarEl(hueco.id).i); inspector(); }
    else { const [w, hh] = medidaInicial(r), c = pos || [doc.W / 2, doc.H / 2]; agregar(imagen(r.id, c[0] - w / 2, c[1] - hh / 2, w, hh, { mode: 'original', blend: 'normal' }), i); }
  } catch (e) { aviso(e.message); }
}
function elegirArchivo(accept, multiple = false) {
  return new Promise(ok => { const i = h('input', { type: 'file', accept, multiple, onchange: () => ok([...i.files]) }); i.click(); });
}

/* ---- tijera ---- */
function tijera(e) {
  const r = recurso(e.asset), d = $('#dtijera'), c = $('#ctijera'), x = c.getContext('2d'); let pts = [], cerrado = false;
  cargarImg(r).then(im => {
    const s = Math.min(1, Math.min(innerWidth - 60, 900) / r.w, (innerHeight - 230) / r.h, 4), W = c.width = Math.round(r.w * s), H = c.height = Math.round(r.h * s);
    const pinta = () => {
      x.clearRect(0, 0, W, H); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0, W, H);
      if (pts.length > 1) {
        const p = new Path2D(); pts.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0] * W, q[1] * H)); if (cerrado) p.closePath();
        if (cerrado) { const f = new Path2D(); f.rect(0, 0, W, H); f.addPath(p); x.fillStyle = 'rgba(20,20,20,.62)'; x.fill(f, 'evenodd'); }
        x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(p); x.lineWidth = 2; x.strokeStyle = '#d6006c'; x.setLineDash([7, 5]); x.stroke(p); x.setLineDash([]);
      }
      $('#recortar').disabled = !cerrado;
    };
    const pos = ev => { const b = c.getBoundingClientRect(); return [clamp((ev.clientX - b.left) / b.width, 0, 1), clamp((ev.clientY - b.top) / b.height, 0, 1)]; };
    c.onpointerdown = ev => { pts = [pos(ev)]; cerrado = false; seguir(ev, e2 => { const q = pos(e2), u = pts[pts.length - 1]; if (Math.hypot((q[0] - u[0]) * W, (q[1] - u[1]) * H) > 3) { pts.push(q); pinta(); } }, () => { cerrado = pts.length > 5; if (!cerrado) pts = []; pinta(); }); };
    const pre = f => () => { pts = f(); cerrado = true; pinta(); };
    $('#tj-rect').onclick = pre(() => [[.06, .06], [.94, .06], [.94, .94], [.06, .94]]);
    $('#tj-oval').onclick = pre(() => Array.from({ length: 60 }, (_, i) => [.5 + .46 * Math.cos(i * Math.PI / 30), .5 + .46 * Math.sin(i * Math.PI / 30)]));
    $('#tj-tira').onclick = pre(() => [[0, .36], [1, .31], [1, .66], [0, .7]]);
    $('#tj-quitar').onclick = () => { if (e.cut) { e.cut = null; const [w, hh] = medidaInicial(r); e.w = w; e.h = hh; } fin(); };
    $('#recortar').onclick = () => {
      const edge = $('#tj-borde').value; e.cut = { pts: pts.map(p => p.map(v => +v.toFixed(4))), edge };
      const b = encuadre(e, r), an = b.w * r.w, al = b.h * r.h, lado = Math.max(e.w, e.h, 30), s2 = lado / Math.max(an, al); const cx = e.x + e.w / 2, cy = e.y + e.h / 2;
      e.w = an * s2; e.h = al * s2; e.x = cx - e.w / 2; e.y = cy - e.h / 2; e.blend = 'normal'; fin();
    };
    const fin = () => { d.close(); commit(); refrescarPag(buscarEl(e.id).i); inspector(); };
    if (e.cut) { pts = e.cut.pts.map(p => [...p]); cerrado = true; $('#tj-borde').value = e.cut.edge; }
    d.showModal(); pinta();
  }).catch(er => aviso(er.message));
}

/* ---- inspector ---- */
let _nid = 0;
function campo(label, ctl) { const c = ctl.matches('input,select,textarea') ? ctl : $('input,select', ctl) || ctl, id = c.id || (c.id = 'c' + ++_nid); return h('div.campo', {}, h('label', { htmlFor: id }, label), ctl); }
function inspector() {
  const I = $('#inspector'), qs = elegidos(), s = I.scrollTop;
  I.replaceChildren(...(qs.length > 1 ? insVarios(qs) : qs.length ? insEl(qs[0]) : insPagina())); I.scrollTop = s;
}
function atajos(e, i) {
  const vivo = () => refrescarPag(i), fin = () => commit();
  return {
    rango: (l, k, a, b, st, f = v => v) => { const o = h('output', {}, f(e[k])); return campo(l, h('div.rango', {}, h('input', { type: 'range', min: a, max: b, step: st, value: e[k], oninput: ev => { e[k] = +ev.target.value; o.textContent = f(e[k]); vivo(); }, onchange: fin }), o)); },
    num: (l, k, st = 1, min = null, max = null) => campo(l, h('input', { type: 'number', step: st, value: +(+e[k]).toFixed(2), min, max, onchange: ev => { const v = parseFloat(ev.target.value); if (Number.isFinite(v)) e[k] = clamp(v, min ?? -5000, max ?? 5000); ev.target.value = +e[k].toFixed(2); vivo(); fin(); } })),
    lista: (l, k, ops, re) => campo(l, h('select', { onchange: ev => { e[k] = ev.target.value; vivo(); fin(); if (re) inspector(); } }, Object.entries(ops).map(([v, n]) => h('option', { value: v, selected: e[k] === v }, n)))),
    si: (l, k, re) => h('label.si', {}, h('input', { type: 'checkbox', checked: e[k], onchange: ev => { e[k] = ev.target.checked; vivo(); fin(); if (re) inspector(); } }), l),
    tinta: (l, k, nada) => h('div.campo', {}, h('span', {}, l), h('div.tintas', { role: 'group', 'aria-label': l }, (nada ? [[null, 'Ninguna']] : []).concat(doc.inks.map(t => [t.id, t.name]), [['papel', 'Papel']]).map(([id, n]) => h('button.tinta' + (id ? '' : '.nada'), { title: n, 'aria-label': n, 'aria-pressed': String(e[k] === id), style: id ? { background: colorTinta(id) } : {}, onclick: () => { e[k] = id; vivo(); fin(); inspector(); } })))),
  };
}
const btn = (t, f, c = '') => h('button' + (c && '.' + c), { onclick: f }, t);
function comunes(e, i, a) {
  return [h('details', {}, h('summary', {}, 'Posición y mezcla'),
    h('div.dos', {}, a.num('Izquierda, mm', 'x', .5), a.num('Arriba, mm', 'y', .5), a.num('Ancho, mm', 'w', .5, .2), a.num('Alto, mm', 'h', .5, .2), a.num('Giro, grados', 'rot', 1)),
    a.lista('Sobre lo de abajo', 'blend', { multiply: 'Sobreimprime (mezcla tintas)', normal: 'Tapa' }), a.rango('Opacidad', 'op', .1, 1, .05, v => Math.round(v * 100) + '%')),
  h('div.botones', {}, btn('Adelante', () => orden(1)), btn('Atrás', () => orden(-1)), btn('Al frente', () => orden(9)), btn('Al fondo', () => orden(-9)), btn('Duplicar', () => pegar([e])), btn('Seguir en la otra página', dobleAPagina), btn('Borrar', borrarSel, 'peligro'))];
}
function insEl({ e, i }) {
  const a = atajos(e, i);
  if (e.type === 'text') {
    const pz = e.flow && buscarPieza(e.flow), l = {}; piezas().forEach(p => { l[p.id] = p.title || 'Sin título'; });
    return [h('h2', {}, 'Texto'),
      pz ? h('div.nota', {}, h('p', {}, `Este texto viene del guion: "${pz.title}".`), h('div.botones', {}, btn('Editar el texto', () => abrirPieza(pz.id)), btn('Soltar del guion', () => { e.flow = null; commit(); refrescarPag(i); inspector(); })))
        : h('div.botones', {}, btn('Escribir', () => editarTexto(e.id), 'fuerte')),
      a.lista('Letra', 'font', Object.fromEntries(Object.entries(FUENTES).map(([k, n]) => [k, `${n} (${k})`]))),
      h('div.dos', {}, a.num('Cuerpo, puntos', 'size', .5, 4, 400), a.num('Interlínea', 'lead', .05, .6, 4), a.num('Espaciado', 'track', .01, -.2, 2), a.num('Columnas', 'cols', 1, 1, 4)),
      a.tinta('Tinta', 'ink'), a.tinta('Fondo', 'bg', true),
      h('div.dos', {}, a.lista('Alineación', 'align', { left: 'Izquierda', center: 'Centro', right: 'Derecha', justify: 'Justificada' }), a.lista('En la caja', 'va', { top: 'Arriba', center: 'Al medio', bottom: 'Abajo' })),
      h('div.sies', {}, a.si('Negrita', 'bold'), a.si('Cursiva', 'ital'), a.si('Mayúsculas', 'upper'), a.si('Letras recortadas de revista', 'ransom')),
      !pz && Object.keys(l).length ? campo('Traer texto del guion', h('select', { onchange: ev => { if (!ev.target.value) return; e.flow = ev.target.value; commit(); todo(); } }, h('option', { value: '' }, 'Elegir pieza…'), Object.entries(l).map(([v, n]) => h('option', { value: v }, n)))) : null,
      ...comunes(e, i, a)].filter(Boolean);
  }
  if (e.type === 'shape') return [h('h2', {}, 'Forma'), a.lista('Tipo', 'shape', FORMAS), a.lista('Relleno', 'fill', { lleno: 'Pleno', puntos: 'Puntos', rayas: 'Rayas', contorno: 'Solo contorno' }, true), a.tinta('Tinta', 'ink'),
    /puntos|rayas/.test(e.fill) ? a.rango('Tamaño de trama', 'cell', .8, 12, .2, v => v + ' mm') : null, ...comunes(e, i, a)].filter(Boolean);
  const r = recurso(e.asset), ink = e.mode !== 'original';
  return [h('h2', {}, 'Imagen'),
    h('div.botones', {}, btn(r ? 'Cambiar imagen' : 'Elegir imagen', async () => { const [f] = await elegirArchivo('image/*'); if (!f) return; try { const q = await importarImagen(f); if (!r) { e.mode = 'original'; e.blend = 'normal'; } e.asset = q.id; e.cut = null; commit(); refrescarPag(i); inspector(); } catch (x) { aviso(x.message); } }, 'fuerte'), r && btn('Recortar con tijera', () => tijera(e))),
    ...(r ? [a.lista('Tratamiento', 'mode', MODOS, true),
      ink ? a.tinta('Tinta', 'ink') : null,
      /trama|lineas/.test(e.mode) ? a.rango('Tamaño de trama', 'cell', .5, 5, .1, v => v + ' mm') : null, /trama|lineas/.test(e.mode) ? a.rango('Ángulo', 'ang', 0, 90, 5, v => v + '°') : null,
      ink ? a.rango('Luz', 'bri', -60, 60, 2) : null, ink ? a.rango('Contraste', 'con', -60, 90, 2) : null, ink ? h('div.sies', {}, a.si('Invertir (negativo)', 'inv')) : null,
      e.cut ? null : a.rango('Acercar', 'zoom', 1, 6, .05, v => v.toFixed(2) + '×'), e.cut ? null : a.rango('Encuadre horizontal', 'fx', 0, 1, .02, v => Math.round(v * 100) + '%'), e.cut ? null : a.rango('Encuadre vertical', 'fy', 0, 1, .02, v => Math.round(v * 100) + '%')] : []),
    ...comunes(e, i, a)].filter(Boolean);
}
const MODOS = { original: 'Color original', trama: 'Serigrafía: trama de puntos', lineas: 'Serigrafía: líneas', umbral: 'Alto contraste', grano: 'Grano', tono: 'Una tinta, tono continuo' };
const FORMAS = { rect: 'Rectángulo', circ: 'Círculo', semi: 'Semicírculo', tri: 'Triángulo', estrella: 'Estrella', ondas: 'Ondas', cinta: 'Cinta adhesiva', rasgado: 'Papel rasgado' };
function insVarios(qs) {
  const al = (k, f) => () => { const v = qs.map(q => q.e); const ref = k === 'x' ? { a: Math.min(...v.map(e => e.x)), b: Math.max(...v.map(e => e.x + e.w)) } : { a: Math.min(...v.map(e => e.y)), b: Math.max(...v.map(e => e.y + e.h)) }; v.forEach(e => { const t = k === 'x' ? e.w : e.h; e[k] = f === 0 ? ref.a : f === 2 ? ref.b - t : (ref.a + ref.b - t) / 2; }); commit(); new Set(qs.map(q => q.i)).forEach(refrescarPag); };
  return [h('h2', {}, `${qs.length} elementos`), h('div.botones', {}, btn('A la izquierda', al('x', 0)), btn('Al centro', al('x', 1)), btn('A la derecha', al('x', 2)), btn('Arriba', al('y', 0)), btn('Al medio', al('y', 1)), btn('Abajo', al('y', 2)), btn('Duplicar', () => pegar(qs.map(q => q.e))), btn('Borrar', borrarSel, 'peligro'))];
}
function insPagina() {
  const p = doc.pages[activa], a = atajos(p, activa), g = atajos(doc, activa);
  const mover = d => () => { const j = activa + d; if (j < 0 || j >= doc.pages.length) return; doc.pages.splice(j, 0, doc.pages.splice(activa, 1)[0]); commit(); dibujarTira(); irA(j); };
  return [h('h2', {}, `Página ${activa + 1} de ${doc.pages.length}`), a.tinta('Fondo de la página', 'bg', true),
    campo('Capítulo', h('select', { onchange: ev => { p.ch = ev.target.value || null; commit(); dibujarTira(); } }, h('option', { value: '' }, 'Ninguno'), doc.chapters.map(c => h('option', { value: c.id, selected: c.id === p.ch }, c.name)))),
    h('div.botones', {}, btn('Subir', mover(-1)), btn('Bajar', mover(1)), btn('Duplicar', () => { const q = copia(p); q.id = uid(); q.els.forEach(e => { e.id = uid(); if (e.flow) e.flow = null; }); doc.pages.splice(activa + 1, 0, q); commit(); dibujarTira(); irA(activa + 1); }), btn('Borrar página', () => { if (doc.pages.length < 2) return aviso('El fanzine necesita al menos una página.'); doc.pages.splice(activa, 1); commit(); dibujarTira(); irA(Math.min(activa, doc.pages.length - 1)); aviso('Página borrada. Podés deshacer.'); }, 'peligro')),
    h('h2', {}, 'Tintas del fanzine'), h('p.ayuda', {}, 'Cambiá una tinta y cambia en todas las páginas.'),
    ...doc.inks.map((t, k) => h('div.filatinta', {}, h('input', { type: 'color', id: 'tinta' + k, value: t.hex, 'aria-label': 'Color de ' + t.name, onchange: ev => { t.hex = ev.target.value; const c = TINTAS.find(x => x[1] === t.hex); t.name = c ? c[0] : t.name; commit(); todo(); } }),
      h('select', { id: 'tintan' + k, 'aria-label': 'Tinta ' + (k + 1), onchange: ev => { const c = TINTAS.find(x => x[0] === ev.target.value); if (c) { [t.name, t.hex] = c; commit(); todo(); } } }, (TINTAS.some(x => x[1] === t.hex) ? [] : [h('option', { selected: true }, 'A medida')]).concat(TINTAS.map(x => h('option', { value: x[0], selected: x[1] === t.hex }, x[0])))),
      doc.inks.length > 1 ? h('button.chico', { 'aria-label': 'Quitar ' + t.name, onclick: () => { const u = doc.inks.find(x => x !== t).id, c = v => v === t.id ? u : v; doc.pages.forEach(q => { q.bg = c(q.bg); q.els.forEach(e => { e.ink = c(e.ink); if (e.bg) e.bg = c(e.bg); }); }); doc.chapters.forEach(q => { q.ink = c(q.ink); }); doc.inks.splice(k, 1); commit(); todo(); } }, '×') : null)),
    doc.inks.length < 6 ? h('div.botones', {}, btn('Sumar tinta', () => { const c = TINTAS.find(x => !doc.inks.some(t => t.hex === x[1])) || TINTAS[3]; doc.inks.push({ id: 't' + uid(), name: c[0], hex: c[1] }); commit(); todo(); })) : null,
    campo('Papel', h('input', { type: 'color', value: doc.paper, onchange: ev => { doc.paper = ev.target.value; commit(); todo(); } })),
    (() => { const c = g.rango('Desfase de registro', 'misreg', 0, 1.5, .1, v => v + ' mm'); $('input', c).addEventListener('change', todo); return c; })()].filter(Boolean);
}

/* ---- arranque de la mesa ---- */
function prepararMesa() {
  const m = $('#mesa');
  m.addEventListener('pointerdown', alPresionar);
  m.addEventListener('dblclick', ev => { const n = ev.target.closest('.el'); const id = n ? n.dataset.el : ev.target.closest('.sel') && sel[0]; const q = id && buscarEl(id); if (!q) return; if (q.e.type === 'text') editarTexto(id); else if (q.e.type === 'image' && !recurso(q.e.asset)) elegirArchivo('image/*').then(f => f.length && sumarImagenes(f)); else if (q.e.type === 'image') tijera(q.e); });
  m.addEventListener('dragover', ev => ev.preventDefault());
  m.addEventListener('drop', ev => { ev.preventDefault(); const hoja = ev.target.closest('.hoja'); const i = hoja ? +hoja.dataset.i : activa; activa = i; sumarImagenes(ev.dataTransfer.files, hoja ? aMM(ev, hoja) : null, i); });
  m.addEventListener('wheel', ev => { if (!ev.ctrlKey && !ev.metaKey) return; ev.preventDefault(); ajustar = false; zoom = clamp(zoom * Math.exp(-ev.deltaY / 300), .15, 5); dibujarPliego(); }, { passive: false });
  new ResizeObserver(() => { if (doc && vista === 'mesa' && !editando) dibujarPliego(); }).observe(m);
  const t = $('#tira'); let de = null;
  t.addEventListener('dragstart', ev => { const b = ev.target.closest('.tp'); if (b) { de = +b.dataset.i; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', ''); } });
  t.addEventListener('dragover', ev => { if (de == null) return; ev.preventDefault(); $$('.tp.aca', t).forEach(x => x.classList.remove('aca')); const b = ev.target.closest('.tp'); if (b) b.classList.add('aca'); });
  t.addEventListener('drop', ev => { ev.preventDefault(); const b = ev.target.closest('.tp'); if (b && de != null) { const a = +b.dataset.i; doc.pages.splice(a, 0, doc.pages.splice(de, 1)[0]); commit(); dibujarTira(); irA(a); } de = null; });
  t.addEventListener('dragend', () => { de = null; $$('.tp.aca', t).forEach(x => x.classList.remove('aca')); });
  addEventListener('paste', ev => {
    if (vista !== 'mesa' || editando || ev.target.closest('input,textarea,dialog')) return;
    const f = [...ev.clipboardData.files]; if (f.length) { ev.preventDefault(); sumarImagenes(f); } else if (portapapeles.length) pegar(portapapeles);
    else { const s = ev.clipboardData.getData('text/plain').trim(); if (s) agregar(texto(s, 14, 14, doc.W - 28, doc.H * .5)); }
  });
  addEventListener('keydown', ev => {
    const c = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase(), campoT = ev.target.closest('input,textarea,select,[contenteditable]');
    if (c && k === 's') { ev.preventDefault(); cerrarTexto(); return bajarArchivo(); }
    if (editando) { if (k === 'escape') { cerrarTexto(); inspector(); } return; }
    if (campoT || $('dialog[open]')) return;
    if (c && k === 'z') { ev.preventDefault(); return ev.shiftKey ? rehacer() : deshacer(); }
    if (c && k === 'y') { ev.preventDefault(); return rehacer(); }
    if (vista !== 'mesa') return;
    if (k === 'pagedown') { ev.preventDefault(); return irA(Math.min(doc.pages.length - 1, pliego * 2 + 1)); }
    if (k === 'pageup') { ev.preventDefault(); return irA(Math.max(0, pliego * 2 - 2)); }
    if (!sel.length) return;
    if (c && k === 'c') { portapapeles = elegidos().map(q => copia(q.e)); navigator.clipboard && navigator.clipboard.writeText('').catch(() => {}); return; }
    if (c && k === 'd') { ev.preventDefault(); return pegar(elegidos().map(q => q.e)); }
    if (k === 'delete' || k === 'backspace') { ev.preventDefault(); return borrarSel(); }
    if (k === 'escape') { sel = []; dibujarSel(); return inspector(); }
    if (k === 'enter' && sel.length === 1 && !ev.target.closest('button')) { ev.preventDefault(); return editarTexto(sel[0]); }
    if (k === ']') return orden(ev.shiftKey ? 9 : 1); if (k === '[') return orden(ev.shiftKey ? -9 : -1);
    const f = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (f) { ev.preventDefault(); const p = ev.shiftKey ? 5 : .5; for (const { e } of elegidos()) { e.x += f[0] * p; e.y += f[1] * p; posicionar(e); } dibujarSel(); clearTimeout(tMini.n); tMini.n = setTimeout(() => { commit(); inspector(); }, 400); }
  });
}
