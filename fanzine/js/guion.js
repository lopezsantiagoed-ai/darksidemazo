'use strict';
/* Guion (la línea narrativa) y Consignas (el mazo). */
function dibujarGuion() {
  const total = piezas().length, listas = piezas().filter(p => p.status === 'listo').length;
  $('#v-guion').replaceChildren(
    h('header.cab', {}, h('h1', {}, doc.name), h('p', {}, total ? `${doc.chapters.length} capítulos, ${total} piezas, ${listas} ${listas === 1 ? 'lista' : 'listas'}. El orden de acá es la línea narrativa.` : 'Empezá por los capítulos y después sumá piezas: ensayos, poemas, recetas, fotos.')),
    h('div.caps', {}, doc.chapters.map((c, k) => {
      const col = colorTinta(c.ink), cl = luz(col) > .6;
      return h('section.cap', {}, h('header', { style: { background: col, color: cl ? '#1b1b1b' : '#fff' } },
        h('input', { id: 'cap' + k, value: c.name, 'aria-label': 'Nombre del capítulo', onchange: ev => { c.name = ev.target.value; commit(); } }),
        h('div.herr', {}, h('button', { 'aria-label': 'Mover antes', title: 'Mover antes', onclick: () => moverEn(doc.chapters, k, -1) }, '←'), h('button', { 'aria-label': 'Mover después', title: 'Mover después', onclick: () => moverEn(doc.chapters, k, 1) }, '→'),
          h('button', { title: 'Cambiar tinta', onclick: () => { const i = doc.inks.findIndex(t => t.id === c.ink); c.ink = doc.inks[(i + 1) % doc.inks.length].id; commit(); dibujarGuion(); } }, 'Tinta'),
          h('button', { title: 'Borrar capítulo', 'aria-label': 'Borrar capítulo', onclick: () => { doc.chapters.splice(k, 1); commit(); dibujarGuion(); aviso('Capítulo borrado. Podés deshacer.'); } }, '×'))),
      h('ol', {}, c.pieces.map((p, j) => {
        const pg = doc.pages.map((q, i) => q.piece === p.id || q.els.some(e => e.flow === p.id) ? i + 1 : 0).filter(Boolean);
        return h('li', {}, h('button.pza', { onclick: () => abrirPieza(p.id) }, h('b', {}, p.title || 'Sin título'), h('span', {}, [TIPOS[p.type], p.who, pg.length ? 'pág. ' + pg.join(', ') : 'sin página'].filter(Boolean).join(', ')), h('em.' + p.status, {}, ESTADOS[p.status])),
          h('div.herr', {}, h('button', { 'aria-label': 'Subir', onclick: () => moverEn(c.pieces, j, -1) }, '↑'), h('button', { 'aria-label': 'Bajar', onclick: () => moverEn(c.pieces, j, 1) }, '↓')));
      })),
      h('button.sumar', { onclick: () => { const p = pieza('ensayo', ''); c.pieces.push(p); commit(); dibujarGuion(); abrirPieza(p.id); } }, 'Sumar pieza'));
    }), h('button.sumarcap', { onclick: () => { doc.chapters.push(capitulo('Capítulo ' + (doc.chapters.length + 1), doc.inks[doc.chapters.length % doc.inks.length].id)); commit(); dibujarGuion(); } }, 'Sumar capítulo')));
}
function moverEn(l, i, d) { const j = i + d; if (j < 0 || j >= l.length) return; l.splice(j, 0, l.splice(i, 1)[0]); commit(); dibujarGuion(); }

