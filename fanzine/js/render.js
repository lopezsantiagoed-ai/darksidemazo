'use strict';
/* Dibuja páginas. La misma función sirve para la mesa, las miniaturas y la imprenta. */
const _imgs = new Map(), _cache = new Map(), _pend = new Set();
function cargarImg(r) {
  if (!_imgs.has(r.id)) _imgs.set(r.id, new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('No se pudo leer ' + r.name)); i.src = r.src; }));
  return _imgs.get(r.id);
}
/* Rectángulo de la imagen original que entra en el marco (0..1) */
function encuadre(el, r) {
  if (el.cut) {
    const xs = el.cut.pts.map(p => p[0]), ys = el.cut.pts.map(p => p[1]);
    const x = Math.min(...xs), y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x || .01, h: Math.max(...ys) - y || .01 };
  }
  const ai = r.w / r.h, ae = el.w / el.h;
  let w = 1, hh = 1;
  if (ai > ae) w = ae / ai; else hh = ai / ae;
  w /= el.zoom; hh /= el.zoom;
  return { x: (1 - w) * el.fx, y: (1 - hh) * el.fy, w, h: hh };
}
async function rasterizar(el, r, hex, papel, ppmm) {
  const img = await cargarImg(r);
  const W = Math.max(8, Math.round(el.w * ppmm)), H = Math.max(8, Math.round(el.h * ppmm));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true });
  const e = encuadre(el, r), pad = el.cut && el.cut.edge !== 'limpio' ? 1.6 * ppmm : 0;
  const iw = W - 2 * pad, ih = H - 2 * pad;
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, e.x * img.naturalWidth, e.y * img.naturalHeight, e.w * img.naturalWidth, e.h * img.naturalHeight, pad, pad, iw, ih);
  const silueta = hex === '#ffffff';
  if (el.mode !== 'original') {
    const id = x.getImageData(0, 0, W, H), d = id.data;
    const R = parseInt(hex.slice(1, 3), 16), G = parseInt(hex.slice(3, 5), 16), B = parseInt(hex.slice(5, 7), 16);
    const k = Math.tan((clamp(el.con, -95, 95) + 100) * Math.PI / 400), bri = el.bri / 100;
    const cel = 2 * Math.PI / (Math.max(.3, el.cell) * ppmm), a = el.ang * Math.PI / 180, ca = Math.cos(a) * cel, sa = Math.sin(a) * cel;
    const soft = Math.max(1.5, el.cell * ppmm / 2.2), rnd = azar(el.id);
    for (let i = 0, py = 0; py < H; py++) for (let px = 0; px < W; px++, i += 4) {
      const al = d[i + 3] / 255;
      let v = 1 - (d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114) / 255;   // oscuridad
      if (el.inv) v = 1 - v;
      v = clamp((v - .5) * k + .5 - bri, 0, 1);
      let o = v;
      if (el.mode === 'trama') o = v < .02 ? 0 : (v - (.5 + .25 * (Math.cos(px * ca + py * sa) + Math.cos(py * ca - px * sa)))) * soft + .5;
      else if (el.mode === 'lineas') o = v < .02 ? 0 : (v - (.5 + .5 * Math.cos(py * ca - px * sa))) * soft + .5;
      else if (el.mode === 'umbral') o = (v - .5) * 14 + .5;
      else if (el.mode === 'grano') o = v > rnd() ? 1 : 0;
      d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = clamp(o, 0, 1) * al * 255;
    }
    x.putImageData(id, 0, 0);
    // Si sobreimprime, se apoya en blanco: con multiply da lo mismo y el PDF no arrastra bordes sucios de la transparencia
    if (el.blend === 'multiply' && !el.cut) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  } else if (silueta) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over'; }
  if (el.cut) {
    const rn = azar(el.id + 'corte'), rag = el.cut.edge === 'rasgado';
    const P = densificar(el.cut.pts.map(p => [pad + (p[0] - e.x) / e.w * iw, pad + (p[1] - e.y) / e.h * ih]), .9 * ppmm);
    const camino = j => { const p = new Path2D(); P.forEach((q, i) => p[i ? 'lineTo' : 'moveTo'](q[0] + (rn() - .5) * j, q[1] + (rn() - .5) * j)); p.closePath(); return p; };
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H;
    const y = c2.getContext('2d');
    if (pad) {
      const p = camino(rag ? 1.1 * ppmm : 0);
      y.fillStyle = y.strokeStyle = papel; y.lineJoin = rag ? 'miter' : 'round'; y.lineWidth = (rag ? 1.7 : 2.4) * ppmm;
      y.fill(p); y.stroke(p);
    }
    y.clip(camino(rag ? .7 * ppmm : 0)); y.drawImage(c, 0, 0);
    return c2;
  }
  return c;
}
function densificar(pts, paso) {
  const o = [];
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso)); for (let k = 0; k < n; k++) o.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); });
  return o;
}
function urlImagen(el, r, plate, ppmm) {
  let hex = colorTinta(el.ink, plate), papel = plate ? '#ffffff' : colorTinta('papel');
  if (el.mode === 'original') hex = plate && plate !== 'color' ? '#ffffff' : '';
  ppmm = Math.min(ppmm, 3000 / Math.max(el.w, el.h));
  const key = JSON.stringify([el.asset, el.mode, hex, papel, ppmm, +el.w.toFixed(1), +el.h.toFixed(1), el.cell, el.ang, el.bri, el.con, el.inv, el.zoom, el.fx, el.fy, el.cut, el.blend, el.mode === 'grano' || el.cut ? el.id : 0]);
  if (_cache.has(key)) { const v = _cache.get(key); _cache.delete(key); _cache.set(key, v); return v; }
  const p = rasterizar(el, r, hex, papel, ppmm).then(c => new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)))));
  _cache.set(key, p); _pend.add(p); p.catch(() => {}).then(() => _pend.delete(p));
  if (_cache.size > 260) { const [k, v] = _cache.entries().next().value; _cache.delete(k); v.then(u => setTimeout(() => URL.revokeObjectURL(u), 30000), () => {}); }
  return p;
}
async function esperarImagenes(raiz) {
  while (_pend.size) await Promise.allSettled([..._pend]);
  await Promise.all($$('img', raiz).map(i => i.decode ? i.decode().catch(() => {}) : 0));
}

