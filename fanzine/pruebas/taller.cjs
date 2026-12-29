// node pruebas/taller.cjs: recorre el taller en un navegador (necesita playwright)
const { chromium } = require('playwright'), assert = require('assert'), fs = require('fs'), path = require('path'), os = require('os');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const menu = async (p, id) => { await p.click('#barra .menu summary'); await p.click(id); };
const PRUEBAS = {
  async mesa(p) {
    await p.evaluate(() => irA(5));
    const d0 = await p.evaluate(() => { const e = doc.pages[5].els[0]; return { id: e.id, x: e.x }; });
    const b = await p.locator(`.hoja [data-el="${d0.id}"]`).boundingBox();
    await p.mouse.move(b.x + 40, b.y + b.height - 15); await p.mouse.down(); await p.mouse.move(b.x + 100, b.y + b.height + 30, { steps: 5 }); await p.mouse.up();
    const x1 = await p.evaluate(id => buscarEl(id).e.x, d0.id); assert(x1 > d0.x + 5, 'arrastrar mueve');
    const se = await p.locator('.sel .se').boundingBox(), w0 = await p.evaluate(id => buscarEl(id).e.w, d0.id);
    await p.mouse.move(se.x + 5, se.y + 5); await p.mouse.down(); await p.mouse.move(se.x - 50, se.y + 20, { steps: 4 }); await p.mouse.up();
    assert(await p.evaluate(id => buscarEl(id).e.w, d0.id) < w0, 'redimensionar');
    await p.keyboard.press('Control+z'); await p.keyboard.press('Control+z');
    assert.equal(await p.evaluate(id => buscarEl(id).e.x, d0.id), d0.x, 'deshacer vuelve');
    await p.locator(`.hoja [data-el="${d0.id}"]`).dblclick(); await p.keyboard.press('Control+a'); await p.keyboard.type('Otro *título*'); await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(id => buscarEl(id).e.t, d0.id), 'Otro *título*'); assert.equal(await p.locator(`.hoja [data-el="${d0.id}"] i`).textContent(), 'título');
    await p.click('#a-texto'); await p.keyboard.type('línea uno'); await p.keyboard.press('Enter'); await p.keyboard.type('línea dos'); await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(() => elegidos()[0].e.t), 'línea uno\nlínea dos');
    const n = await p.evaluate(() => doc.pages[activa].els.length); await p.locator('#mesa').click({ position: { x: 5, y: 5 } }); await p.evaluate(() => { sel = [doc.pages[activa].els.at(-1).id]; dibujarSel(); inspector(); document.activeElement.blur(); }); await p.keyboard.press('Delete');
    assert.equal(await p.evaluate(() => doc.pages[activa].els.length), n - 1, 'borrar');
    const cant = await p.evaluate(() => doc.pages.length); await p.click('#t-pagina summary'); await p.click('#m-pagina button:has-text("Collage")');
    assert.equal(await p.evaluate(() => doc.pages.length), cant + 1);
  },
  async guion(p) {
    const largo = Array.from({ length: 1400 }, (_, i) => 'palabra' + i).join(' ');
    await p.click('#vistas [data-v=guion]'); await p.click('.pza:has-text("El recuerdo")');
    await p.locator('#dpieza textarea').first().fill(largo); await p.click('#dpieza button:has-text("Listo")');
    await p.click('#aviso button');
    const r = await p.evaluate(() => { const pz = piezas()[0], cs = cajasDe(pz.id); return { junto: cs.map(c => c.e.t).join(' ').replace(/\s+/g, ' '), body: pz.body, n: cs.length, desb: cs.some(c => desborda(c.e)), idx: cs.map(c => doc.pages.indexOf(c.p)) }; });
    assert.equal(r.junto, r.body, 'no se pierde ni se repite texto'); assert(r.n > 2 && !r.desb); assert.deepEqual(r.idx, r.idx.map((_, i) => r.idx[0] + i), 'páginas seguidas');
    // pieza sin páginas: se ubica dentro de su capítulo
    const o = await p.evaluate(() => { const pz = piezas().find(x => x.title === 'Insumos'); aLaMesa(pz); const i = doc.pages.findIndex(q => q.piece === pz.id); return [i, doc.pages.findIndex(q => q.piece === piezas().find(x => x.title === 'La cámara').id), doc.pages.findIndex(q => q.ch === doc.chapters[2].id)]; });
    assert(o[0] > o[1] && o[0] < o[2], 'orden narrativo ' + o);
    await p.click('#vistas [data-v=consignas]'); await p.click('text=Sacar otra'); await p.click('text=Guardar en el guion');
    assert(await p.evaluate(() => doc.chapters[2].pieces.at(-1).type === 'consigna'));
  },
  async imagenes(p) {
    await p.evaluate(() => irA(6));
    const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 400; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 600, 0); g.addColorStop(0, '#103'); g.addColorStop(1, '#fd8'); x.fillStyle = g; x.fillRect(0, 0, 600, 400); return c.toDataURL('image/jpeg').split(',')[1]; });
    const f = path.join(os.tmpdir(), 'prueba-fanzine.jpg'); fs.writeFileSync(f, Buffer.from(png, 'base64'));
    await p.evaluate(() => { sel = []; }); await p.click('#a-imagen'); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#pk-subir')]); await fc.setFiles(f);
    await p.waitForFunction(() => elegidos()[0]?.e.asset?.startsWith('r'));
    await p.click('text=Cortar con tijera'); await p.click('#tj-oval'); await p.click('#recortar'); assert(await p.evaluate(() => !!elegidos()[0].e.cut));
    await p.click('.trato[title*=puntos]'); await p.evaluate(() => esperarImagenes(document));
    const antes = await p.evaluate(async () => { await guardarYa(); return JSON.stringify(doc); });
    await p.reload(); await p.waitForSelector('body.listo'); assert.equal(await p.evaluate(() => JSON.stringify(doc)), antes, 'sobrevive a recargar'); assert.equal(await p.evaluate(() => Object.keys(recursos).length), 1);
    const [dl] = await Promise.all([p.waitForEvent('download'), menu(p, '#bajar')]); const arch = path.join(os.tmpdir(), dl.suggestedFilename()); await dl.saveAs(arch); assert(arch.endsWith('futuros-posibles.fanzine'));
    assert(await p.evaluate(t => { const s = sanear(JSON.parse(t)); return JSON.stringify(s.doc) === JSON.stringify(doc); }, fs.readFileSync(arch, 'utf8')), 'ida y vuelta por archivo');
    // la otra persona cambia una pieza y suma una página
    const j = JSON.parse(fs.readFileSync(arch, 'utf8')); j.doc.chapters[0].pieces[0].body = 'Texto de mi amigo'; j.doc.pages.splice(3, 0, { id: 'nueva1', els: [] }); j.doc.pages[5].els[0].font = "x'};</style>"; fs.writeFileSync(arch, JSON.stringify(j));
    const [f2] = await Promise.all([p.waitForEvent('filechooser'), menu(p, '#traer')]); await f2.setFiles(arch); await p.click('text=Sumar lo marcado');
    const r = await p.evaluate(() => [piezas()[0].body, doc.pages[3].id, doc.pages.length, cajasDe(piezas()[0].id)[0].e.t]); assert.deepEqual(r, ['Texto de mi amigo', 'nueva1', 29, 'Texto de mi amigo']);
  },
  async imprenta(p) {
    const salida = process.env.SALIDA || os.tmpdir(); await p.evaluate(() => { window.print = () => { window.listoPDF = true; }; });
    for (const [n, o] of [['cuadernillo', {}], ['tapa', { modo: 'tapa', marcas: true }], ['tintas', { modo: 'paginas', tintas: 'separadas', marcas: true }]]) {
      await p.evaluate(async o => { window.listoPDF = false; ver('imprenta'); Object.assign(imp, o); await imprimir(); }, o); await p.waitForFunction(() => window.listoPDF, null, { timeout: 120000 });
      await p.pdf({ path: path.join(salida, n + '.pdf'), preferCSSPageSize: true, printBackground: true });
      const q = fs.readFileSync(path.join(salida, n + '.pdf'), 'latin1'), hojas = (q.match(/\/Type\s*\/Page\b/g) || []).length, box = q.match(/\/MediaBox\s*\[([^\]]+)\]/)[1].trim().split(/\s+/).map(Number);
      const esp = n === 'cuadernillo' ? [14, 297, 210] : n === 'tapa' ? [1, 316, 230] : [84, 168, 230]; assert.equal(hojas, esp[0], n + ' hojas'); assert(Math.abs(box[2] - esp[1] * 72 / 25.4) < 1.5 && Math.abs(box[3] - esp[2] * 72 / 25.4) < 1.5, 'tamaño ' + box);
    }
  },
  async formatos(p) {
    assert.deepEqual(await p.evaluate(() => revisar().filter(r => r.grave)), [], 'el piloto arranca sin errores graves');
    for (const f of ['mini', 'a6', 'media', 'cuadrado']) {
      await menu(p, '#estante'); await p.waitForSelector('#destante[open]'); if (!await p.locator('#cfmt').isVisible()) await p.click('text=Copiar el abierto en otro formato'); await p.selectOption('#cfmt', f); await p.click('text=Hacer la copia'); await p.waitForFunction(f => doc.size === f, f);
      const r = await p.evaluate(() => { ver('imprenta'); const h = armarHojas(); return h.every(x => x.items.every(i => i.x >= 0 && i.y >= 0 && i.x + doc.W <= x.w + .01 && i.y + doc.H <= x.h + .01)) && h.length; }); assert.equal(r, f === 'mini' ? 4 : 14, f);
    }
    await menu(p, '#nuevo'); await p.fill('#nnom', 'Otro zine'); await p.click('#dnuevo .estilo:has-text("Fotocopia")'); await p.click('text=Empezar'); await p.waitForFunction(() => doc.name === 'Otro zine' && doc.pages.length === 8);
    // cada tipo de pieza arma su página sin perder texto
    const r = await p.evaluate(() => { const t = 'hola mundo '.repeat(500).trim(); return Object.keys(TIPOS).map(k => { const z = pieza(k, k, { body: t }); doc.chapters[0].pieces.push(z); aLaMesa(z); const c = cajasDe(z.id); return [k, !c.length || c.map(x => x.e.t).join(' ') === t, doc.pages.some(q => q.piece === z.id)]; }); });
    assert(r.every(x => x[1] && x[2]), JSON.stringify(r));
    await menu(p, '#estante'); await p.click('.lomo-zine:has-text("Futuros posibles") >> nth=0'); await p.waitForFunction(() => doc.pages.length === 28);
  },
  async tapa(p) {
    await p.evaluate(() => { doc.pages[0].fondo = doc.pages.at(-1).fondo = null; doc.pages[0].els = []; commit(); irA(0); });
    // una imagen para cada una
    await p.click('#inspector .fuerte:has-text("Elegir imagen")'); await p.click('.ficha[title=Ojo]'); assert.deepEqual(await p.evaluate(() => [doc.pages[0].fondo.asset, doc.pages.at(-1).fondo]), ['dib:ojo', null]);
    // la misma, extendida
    await p.click('text=Una imagen que las une'); await p.waitForTimeout(1200);
    const g = await p.evaluate(() => ({ t: doc.pages[0].fondo, c: doc.pages.at(-1).fondo, W: doc.W, hojas: $$('.hoja').map(x => +x.dataset.i), n: doc.pages.length }));
    assert.equal(g.t.x + g.W, g.c.x, 'la imagen sigue justo en el lomo'); assert.equal(g.t.w, g.c.w); assert.deepEqual(g.hojas, [g.n - 1, 0], 'desplegada: contratapa y tapa');
    await p.click('.trato[title*=contraste]'); assert(await p.evaluate(() => doc.pages.at(-1).fondo.mode === 'umbral' && doc.pages[0].fondo.mode === 'umbral'), 'se editan juntas');
    // en el cuadernillo caen en la misma cara, una al lado de la otra
    assert.deepEqual(await p.evaluate(() => { imp.modo = 'cuadernillo'; return armarHojas()[0].items.map(i => i.i); }), [g.n - 1, 0]);
    assert(await p.evaluate(() => JSON.stringify(sanear(JSON.parse(empaquetar())).doc) === JSON.stringify(doc)), 'el fondo viaja en el archivo');
    await p.click('text=Una para cada una'); assert(await p.evaluate(() => !doc.pages[0].fondo.par && doc.pages[0].fondo.w === doc.W + 6));
    // tijera como herramienta: elegir, cortar y queda en la página; después aparece en la caja de recortes
    await p.evaluate(() => irA(1)); await p.click('#a-tijera'); await p.click('.ficha[title=Flor]'); await p.click('#tj-oval'); await p.click('#recortar'); assert(await p.evaluate(() => !!elegidos()[0].e.cut));
    await p.click('#a-imagen'); assert.equal(await p.locator('#dimagen h3').first().textContent(), 'Caja de recortes'); await p.locator('.ficha').first().click(); assert.equal(await p.evaluate(() => doc.pages[1].els.filter(e => e.cut).length), 2);
    // fondo desde una imagen de la página
    await p.click('text=Usar de fondo'); assert.equal(await p.evaluate(() => doc.pages[1].fondo.asset), 'dib:flor');
  },
  async estilo(p) {
    assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'oscuro', 'oscuro por defecto'); await menu(p, '#tema'); await p.reload(); await p.waitForSelector('body.listo'); assert.equal(await p.evaluate(() => document.documentElement.dataset.tema), 'claro', 'recuerda el modo');
    // un fanzine guardado con la versión anterior, sin fondos ni estilos, se abre igual
    assert(await p.evaluate(async () => { const v = copia(doc); v.id = 'viejo'; delete v.estilo; v.pages.forEach(q => { delete q.fondo; q.els.forEach(e => delete e.tam); }); await db('docs', s => s.put({ id: v.id, name: v.name, updated: 1, doc: v }), 'readwrite'); const r = (await leerDoc('viejo')).doc; await borrarDoc('viejo'); return r.pages.length === v.pages.length && r.pages.every((q, i) => q.fondo === null && q.els.length === v.pages[i].els.length) && r.pages[0].els.at(-1).t === v.pages[0].els.at(-1).t; }), 'abre fanzines viejos');
    const t0 = await p.evaluate(() => doc.pages[0].els.at(-1).size);
    for (const n of ['Cuaderno', 'Revista', 'Fotocopia', 'Poemario', 'Serigrafía']) { await p.click(`.estilo:has-text("${n}")`); assert.deepEqual(await p.evaluate(() => doc.pages.flatMap(q => q.els).filter(e => e.type === 'text' && e.t && !e.ransom && !e.flow && desborda(e)).map(e => e.t)), [], n + ' no desborda títulos'); }
    assert.equal(await p.evaluate(() => doc.pages[0].els.at(-1).size), t0, 'volver a un estilo recupera el tamaño');
    await p.click('.paleta:has-text("Colodión")'); assert.equal(await p.evaluate(() => doc.inks[1].hex), '#3b2a20'); await p.click('#deshacer'); assert.equal(await p.evaluate(() => doc.inks[1].hex), '#3255a4');
    const pal = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 90; const x = c.getContext('2d'); [['#e02030', 0], ['#101830', 30], ['#20b0a0', 60]].forEach(([f, y]) => { x.fillStyle = f; x.fillRect(0, y, 90, 30); }); return paletaDe({ id: 'z', src: c.toDataURL(), name: 'z' }); }); assert(parseInt(pal[1].slice(1, 3), 16) < 40 && pal.every(c => /^#[0-9a-f]{6}$/.test(c)) && new Set(pal).size === 3, pal.join());
  },
  async celular(p) {
    await p.setViewportSize({ width: 390, height: 800 });
    for (const v of ['guion', 'consignas', 'imprenta', 'mesa']) { await p.click(`#vistas [data-v=${v}]`); await p.waitForTimeout(200); const w = await p.evaluate(v => { const s = document.getElementById('v-' + v); return s.scrollWidth - s.clientWidth; }, v); assert(w <= 1, v + ' desborda ' + w); if (process.env.SALIDA) await p.screenshot({ path: path.join(process.env.SALIDA, 'cel-' + v + '.png') }); }
  },
};
(async () => {
  const b = await chromium.launch(), solo = process.argv[2]; let mal = 0;
  await Promise.all(Object.entries(PRUEBAS).filter(([n]) => !solo || n === solo).map(async ([n, f]) => {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(30000); p.on('pageerror', e => errs.push(e.message));
    try { await p.goto(url); await p.waitForSelector('body.listo'); await f(p); assert.deepEqual(errs, []); console.log(n + ': bien'); } catch (e) { mal++; console.log(n + ': MAL', e.message, errs); }
  }));
  await b.close(); process.exit(mal ? 1 : 0);
})();