function abrirPieza(id) {
  const p = buscarPieza(id), d = $('#dpieza'); if (!p) return;
  const antes = JSON.stringify(p), cuenta = h('span.ayuda');
  const contar = () => { const n = p.body.trim() ? p.body.trim().split(/\s+/).length : 0; cuenta.textContent = `${n} ${n === 1 ? 'palabra' : 'palabras'}`; };
  const op = (o, v) => Object.entries(o).map(([k, n]) => h('option', { value: k, selected: k === v }, n));
  const cierra = f => { d.dataset.listo = 1; d.close(); f && f(); };
  const T = (l, k, filas) => campo(l, h('textarea', { rows: filas, value: p[k], oninput: ev => { p[k] = ev.target.value; contar(); } }));
  d.replaceChildren(h('form', { method: 'dialog', onsubmit: ev => ev.preventDefault() },
    h('div.dos', {}, campo('Título', h('input', { value: p.title, oninput: ev => { p.title = ev.target.value; } })), campo('Quién la hace', h('input', { value: p.who, placeholder: 'Un nombre', oninput: ev => { p.who = ev.target.value; } })),
      campo('Tipo', h('select', { onchange: ev => { p.type = ev.target.value; } }, op(TIPOS, p.type))), campo('Estado', h('select', { onchange: ev => { p.status = ev.target.value; } }, op(ESTADOS, p.status)))),
    T('Texto', 'body', 14), h('p.ayuda', {}, cuenta, ' ', 'Usá *asteriscos* para cursiva y **dobles** para negrita.'), T('Notas del taller (no se imprimen)', 'notes', 4),
    h('div.botones', {}, h('button.fuerte', { onclick: () => cierra(() => aLaMesa(p)) }, cajasDe(id).length ? 'Ver en la mesa' : 'Armar páginas'), h('button', { onclick: () => cierra() }, 'Listo'), h('button.peligro', { onclick: () => { const c = capDePieza(id); c.pieces.splice(c.pieces.indexOf(p), 1); doc.pages.forEach(q => q.els.forEach(e => { if (e.flow === id) e.flow = null; })); cierra(); aviso('Pieza borrada. Podés deshacer.'); } }, 'Borrar pieza'))));
  contar(); delete d.dataset.listo;
  d.onclose = () => {
    const vivo = buscarPieza(id), resto = vivo ? encadenar(id) : '', cs = cajasDe(id);
    if (!vivo || JSON.stringify(vivo) !== antes) commit();
    if (vista === 'mesa' || vista === 'guion') todo();
    if (resto && cs.length) aviso(`"${p.title}" no entra completo en sus páginas.`, 9000, ['Sumar páginas', () => aLaMesa(p)]);
  };
  d.showModal();
}
/* Lleva una pieza a páginas: crea las que falten hasta que entre todo el texto */
function aLaMesa(p) {
  const ch = capDePieza(p.id), chId = ch && ch.id; let cs = cajasDe(p.id);
  if (!cs.length) {
    let d = -1; const orden = piezas().map(x => x.id), k = orden.indexOf(p.id);
    doc.pages.forEach((q, i) => { const j = orden.indexOf(q.piece); if (j >= 0 && j < k) d = i; else if (j < 0 && q.ch && q.ch === chId && d < i && !doc.pages.slice(i).some(z => { const y = orden.indexOf(z.piece); return y >= 0 && y < k; })) { if (d < 0 || doc.pages[d].ch !== chId || i === d + 1) d = i; } });
    if (d < 0) d = Math.max(0, doc.pages.length - 2);
    d = Math.min(d, Math.max(0, doc.pages.length - 2));
    doc.pages.splice(d + 1, 0, desdePlantilla(PLANTILLA_DE[p.type], p, chId)); cs = cajasDe(p.id);
  }
  let resto = encadenar(p.id), n = 0;
  while (resto && n++ < 80 && cs.length) {
    const u = cajasDe(p.id).pop(), q = desdePlantilla('sigue', p, chId);
    Object.assign(q.els[0], { font: u.e.font, size: u.e.size, lead: u.e.lead, cols: u.e.cols, ink: u.e.ink === 'papel' ? 't2' : u.e.ink });
    if (!tinta(q.els[0].ink)) q.els[0].ink = doc.inks[0].id;
    doc.pages.splice(doc.pages.indexOf(u.p) + 1, 0, q); const r2 = encadenar(p.id);
    if (r2.length >= resto.length) break; resto = r2;
  }
  commit(); dibujarTira(); const f = cajasDe(p.id)[0], i = f ? doc.pages.indexOf(f.p) : doc.pages.findIndex(q => q.piece === p.id);
  irA(Math.max(0, i)); if (vista === 'mesa') todo();
}