/* *cursiva* y **negrita** dentro de cualquier texto */
function marcas(t) {
  const f = document.createDocumentFragment(), re = /\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g; let i = 0, m;
  while ((m = re.exec(t))) { f.append(t.slice(i, m.index), h(m[1] ? 'b' : 'i', {}, m[1] || m[2])); i = re.lastIndex; }
  f.append(t.slice(i)); return f;
}
function letrasRecortadas(el, t, plate) {
  const f = document.createDocumentFragment(), rn = azar(el.id), fs = ['Anton', 'Abril Fatface', 'Courier Prime', 'Work Sans', 'EB Garamond'];
  const ids = [...doc.inks.map(i => i.id), 'papel'];
  for (const pal of t.split(/(\s+)/)) {
    if (/^\s*$/.test(pal)) { f.append(pal); continue; }
    f.append(h('span.pal', {}, [...pal].map(c => {
      const bg = ids[Math.floor(rn() * ids.length)], claro = bg === 'papel' || luz(colorTinta(bg)) > .6;
      const fg = claro ? el.ink : 'papel';
      return h('span.rec', { style: { fontFamily: `'${fs[Math.floor(rn() * fs.length)]}'`, background: colorTinta(bg, plate), color: colorTinta(fg === bg ? 'papel' : fg, plate), transform: `rotate(${(rn() - .5) * 12}deg) translateY(${(rn() - .5) * .12}em)`, fontSize: .82 + rn() * .3 + 'em', fontWeight: rn() > .5 ? 700 : 400 } }, rn() > .55 ? c.toUpperCase() : c);
    })));
  }
  return f;
}
const luz = hex => (parseInt(hex.slice(1, 3), 16) * .299 + parseInt(hex.slice(3, 5), 16) * .587 + parseInt(hex.slice(5, 7), 16) * .114) / 255;

