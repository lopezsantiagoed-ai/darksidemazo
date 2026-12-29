'use strict';
/* Une todo: vistas, menú de archivo, estantería e imprenta. */
let tAviso = 0;
function aviso(t, ms = 5000, accion) {
  const a = $('#aviso'); clearTimeout(tAviso); a.replaceChildren(t || '', accion ? h('button', { onclick: () => { aviso(''); accion[1](); } }, accion[0]) : ''); a.hidden = !t;
  if (t && ms) tAviso = setTimeout(() => { a.hidden = true; }, ms);
}
function ver(v) {
  cerrarTexto(); vista = v; document.body.dataset.vista = v; document.body.classList.remove('ver-ins');
  $$('#vistas button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $$('main>section').forEach(s => { s.hidden = s.id !== 'v-' + v; });
  todo();
}
function todo() {
  $('#nombre').value = doc.name;
  if (vista === 'mesa') { dibujarTira(); dibujarPliego(); inspector(); const n = $(`#tira [data-i="${activa}"]`); if (n) n.scrollIntoView({ block: 'nearest' }); }
  if (vista === 'guion') dibujarGuion();
  if (vista === 'consignas') dibujarConsignas();
  if (vista === 'imprenta') dibujarImprenta();
}
function abrir(d, rec = {}) {
  doc = d; recursos = rec; hist.a = []; hist.r = []; foto0 = JSON.stringify(doc); activa = 0; pliego = 0; sel = []; editando = null; ajustar = true; botonesHist();
  imp.modo = doc.size === 'mini' ? 'mini' : 'cuadernillo'; imp.tintas = 'todas';
  for (const pz of piezas()) if (cajasDe(pz.id).length) encadenar(pz.id);
  foto0 = JSON.stringify(doc);
}
const bajarArchivo = () => { bajar(nombreArchivo(), empaquetar(), 'application/json'); aviso(`Se bajó ${nombreArchivo()}. Pasáselo a tu amigo o guardalo de respaldo.`); };

async function traerArchivo() {
  const [f] = await elegirArchivo('.fanzine,.json,application/json'); if (!f) return;
  let o; try { o = await leerArchivoFanzine(f); } catch (e) { return aviso(e.message); }
  const dif = diferencias(o), d = $('#dtraer'), mismo = o.doc.id === doc.id;
  const lista = (t, l, fmt) => l.length ? h('fieldset', {}, h('legend', {}, t), l.map((x, i) => h('label.si', {}, h('input', { type: 'checkbox', checked: mismo, data: { i } }), fmt(x)))) : null;
  const fp = lista('Páginas', dif.pages, x => `Página ${x.n}, ${x.est}`), ft = lista('Textos del guion', dif.pieces, x => `${x.p.title || 'Sin título'} (${x.c.name}), ${x.est}`);
  const sacarDe = (n, l) => n ? $$('input', n).filter(i => i.checked).map(i => l[+i.dataset.i]) : [];
  d.replaceChildren(h('h2', {}, `"${o.doc.name}"`),
    h('p', {}, mismo ? (fp || ft ? 'Es una versión de este mismo fanzine. Elegí qué cambios sumar a tu copia: lo marcado reemplaza lo tuyo.' : 'Es igual a lo que ya tenés.') : 'Es otro fanzine. Podés abrirlo aparte o sumar partes al que tenés abierto.'),
    ...[ft, fp].filter(Boolean),
    h('div.botones', {}, fp || ft ? h('button.fuerte', { onclick: () => { const a = sacarDe(fp, dif.pages), b = sacarDe(ft, dif.pieces); d.close(); if (!a.length && !b.length) return aviso('No había nada marcado.'); sumarDe(o, a, b); commit(); todo(); aviso(`Se sumaron ${a.length} páginas y ${b.length} textos. Podés deshacer.`); } }, 'Sumar lo marcado') : null,
      h('button', { onclick: async () => { d.close(); await guardarYa(); if (mismo) { o.doc.id = uid(); o.doc.name += ' (copia)'; } abrir(o.doc, o.recursos); await guardarYa(); ver('mesa'); } }, mismo ? 'Abrir como copia' : 'Abrir aparte'), h('button', { onclick: () => d.close() }, 'Cancelar')));
  d.showModal();
}
async function estanteria() {
  cerrarTexto(); await guardarYa();
  const d = $('#destante'), l = (await db('docs', s => s.getAll())).sort((a, b) => b.updated - a.updated);
  const nom = h('input', { id: 'nnom', value: '', placeholder: 'Nombre del fanzine' }), fmt = h('select', { id: 'nfmt' }, Object.entries(FORMATOS).map(([k, f]) => h('option', { value: k }, f.n)));
  d.replaceChildren(h('h2', {}, 'Estantería'),
    h('ul.estante', {}, l.map(x => h('li', {}, h('button.lomo-zine', { style: { borderLeftColor: HEX.test(x.doc.inks[0].hex) ? x.doc.inks[0].hex : '#333' }, onclick: async () => { d.close(); if (x.id === doc.id) return; const r = await leerDoc(x.id); if (!r) return; abrir(r.doc, r.recursos); await guardarYa(); ver('mesa'); } }, h('b', {}, x.name), h('span', {}, `${x.doc.pages.length} páginas, ${new Date(x.updated).toLocaleDateString('es-AR')}${x.id === doc.id ? ', abierto' : ''}`)),
      x.id !== doc.id ? h('button.chico', { onclick: async ev => { const b = ev.target; if (!b.dataset.seguro) { b.dataset.seguro = 1; b.textContent = '¿Borrar para siempre?'; return; } await borrarDoc(x.id); d.close(); estanteria(); } }, 'Borrar') : null))),
    h('h2', {}, 'Nuevo'), h('div.dos', {}, campo('Nombre', nom), campo('Formato', fmt)),
    h('div.botones', {}, h('button.fuerte', { onclick: async () => {
      const n = docNuevo(nom.value.trim() || 'Sin título', fmt.value); doc = n; n.chapters = [capitulo('Capítulo 1', 't1')]; n.pages = [desdePlantilla('apertura'), ...Array.from({ length: 7 }, () => pagina())]; n.pages[0].els[1].t = n.name;
      abrir(n); await guardarYa(); d.close(); ver('guion');
    } }, 'Crear vacío'), h('button', { onclick: async () => { abrir(pilotoFuturos()); await guardarYa(); d.close(); ver('mesa'); } }, 'Piloto "Futuros posibles" de cero'),
    h('button', { onclick: async () => { const c = copia(doc); c.id = uid(); c.name += ' (copia)'; if (c.size !== fmt.value) { const f = FORMATOS[fmt.value], sx = f.W / c.W, sy = f.H / c.H; c.pages.forEach(p => escalarPagina(p, sx, sy)); Object.assign(c, { size: fmt.value, W: f.W, H: f.H }); } abrir(c, recursos); await guardarYa(); d.close(); ver('mesa'); } }, 'Copiar el abierto en ese formato'), h('button', { onclick: () => d.close() }, 'Cerrar')));
  d.showModal();
}

/* ---- imprenta ---- */
function dibujarImprenta() {
  const mini_ = doc.size === 'mini', F = FORMATOS[doc.size], modos = mini_ ? { mini: 'Mini: todo en una hoja, un tajo y a plegar', paginas: 'Páginas sueltas, en orden de lectura' } : { cuadernillo: `Cuadernillo: hojas ${F.hn} dobladas y abrochadas`, paginas: 'Páginas sueltas, en orden de lectura' };
  if (!modos[imp.modo]) imp.modo = Object.keys(modos)[0];
  if (!['todas', 'separadas', ...separaciones().map(s => s[0])].includes(imp.tintas)) imp.tintas = 'todas';
  const hojas = armarHojas(), rev = revisar(), set = f => { f(); dibujarImprenta(); };
  const sel_ = (l, k, o) => campo(l, h('select', { onchange: ev => set(() => { imp[k] = ev.target.value; }) }, Object.entries(o).map(([v, n]) => h('option', { value: v, selected: imp[k] === v }, n))));
  const si_ = (l, k) => h('label.si', {}, h('input', { type: 'checkbox', checked: imp[k], onchange: ev => set(() => { imp[k] = ev.target.checked; }) }), l);
  const pasos = imp.modo === 'cuadernillo' ? [`Papel ${F.hn} apaisado, escala 100% y sin márgenes.`, imp.caras === 'ambas' ? (imp.largo ? 'Doble faz, volteando por el borde largo.' : 'Doble faz, volteando por el borde corto.') : 'Imprimí los frentes, volvé a poner la pila y después los dorsos. Probá primero con una hoja.', 'Apilá en orden, doblá al medio y abrochá en el lomo.']
    : imp.modo === 'mini' ? ['Papel A4 apaisado, una sola cara, escala 100%.', 'Doblá en ocho y desplegá.', 'Cortá por la línea punteada del centro.', 'Doblá a lo largo, empujá las puntas hacia adentro y aplastá el librito.'] : ['Sirve para leer en pantalla, compartir como PDF o mandar a una imprenta.', imp.marcas ? 'Incluye 3 mm de sangrado y marcas de corte.' : 'Para imprenta, sumá las marcas de corte.'];
  const esc = Math.min((hojas.length < 3 ? 640 : 300) / (hojas[0] ? hojas[0].w * MM : 300), 1);
  $('#v-imprenta').replaceChildren(
    h('div.opciones', {}, h('h1', {}, 'Imprenta'), sel_('Armado', 'modo', modos),
      sel_('Tintas', 'tintas', { todas: 'Todas juntas, a color', separadas: 'Separadas: una hoja negra por tinta', ...Object.fromEntries(separaciones().map(([k, n]) => [k, 'Solo ' + n])) }),
      imp.tintas !== 'todas' ? h('p.ayuda', {}, 'Las separaciones salen en negro: sirven para copiar el shablón de serigrafía o cargar cada tambor de la riso.') : null,
      imp.modo === 'cuadernillo' ? sel_('Caras', 'caras', { ambas: 'Las dos (doble faz automática)', frente: 'Solo frentes', dorso: 'Solo dorsos' }) : null, imp.modo === 'cuadernillo' ? si_('Mi impresora voltea por el borde largo', 'largo') : null, imp.modo === 'paginas' ? si_('Sangrado y marcas de corte', 'marcas') : null,
      h('button.fuerte.grande', { onclick: imprimir }, 'Imprimir o guardar PDF'), h('p.ayuda', {}, `${hojas.length} ${imp.modo === 'cuadernillo' ? 'cara' : 'hoja'}${hojas.length === 1 ? '' : 's'} de ${+hojas[0]?.w.toFixed(1)} × ${+hojas[0]?.h.toFixed(1)} mm. Para PDF, elegí "Guardar como PDF" en la impresora.`),
      h('h2', {}, 'Cómo se arma'), h('ol', {}, pasos.map(p => h('li', {}, p))),
      h('h2', {}, rev.length ? 'Antes de imprimir' : 'Todo en orden'), h('ul.rev', {}, rev.map(r => h('li' + (r.grave ? '.grave' : ''), {}, r.i != null ? h('button', { onclick: () => irA(r.i) }, `Pág. ${r.i + 1}`) : null, ' ' + r.t)))),
    h('div.hojas', {}, hojas.map(x => h('figure', {}, h('div.marco', { style: { width: x.w * MM * esc + 'px', height: x.h * MM * esc + 'px' } }, (() => { const n = nodoHoja(x, 4); n.style.transform = `scale(${esc})`; if (x.tajo) n.append(h('i.tajo')); return n; })()), h('figcaption', {}, x.rotulo)))));
}

/* ---- inicio ---- */
function menuAgregar() {
  const cerrar = () => $$('details.menu[open]').forEach(d => { d.open = false; });
  document.addEventListener('pointerdown', ev => { $$('details.menu[open]').forEach(d => { if (!d.contains(ev.target)) d.open = false; }); });
  const it = (id, l, f) => $(id).append(...l.map(([k, n, ico]) => h('button', { onclick: () => { cerrar(); f(k); } }, ico || null, n)));
  it('#m-dibujo', Object.entries(NOMBRES_DIBUJOS).map(([k, n]) => [k, n, h('img', { src: recurso('dib:' + k).src, alt: '' })]), k => { const r = recurso('dib:' + k), [w, hh] = medidaInicial(r, .6); agregar(imagen(r.id, (doc.W - w) / 2, (doc.H - hh) / 2, w, hh, { ink: doc.inks[0].id })); });
  it('#m-forma', Object.entries(FORMAS), k => { const m = { cinta: [34, 10], rect: [60, 40], ondas: [80, 40], rasgado: [70, 60] }[k] || [60, 60], q = kf(); agregar(forma(k, (doc.W - m[0] * q) / 2, (doc.H - m[1] * q) / 2, m[0] * q, m[1] * q, { ink: doc.inks[doc.inks.length > 2 ? 2 : 0].id, op: k === 'cinta' ? .8 : 1 })); });
  it('#m-pagina', Object.entries(PLANTILLAS).map(([k, v]) => [k, v[0]]), k => nuevaPagina(k));
  $('#a-texto').onclick = () => { const q = kf(), e = texto('', 14 * q, doc.H * .35, doc.W - 28 * q, 40 * q, { size: Math.round(18 * q), ink: (doc.inks[1] || doc.inks[0]).id }); agregar(e); editarTexto(e.id); };
  $('#a-imagen').onclick = async () => sumarImagenes(await elegirArchivo('image/*', true));
  $('#a-ins').onclick = () => document.body.classList.toggle('ver-ins');
}
async function iniciar() {
  menuAgregar(); prepararMesa();
  $$('#vistas button').forEach(b => { b.onclick = () => ver(b.dataset.v); });
  $('#deshacer').onclick = deshacer; $('#rehacer').onclick = rehacer;
  $('#bajar').onclick = () => { cerrarTexto(); bajarArchivo(); }; $('#traer').onclick = traerArchivo; $('#estante').onclick = estanteria;
  $('#nombre').onchange = ev => { doc.name = ev.target.value.trim() || 'Sin título'; commit(); if (vista !== 'mesa') todo(); };
  $('#zmas').onclick = () => { ajustar = false; zoom = clamp(zoom * 1.2, .15, 5); dibujarPliego(); }; $('#zmenos').onclick = () => { ajustar = false; zoom = clamp(zoom / 1.2, .15, 5); dibujarPliego(); }; $('#zoomv').onclick = () => { ajustar = true; dibujarPliego(); };
  $('#ant').onclick = () => irA($$('.hoja').length === 1 && $('#mesa').clientWidth < 560 ? activa - 1 : Math.max(0, pliego * 2 - 2)); $('#sig').onclick = () => irA($('#mesa').clientWidth < 560 ? activa + 1 : Math.min(doc.pages.length - 1, pliego * 2 + 1));
  addEventListener('beforeunload', ev => { if (tGuardar || (!_db && hist.a.length)) { guardarYa(); ev.preventDefault(); } });
  addEventListener('afterprint', () => $('#impresion').replaceChildren());
  await Promise.all([abrirDB(), ...Object.keys(FUENTES).flatMap(f => [`400 12px '${f}'`, `700 12px '${f}'`, `italic 400 12px '${f}'`].map(x => document.fonts.load(x).catch(() => {})))]);
  let r = null; try { const u = localStorage.getItem('ultimo-fanzine'); if (u) r = await leerDoc(u); } catch {}
  if (r) abrir(r.doc, r.recursos); else { abrir(pilotoFuturos()); guardarYa(); }
  ver('mesa'); document.body.classList.add('listo');
}
iniciar();