/* ---- consignas ---- */
const mano = { e: 0, q: 0, f: 0, g: 0, fijo: {} };
function sacar() {
  const d = doc.deck, R = n => Math.floor(Math.random() * n);
  if (!mano.fijo.e) mano.e = R(d.ejes.length); mano.e %= d.ejes.length;
  mano.q = R(d.ejes[mano.e].q.length); if (!mano.fijo.f) mano.f = R(d.formas.length); if (!mano.fijo.g) mano.g = R(d.gestos.length);
}
function dibujarConsignas() {
  const d = doc.deck, e = d.ejes[mano.e % d.ejes.length], f = d.formas[mano.f % d.formas.length], g = d.gestos[mano.g % d.gestos.length], q = e.q[mano.q % e.q.length];
  const fijar = (k, n) => h('button.fijo', { 'aria-pressed': String(!!mano.fijo[k]), onclick: () => { mano.fijo[k] = !mano.fijo[k]; dibujarConsignas(); } }, mano.fijo[k] ? n + ' fija' : 'Fijar ' + n.toLowerCase());
  const cap = h('select', { id: 'capcons', 'aria-label': 'Capítulo donde guardarla' }, doc.chapters.map((c, i) => h('option', { value: c.id, selected: i === doc.chapters.length - 1 }, c.name)));
  $('#v-consignas').replaceChildren(
    h('div.juego', {}, h('header.cab', {}, h('h1', {}, 'Consignas para ' + doc.name.toLowerCase()), h('p', {}, 'Cada carta cruza una dimensión, una forma y un gesto. Saquen una cada uno, o la misma para los dos.')),
      h('article.carta', {}, h('div.dim', { style: { background: colorTinta(doc.inks[mano.e % doc.inks.length].id), color: luz(colorTinta(doc.inks[mano.e % doc.inks.length].id)) > .6 ? '#1b1b1b' : '#fff' } }, h('small', {}, 'La dimensión de'), h('strong', {}, e.n.toLowerCase().replace(/^el /, 'el '))),
        h('p.preg', {}, q), h('p', {}, h('b', {}, f.n + '. '), f.regla), h('p.gesto', {}, g)),
      h('div.botones', {}, h('button.fuerte', { onclick: () => { sacar(); dibujarConsignas(); } }, 'Sacar otra'), fijar('e', 'Dimensión'), fijar('f', 'Forma'), fijar('g', 'Gesto')),
      h('div.botones', {}, doc.chapters.length ? cap : null, h('button', { onclick: () => {
        if (!doc.chapters.length) doc.chapters.push(capitulo('Capítulo 1', doc.inks[0].id));
        const c = doc.chapters.find(x => x.id === cap.value) || doc.chapters[doc.chapters.length - 1];
        const n = pieza('consigna', `${e.n}: ${f.n.toLowerCase()}`, { status: 'borrador', body: `${q}\n\n${f.n}. ${f.regla}\n\n${g}` }); c.pieces.push(n); commit(); aviso(`Guardada en "${c.name}".`, 6000, ['Armar su página', () => aLaMesa(n)]);
      } }, 'Guardar en el guion'))),
    h('section.mazo', {}, h('h2', {}, 'El mazo'), h('p.ayuda', {}, 'Una pregunta por línea. Es de ustedes: cámbienlo todo.'),
      d.ejes.map((x, i) => h('div.eje', {}, h('input', { id: 'eje' + i, value: x.n, 'aria-label': 'Nombre de la dimensión', onchange: ev => { x.n = ev.target.value; commit(); dibujarConsignas(); } }),
        h('textarea', { id: 'ejeq' + i, rows: 4, 'aria-label': 'Preguntas de ' + x.n, value: x.q.join('\n'), onchange: ev => { const l = ev.target.value.split('\n').map(s => s.trim()).filter(Boolean); if (l.length) x.q = l; commit(); dibujarConsignas(); } }),
        d.ejes.length > 1 ? h('button.chico', { onclick: () => { d.ejes.splice(i, 1); mano.e = 0; commit(); dibujarConsignas(); } }, 'Quitar') : null)),
      h('button', { onclick: () => { d.ejes.push({ n: 'Nueva dimensión', q: ['¿Qué pregunta abre?'] }); commit(); dibujarConsignas(); } }, 'Sumar dimensión'),
      campo('Gestos', h('textarea', { rows: 9, value: d.gestos.join('\n'), onchange: ev => { const l = ev.target.value.split('\n').map(s => s.trim()).filter(Boolean); if (l.length) d.gestos = l; commit(); dibujarConsignas(); } }))));
}