function nodoTexto(el, o = {}) {
  const inn = h('div.tin');
  Object.assign(inn.style, {
    fontFamily: `'${FUENTES[el.font] ? el.font : 'EB Garamond'}', serif`, fontSize: el.size + 'pt', lineHeight: el.lead, letterSpacing: el.track + 'em',
    textAlign: el.align, fontWeight: el.bold ? 700 : 400, fontStyle: el.ital ? 'italic' : 'normal', textTransform: el.upper ? 'uppercase' : 'none',
    color: colorTinta(el.ink, o.plate), hyphens: el.align === 'justify' ? 'auto' : 'manual',
  });
  if (el.cols > 1) Object.assign(inn.style, { columnCount: el.cols, columnGap: '5mm', height: '100%', columnFill: 'auto' });
  const n = h('div.txt', { style: { justifyContent: { top: 'flex-start', center: 'center', bottom: 'flex-end' }[el.va] } }, inn);
  if (el.bg) { n.style.background = colorTinta(el.bg, o.plate); n.style.padding = '2mm 2.5mm'; }
  if (el.t) inn.append(el.ransom ? letrasRecortadas(el, el.t, o.plate) : marcas(el.t));
  else if (o.edit) { inn.textContent = el.ph || 'Escribí acá'; n.classList.add('vacio'); }
  return n;
}
const _med = () => $('#medidor');
function entra(el, t) {
  const n = nodoTexto({ ...el, t }); n.style.width = el.w + 'mm'; n.style.height = el.h + 'mm';
  _med().replaceChildren(n); const i = n.firstChild, cs = getComputedStyle(n);
  if (el.cols > 1) return i.scrollWidth <= i.clientWidth + 1;
  return i.offsetHeight <= n.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) + 2;
}
/* Como entra(), pero además sin partir palabras: para títulos */
function cabeEntero(el) {
  const n = nodoTexto(el); n.style.width = el.w + 'mm'; n.style.height = el.h + 'mm'; n.firstChild.style.overflowWrap = 'normal';
  _med().replaceChildren(n); return n.firstChild.scrollWidth <= n.firstChild.clientWidth + 1 && entra(el, el.t);
}
const desborda = el => el.type === 'text' && !!el.t && !entra(el, el.t);

function nodoForma(el, plate) {
  const { w, h: hh } = el, col = colorTinta(el.ink, plate), id = 'p' + uid(), rn = azar(el.id);
  let d;
  if (el.shape === 'circ') d = `<ellipse cx="${w / 2}" cy="${hh / 2}" rx="${w / 2}" ry="${hh / 2}"/>`;
  else if (el.shape === 'semi') d = `<path d="M0 ${hh}A${w / 2} ${hh} 0 0 1 ${w} ${hh}Z"/>`;
  else if (el.shape === 'tri') d = `<path d="M${w / 2} 0L${w} ${hh}H0Z"/>`;
  else if (el.shape === 'estrella') d = `<path d="M${Array.from({ length: 32 }, (_, i) => { const a = i * Math.PI / 16, q = i % 2 ? .78 : 1; return `${w / 2 + Math.sin(a) * w / 2 * q} ${hh / 2 - Math.cos(a) * hh / 2 * q}`; }).join('L')}Z"/>`;
  else if (el.shape === 'ondas') { const n = Math.max(1, Math.round(hh / 6)); d = Array.from({ length: n }, (_, i) => { const y = (i + .5) * hh / n; return `<path d="M0 ${y}${Array.from({ length: Math.ceil(w / 16) }, (_, k) => `q4 ${k % 2 ? 3 : -3} 8 0t8 0`).join('')}" fill="none" stroke="${col}" stroke-width="1.3"/>`; }).join(''); }
  else if (el.shape === 'rasgado' || el.shape === 'cinta') {
    const cin = el.shape === 'cinta', j = cin ? 1.6 : 1.8;
    const P = densificar([[j, j], [w - j, j], [w - j, hh - j], [j, hh - j]], cin ? 1.1 : 1.6);
    d = `<path d="M${P.map(p => { const lado = p[0] <= j + .01 || p[0] >= w - j - .01; return `${(p[0] + (cin && !lado ? 0 : (rn() - .5) * j)).toFixed(2)} ${(cin ? p[1] : p[1] + (rn() - .5) * j).toFixed(2)}`; }).join('L')}Z"/>`;
  } else d = `<rect width="${w}" height="${hh}"/>`;
  const c = el.cell || 2.5, pat = { puntos: `<pattern id="${id}" width="${c}" height="${c}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="${c / 2}" cy="${c / 2}" r="${c * .3}" fill="${col}"/></pattern>`, rayas: `<pattern id="${id}" width="${c}" height="${c}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${c}" height="${c / 2}" fill="${col}"/></pattern>` }[el.fill];
  const at = el.fill === 'contorno' ? `fill="none" stroke="${col}" stroke-width=".9"` : `fill="${pat ? `url(#${id})` : col}"`;
  const n = h('div.for');
  n.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="none">${pat ? `<defs>${pat}</defs>` : ''}<g ${at}>${d}</g></svg>`;
  return n;
}
function desfase(ink) {
  if (!doc.misreg || ink === 'papel') return [0, 0];
  const i = doc.inks.findIndex(t => t.id === ink), a = i * 2.1 + .6;
  return i < 1 ? [0, 0] : [Math.cos(a) * doc.misreg, Math.sin(a) * doc.misreg];
}
/* o: {edit, plate, bleed, ppmm} */
function nodoElemento(el, o = {}) {
  if (o.plate && el.blend === 'multiply') {   // lo que sobreimprime en otra tinta no toca esta plancha
    const pleno = el.type === 'image' && el.mode === 'original';
    if (pleno ? o.plate !== 'color' : el.ink !== o.plate && el.bg !== o.plate && !el.ransom) return null;
  }
  let n;
  if (el.type === 'text') n = nodoTexto(el, o);
  else if (el.type === 'shape') n = nodoForma(el, o.plate);
  else {
    const r = recurso(el.asset);
    n = h('div.img');
    if (r) {
      const im = h('img', { alt: '', draggable: false }); n.append(im);
      urlImagen(el, r, o.plate, o.ppmm || 6).then(u => { im.src = u; }).catch(e => { n.classList.add('hueco'); n.textContent = e.message; });
      if (o.ppmm > 10) im.loading = 'eager';
    } else if (o.edit) { n.classList.add('hueco'); n.textContent = el.ph || 'Soltá una imagen acá'; }
  }
  n.classList.add('el'); n.dataset.el = el.id;
  const [dx, dy] = o.plate || (el.type === 'image' && el.mode === 'original') ? [0, 0] : desfase(el.ink);
  Object.assign(n.style, { left: el.x + dx + 'mm', top: el.y + dy + 'mm', width: el.w + 'mm', height: el.h + 'mm', transform: el.rot ? `rotate(${el.rot}deg)` : '', opacity: el.op, mixBlendMode: el.blend === 'multiply' ? 'multiply' : 'normal' });
  return n;
}
function nodoPagina(p, o = {}) {
  const b = o.bleed || 0, W = doc.W, H = doc.H;
  const n = h('div.page', { style: { width: W + 2 * b + 'mm', height: H + 2 * b + 'mm', background: p && p.bg ? colorTinta(p.bg, o.plate) : o.plate ? '#fff' : colorTinta('papel') } });
  const dentro = h('div.dentro', { style: { left: b + 'mm', top: b + 'mm', width: W + 'mm', height: H + 'mm' } });
  const f = p && p.fondo && recurso(p.fondo.asset) && nodoElemento(p.fondo, o);
  if (f) { f.classList.add('fondo'); delete f.dataset.el; dentro.append(f); }
  if (p) dentro.append(...p.els.map(e => nodoElemento(e, o)).filter(Boolean));
  n.append(dentro); return n;
}

/* Texto encadenado: el cuerpo de una pieza del guion llena en orden sus cajas de texto */
function cajasDe(id) { return doc.pages.flatMap(p => p.els.filter(e => e.flow === id).map(e => ({ p, e }))); }
function cortarPara(el, t) {
  if (entra(el, t)) return t.length;
  const cortes = [...t.matchAll(/\s+/g)].map(m => m.index + m[0].length);
  let a = 0, b = cortes.length;
  while (a < b) { const m = (a + b + 1) >> 1; if (entra(el, t.slice(0, cortes[m - 1]).trimEnd())) a = m; else b = m - 1; }
  return a ? cortes[a - 1] : 0;
}
/* Devuelve lo que no entró */
function encadenar(id) {
  const pz = buscarPieza(id), cs = cajasDe(id); if (!pz || !cs.length) return '';
  let r = pz.body.trimEnd();
  for (const { e } of cs) { const n = r ? cortarPara(e, r) : 0; e.t = r.slice(0, n).trimEnd(); r = r.slice(n).replace(/^\n+/, ''); }
  return r;
}
