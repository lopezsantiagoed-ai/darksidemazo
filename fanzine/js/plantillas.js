'use strict';
/* Plantillas de página, mazo de consignas y el piloto "Futuros posibles". */
function mazoInicial() {
  return {
    ejes: [
      ['El deseo', '¿Qué querés tanto que te da vergüenza decirlo en voz alta?', '¿Qué deseo de tu infancia sigue sin cumplirse y todavía vale?', '¿Qué pedirías si supieras que alguien ya está trabajando para dártelo?'],
      ['La fantasía', '¿Qué objeto imposible vendería el kiosco de tu cuadra en 2060?', '¿Qué ley absurda haría más amable tu ciudad?', '¿Con qué animal extinto compartirías el colectivo?'],
      ['La imaginación', 'Describí un martes cualquiera dentro de cuarenta años. ¿Qué ruido hay?', '¿Qué palabra falta inventar para lo que nos está pasando?', '¿Cómo se ve tu casa cuando ya no es tuya?'],
      ['El amor', '¿Qué gesto de cuidado querés que sobreviva a todas las tecnologías?', 'Escribile a alguien que todavía no nació y ya querés.', '¿Quién te enseñó a querer así, y a quién se lo vas a pasar?'],
      ['El sueño', 'Anotá el último sueño que recuerdes y dale un final despierto.', '¿Qué soñaría una máquina del tiempo cuando nadie la usa?', '¿Qué lugar existe solamente cuando dormís?'],
      ['Las pasiones', '¿Qué harías todos los días aunque nadie lo viera?', '¿Qué saben tus manos que vos no podés explicar?', '¿Por qué cosa perdiste el sueño y volverías a perderlo?'],
    ].map(([n, ...q]) => ({ n, q })),
    formas: [
      ['Cuento sobre el oficio', 'cuento', 'Contalo desde las manos de alguien que hace bien una cosa.'],
      ['Poema', 'poema', 'Doce versos o menos. Uno tiene que empezar con "Es urgente".'],
      ['Receta', 'receta', 'Con ingredientes, cantidades, tiempo de reposo y para quién es.'],
      ['Carta', 'ensayo', 'Poné fecha del futuro y una dirección que exista hoy.'],
      ['Foto', 'foto', 'Una sola toma, con luz del día, y un epígrafe de una línea.'],
      ['Recorte', 'recorte', 'Tres recortes de una misma revista. No vale agregar texto propio.'],
      ['Serigrafía', 'serigrafia', 'Dos tintas y una forma que se entienda a tres metros.'],
      ['Instructivo', 'manual', 'Pasos numerados para que otra persona pueda repetirlo.'],
    ].map(([n, type, regla]) => ({ n, type, regla })),
    gestos: ['Hacelo con alguien al lado.', 'Que aparezca una persona que hace mucho no ves.', 'Empezá por el final.', 'Incluí un olor.', 'Preguntale a alguien mayor que vos y usá su respuesta textual.', 'Tiene que pasar en una vereda de tu barrio.', 'Terminalo en veinte minutos y no lo corrijas.', 'Dejá un espacio para que lo complete quien lee.', 'Cambialo de mano: la segunda mitad la hace tu amigo.'],
  };
}

/* Cada plantilla devuelve los elementos para el formato abierto; pz es opcional */
const kf = () => Math.min(doc.W / 148, doc.H / 210);
const PLANTILLAS = {
  blanco: ['En blanco', () => []],
  ensayo: ['Ensayo', (W, H, k, pz) => [
    texto(pz ? pz.title : '', 14 * k, 16 * k, W - 28 * k, 34 * k, { font: 'Abril Fatface', size: 30 * k, lead: 1.02, va: 'bottom', ph: 'Título' }),
    texto('', 14 * k, 58 * k, W - 28 * k, H - 76 * k, { size: Math.max(7.5, 11 * k), lead: 1.42, flow: pz ? pz.id : null, ph: 'Acá va el ensayo. Se escribe en el Guion.' })]],
  sigue: ['Texto corrido', (W, H, k, pz) => [
    texto('', 14 * k, 16 * k, W - 28 * k, H - 34 * k, { size: Math.max(7.5, 11 * k), lead: 1.42, flow: pz ? pz.id : null, ph: 'Sigue el texto' })]],
  poema: ['Poema', (W, H, k, pz) => [
    forma('circ', W * .42, -14 * k, W * .74, W * .74, { ink: 't3', fill: 'lleno' }),
    texto(pz ? pz.title : '', 16 * k, 30 * k, W - 40 * k, 18 * k, { font: 'EB Garamond', ital: true, size: 20 * k, va: 'bottom', ph: 'Título del poema' }),
    texto('', 16 * k, 56 * k, W - 32 * k, H - 76 * k, { size: Math.max(8, 13 * k), lead: 1.5, flow: pz ? pz.id : null, ph: 'Un verso por línea' })]],
  receta: ['Receta', (W, H, k, pz) => [
    forma('rect', -3, -3, W + 6, 70 * k, { ink: 't1', fill: 'lleno' }),
    texto(pz ? pz.title : '', 12 * k, 12 * k, W - 24 * k, 48 * k, { font: 'Anton', size: 34 * k, lead: 1.08, va: 'bottom', ph: 'Nombre de la receta' }),
    imagen(null, W - 58 * k, 76 * k, 46 * k, 58 * k, { ph: 'Foto o dibujo' }),
    texto('', 12 * k, 78 * k, W - 78 * k, H - 96 * k, { font: 'Courier Prime', size: Math.max(7, 9.5 * k), lead: 1.4, flow: pz ? pz.id : null, ph: 'Ingredientes, cantidades y pasos' })]],
  manual: ['Manual', (W, H, k, pz) => [
    texto(pz ? pz.title : '', 12 * k, 12 * k, W - 24 * k, 26 * k, { font: 'Work Sans', bold: true, size: 21 * k, lead: 1.1, ph: 'Título de la sección' }),
    forma('rect', 12 * k, 41 * k, W - 24 * k, .7, { ink: 't2' }),
    imagen(null, 12 * k, 47 * k, W - 24 * k, 62 * k, { ph: 'Diagrama o foto del paso' }),
    texto('', 12 * k, 116 * k, W - 24 * k, H - 132 * k, { font: 'Work Sans', size: Math.max(7, 8.8 * k), lead: 1.45, cols: 2, flow: pz ? pz.id : null, ph: 'Instrucciones en dos columnas' })]],
  foto: ['Foto a sangre', (W, H, k, pz) => [
    imagen(null, -3, -3, W + 6, H + 6, { ph: 'Foto a página completa', blend: 'normal' }),
    texto(pz ? pz.title : '', 10 * k, H - 24 * k, 70 * k, 12 * k, { font: 'Courier Prime', size: Math.max(7, 9 * k), bg: 'papel', blend: 'normal', va: 'center', ph: 'Epígrafe' })]],
  collage: ['Collage', (W, H, k) => [
    forma('circ', W * .08, H * .1, W * .8, W * .8, { ink: 't3', fill: 'puntos' }),
    imagen(null, 14 * k, 24 * k, 70 * k, 88 * k, { rot: -5, ph: 'Recorte', blend: 'normal' }),
    imagen(null, 66 * k, 92 * k, 66 * k, 74 * k, { rot: 6, ph: 'Recorte', blend: 'normal' }),
    forma('cinta', 38 * k, 19 * k, 30 * k, 9 * k, { ink: 't1', rot: -8, op: .7 }),
    texto('', 14 * k, H - 38 * k, W - 28 * k, 24 * k, { font: 'Abril Fatface', size: 26 * k, ransom: true, ph: 'Título recortado' })]],
  consigna: ['Consigna', (W, H, k, pz) => [
    forma('rasgado', 9 * k, 14 * k, W - 18 * k, H * .5, { ink: 't3', blend: 'multiply', rot: -1.5 }),
    texto('', 20 * k, 26 * k, W - 40 * k, H * .5 - 26 * k, { font: 'Courier Prime', size: Math.max(8, 13 * k), lead: 1.35, va: 'center', flow: pz ? pz.id : null, ph: 'Texto de la consigna' }),
    texto('Tu respuesta:', 14 * k, H * .5 + 24 * k, 60 * k, 12 * k, { font: 'Reenie Beanie', size: 20 * k }),
    ...Array.from({ length: 6 }, (_, i) => forma('rect', 14 * k, H * .5 + (44 + i * 9) * k, W - 28 * k, .3, { ink: 't2' }))]],
  apertura: ['Apertura de capítulo', (W, H, k) => [
    imagen('dib:reloj', W * .12, H * .1, W * .95, W * .95, { ink: 't1', cell: 1.8 }),
    texto('Capítulo', 12 * k, H - 66 * k, W - 24 * k, 54 * k, { font: 'Anton', size: 64 * k, lead: 1, va: 'bottom', ph: 'Capítulo' })]],
};
const PLANTILLA_DE = { ensayo: 'ensayo', cuento: 'ensayo', poema: 'poema', receta: 'receta', manual: 'manual', foto: 'foto', ilustracion: 'foto', serigrafia: 'foto', recorte: 'collage', consigna: 'consigna' };
const desdePlantilla = (n, pz, ch) => pagina(PLANTILLAS[n][1](doc.W, doc.H, kf(), pz), { piece: pz ? pz.id : null, ch: ch || null });

const URGENTE = `En respuesta a las incertidumbres, a la falta de esperanza por el futuro.

Es urgente recordar nuestro pasado
Es urgente soñar nuestro futuro
Es urgente habitar nuestro presente
Y por sobre todas estas cosas
Es urgente
Muy urgente
El encuentro con el prójimo

Por eso nos juntamos a soñar, futuros posibles.`;

/* Arma el fanzine piloto. Deja `doc` apuntando a él. */
function pilotoFuturos() {
  doc = docNuevo('Futuros posibles', 'a5', [0, 1, 2]);
  const W = 148, H = 210, k = 1;
  const recuerdo = pieza('ensayo', 'El recuerdo');
  const inocencia = pieza('receta', 'Inocencia', { status: 'borrador', body: `Helado de jazmín chino

Cuándo: las últimas dos semanas de septiembre, cuando florecen los jazmines chinos. Es primavera en Buenos Aires.`, notes: 'Falta: ingredientes, cantidades, pasos y para cuántas personas.\n\nAntes de imprimir: confirmar la especie exacta y que esa flor sea comestible. "Jazmín chino" nombra a más de una planta y la que se usa tradicionalmente en cocina es Jasminum sambac.' });
  const encuentro = pieza('ensayo', 'El encuentro');
  const secciones = ['Introducción', 'Historia del colodión húmedo', 'Cómo funciona', 'La cámara', 'Insumos', 'Conseguir los químicos en la Argentina', 'Recetas', 'El procedimiento', 'Placas secas de gelatina', 'Del negativo al positivo', 'Seguridad y residuos'];
  const manual = secciones.map(t => pieza('manual', t));
  manual[10].notes = 'Conviene escribir esta sección primero y ponerla antes de las recetas: el proceso usa éter, nitrato de plata y, según el fijador, cianuro. Que la revise alguien que lo practique.';
  const urgente = pieza('poema', 'Es urgente', { status: 'listo', body: URGENTE });
  const sueno = pieza('ensayo', 'El sueño', { notes: 'Cierra la simetría del fanzine: cada capítulo tiene un ensayo y un instructivo. Recuerdo y recetas, encuentro y manual, sueño y consignas.' });
  const ej = doc.deck.ejes;
  const consignas = ej.map((e, i) => pieza('consigna', 'Consigna: ' + e.n, { status: 'borrador', body: e.q[[0, 0, 0, 1, 0, 1][i]], notes: 'Pregunta propuesta por el taller. Cambiala por la de ustedes.' }));
  const [c1, c2, c3] = doc.chapters = [capitulo('Pasado', 't1', [recuerdo, inocencia]), capitulo('Presente', 't2', [encuentro, ...manual]), capitulo('Futuro', 't3', [urgente, sueno, ...consignas])];
  const P = doc.pages;
  const T = texto, I = imagen, S = forma;
  const folio = (n, izq) => T(String(n), izq ? 14 : W - 34, H - 14, 20, 7, { font: 'Courier Prime', size: 8, align: izq ? 'left' : 'right' });
  const add = (els, o) => P.push(pagina(els, o));

  // 1 tapa
  add([
    S('circ', 26, 50, 142, 142, { ink: 't3' }),
    I('dib:jazmin', -36, 44, 147, 172, { ink: 't1', cell: 1.5, ang: 15 }),
    I('dib:encuentro', -3, 108, 154, 112.4, { ink: 't2', cell: 1.2, ang: 75 }),
    T('Futuros\nposibles', 8, 5, 134, 90, { font: 'Anton', size: 108, lead: 1.13, track: -.01 }),
  ]);
  // 2 retiro de tapa
  add([
    T('Tres tintas para tres tiempos.', 14, 26, 112, 34, { font: 'Abril Fatface', size: 25, lead: 1.1, ink: 'papel', blend: 'normal' }),
    T('El rosa es lo que pasó.\nEl azul es lo que pasa.\nEl amarillo es lo que puede pasar.\n\nDonde se pisan, aparece un color nuevo.', 14, 66, 100, 44, { size: 13, lead: 1.4, ink: 'papel', blend: 'normal' }),
    S('circ', 14, 124, 44, 44, { ink: 't1', blend: 'normal' }), S('circ', 84, 124, 44, 44, { ink: 't3', blend: 'normal' }), S('circ', 49, 124, 44, 44, { ink: 'papel', blend: 'normal', fill: 'contorno' }),
    T('', 14, 180, 118, 18, { font: 'Courier Prime', size: 8.5, ink: 'papel', blend: 'normal', va: 'bottom', ph: 'Créditos: nombres, lugar, fecha, tirada' }),
  ], { bg: 't2' });
  // 3 índice
  add([
    I('dib:flor', 82, 128, 84, 84, { ink: 't1', cell: 1.3 }),
    ...[['Pasado', 't1', 'El recuerdo\nRecetas de helados para recordar'], ['Presente', 't2', 'El encuentro\nManual para construir y operar una máquina del tiempo'], ['Futuro', 't3', 'Es urgente\nEl sueño\nConsignas para futuros posibles']].flatMap(([n, t, s], i) => [
      S('rect', 14, 16 + i * 52, 78, 17, { ink: t }),
      T(n, 17, 14.5 + i * 52, 90, 20, { font: 'Anton', size: 36, lead: 1, va: 'center', ink: t === 't2' ? 'papel' : 't2', blend: 'normal' }),
      T(s, 14, 37 + i * 52, 112, 22, { size: 13, lead: 1.35 })]),
  ]);
  // 4-5 pasado
  add([
    I('dib:jazmin', -30, -18, 209, 245, { ink: 't2', cell: 1.6, ang: 45 }),
  ], { bg: 't1', ch: c1.id });
  add([
    I('dib:jazmin', -178, -18, 209, 245, { ink: 't2', cell: 1.6, ang: 45 }),
    T('Pasado', 20, 18, 126, 52, { font: 'Anton', size: 104, lead: 1, va: 'center', ink: 'papel', blend: 'normal' }),
    T('Es urgente recordar nuestro pasado.', 22, 150, 100, 42, { font: 'Abril Fatface', size: 26, lead: 1.12, va: 'bottom', ink: 't2' }),
  ], { bg: 't1', ch: c1.id });
  // 6-7 el recuerdo
  add([
    T('El recuerdo', 14, 18, 122, 24, { font: 'Abril Fatface', size: 40, lead: 1, va: 'bottom' }),
    S('rect', 14, 46, 44, 2.4, { ink: 't1' }),
    T('', 14, 56, 120, 132, { size: 11.5, lead: 1.45, flow: recuerdo.id, ph: 'Acá va tu ensayo. Escribilo en el Guion, en la pieza "El recuerdo", y el texto llena estas cajas solo.' }), folio(6, true),
  ], { piece: recuerdo.id, ch: c1.id });
  add([
    S('circ', 40, 8, 116, 116, { ink: 't1', fill: 'puntos', cell: 3 }),
    I(null, 26, 20, 100, 86, { rot: 3, ph: 'Una foto de archivo familiar', blend: 'normal' }),
    S('cinta', 60, 14, 34, 9, { ink: 't3', rot: 6, op: .85 }),
    T('', 14, 122, 120, 66, { size: 11.5, lead: 1.45, flow: recuerdo.id, ph: 'El ensayo sigue acá' }), folio(7),
  ], { piece: recuerdo.id, ch: c1.id });
  // 8-9 helado
  add([
    S('circ', 14, 36, 120, 120, { ink: 't3' }),
    I('dib:helado', 19, 18, 110, 173, { ink: 't1', cell: 1.2, ang: 15 }),
    I('dib:helado', 20.2, 19, 110, 173, { ink: 't2', mode: 'umbral', con: 40, bri: 20 }),
  ], { piece: inocencia.id, ch: c1.id });
  add([
    T('Recetas de helados\npara recordar', 14, 16, 120, 18, { font: 'Courier Prime', size: 11, lead: 1.3 }),
    T('Inocencia', 14, 34, 128, 32, { font: 'Anton', size: 66, lead: 1, va: 'center', ink: 't1' }),
    T('', 14, 74, 118, 52, { font: 'EB Garamond', size: 14.5, lead: 1.35, flow: inocencia.id, ph: 'Receta' }),
    T('', 14, 132, 118, 56, { font: 'Courier Prime', size: 9.5, lead: 1.5, flow: inocencia.id, ph: 'Faltan los ingredientes, las cantidades y los pasos. Se suman en el Guion, en la pieza "Inocencia".' }), folio(9),
  ], { piece: inocencia.id, ch: c1.id });
  // 10-11 presente
  add([
    S('circ', 60, 44, 150, 150, { ink: 't1', blend: 'normal' }),
    T('Presente', 8, 14, 138, 48, { font: 'Anton', size: 92, lead: 1, va: 'center', ink: 'papel', blend: 'normal' }),
    T('Es urgente habitar nuestro presente.', 12, 150, 66, 46, { font: 'Abril Fatface', size: 21, lead: 1.15, va: 'bottom', ink: 'papel', blend: 'normal' }),
  ], { bg: 't2', ch: c2.id });
  add([
    S('circ', -88, 44, 150, 150, { ink: 't1', blend: 'normal' }),
    I('dib:camara', -2, 38, 146, 175, { ink: 'papel', blend: 'normal', cell: 1.2, ang: 30, inv: true, bri: -4 }),
  ], { bg: 't2', ch: c2.id });
  // 12-13 el encuentro
  add([
    I('dib:encuentro', -3, 16, 154, 98, { ink: 't2', cell: 1.5, ang: 20 }), S('circ', 50, 40, 48, 48, { ink: 't3' }),
    T('El encuentro', 14, 122, 122, 22, { font: 'Abril Fatface', size: 40, lead: 1, va: 'bottom' }),
    T('', 14, 152, 120, 36, { size: 11.5, lead: 1.45, flow: encuentro.id, ph: 'Acá empieza el ensayo "El encuentro". Se escribe en el Guion.' }), folio(12, true),
  ], { piece: encuentro.id, ch: c2.id });
  add([
    T('', 14, 20, 120, 168, { size: 11.5, lead: 1.45, flow: encuentro.id, ph: 'El ensayo sigue acá' }), folio(13),
  ], { piece: encuentro.id, ch: c2.id });
  // 14-15 manual
  add([
    S('rect', 12, 12, 124, 186, { ink: 't2', fill: 'contorno' }),
    T('Manual para construir y operar una máquina del tiempo', 20, 20, 108, 76, { font: 'Work Sans', bold: true, size: 27, lead: 1.08 }),
    I('dib:reloj', 40, 104, 86, 86, { ink: 't1', cell: 1.4 }), I('dib:ojo', 26, 128, 60, 38.4, { ink: 't2', mode: 'umbral' }),
  ], { ch: c2.id });
  add([
    T(secciones.slice().map((s, i) => `${i + 1}. ${s}`).join('\n'), 14, 20, 122, 124, { font: 'Work Sans', size: 13, lead: 2.05 }),
    S('rect', -3, 158, 154, 55, { ink: 't3' }),
    T('La máquina es una cámara. El viaje dura lo que dura la exposición.', 14, 166, 116, 28, { font: 'Abril Fatface', size: 17, lead: 1.2, va: 'center' }), folio(15),
  ], { ch: c2.id });
  // 16-17 la cámara
  add([
    T('La cámara', 14, 14, 120, 16, { font: 'Work Sans', bold: true, size: 26, lead: 1.1 }),
    I('dib:camara', 14, 42, 122, 146, { ink: 't2', cell: .9, ang: 45 }),
    ...[['Lente', 14, 58, 24], ['Fuelle', 62, 36, 26], ['Vidrio esmerilado', 94, 36, 46], ['Trípode', 104, 162, 28]].map(([t, x, y, w]) => T(t, x, y, w, 9, { font: 'Reenie Beanie', size: 19, lead: .8, bg: 't3', va: 'center', align: 'center', blend: 'normal', rot: -2 })), folio(16, true),
  ], { piece: manual[3].id, ch: c2.id });
  add([
    T('', 14, 20, 120, 90, { font: 'Work Sans', size: 9.5, lead: 1.5, cols: 2, flow: manual[3].id, ph: 'Texto de "La cámara", en dos columnas. Se escribe en el Guion.' }),
    I(null, 14, 118, 120, 70, { ph: 'Foto de la cámara que construyan' }), folio(17),
  ], { piece: manual[3].id, ch: c2.id });
  // 18-19 futuro
  add([
    I('dib:horizonte', -3, -3, 302, 216, { ink: 't1', cell: 2, ang: 15, bri: 14, fy: .72 }),
    T('Futuro', 8, 142, 138, 56, { font: 'Anton', size: 112, lead: 1, va: 'center' }),
  ], { bg: 't3', ch: c3.id });
  add([
    I('dib:horizonte', -151, -3, 302, 216, { ink: 't1', cell: 2, ang: 15, bri: 14, fy: .72 }),
    I('dib:puerta', 22, 46, 100, 137.5, { ink: 't2', cell: 1.1, ang: 75 }),
    T('Es urgente soñar nuestro futuro.', 14, 10, 122, 30, { font: 'Abril Fatface', size: 24, lead: 1.15 }),
  ], { bg: 't3', ch: c3.id });
  // 20-21 es urgente
  add([
    ...[0, 1, 2, 3, 4].map(i => T('Urgente', 6, -3 + i * 42, 150, 46, { font: 'Anton', size: 118, lead: 1, va: 'center', ink: ['t1', 't3', 't2', 't1', 't3'][i] })),
    ...[0, 1, 2, 3, 4].map(i => T('Urgente', 9, 1 + i * 42, 150, 46, { font: 'Anton', size: 118, lead: 1, va: 'center', ink: ['t3', 't1', 't1', 't2', 't1'][i] })),
  ], { piece: urgente.id, ch: c3.id });
  add([
    S('circ', 62, -30, 110, 110, { ink: 't3' }),
    T('', 14, 20, 122, 172, { size: 20, lead: 1.32, va: 'center', flow: urgente.id, ph: 'Es urgente' }),
  ], { piece: urgente.id, ch: c3.id });
  // 22-23 el sueño
  add([
    S('circ', 24, 22, 100, 100, { ink: 't3', blend: 'normal' }),
    I('dib:ojo', 9, 98, 130, 83.2, { ink: 'papel', blend: 'normal', mode: 'umbral', inv: false }),
  ], { bg: 't2', piece: sueno.id, ch: c3.id });
  add([
    T('El sueño', 14, 18, 122, 24, { font: 'Abril Fatface', size: 40, lead: 1, va: 'bottom' }),
    S('rect', 14, 46, 44, 2.4, { ink: 't3' }),
    T('', 14, 56, 120, 132, { size: 11.5, lead: 1.45, flow: sueno.id, ph: 'Acá va el ensayo "El sueño". Se escribe en el Guion y suma páginas si hace falta.' }), folio(23),
  ], { piece: sueno.id, ch: c3.id });
  // 24-25 consignas
  const carta = (i, x, y, rot, t) => [
    S('rasgado', x, y, 60, 56, { ink: t, blend: 'normal', rot }),
    T(ej[i].n, x + 5, y + 5, 50, 11, { font: 'Abril Fatface', size: 16, lead: 1, rot, ink: t === 't2' ? 'papel' : 't2', blend: t === 't2' ? 'normal' : 'multiply' }),
    T('', x + 5, y + 17, 50, 34, { font: 'Courier Prime', size: 10.5, lead: 1.3, rot, flow: consignas[i].id, ink: t === 't2' ? 'papel' : 't2', blend: t === 't2' ? 'normal' : 'multiply', ph: 'Consigna' })];
  add([
    T('Consignas para futuros posibles', 12, 12, 126, 44, { id: 'recorte-consignas', font: 'Abril Fatface', size: 27, lead: 1.05, ransom: true }),
    ...carta(0, 10, 66, -2, 't1'), ...carta(1, 77, 72, 2, 't3'), ...carta(2, 14, 134, 1.5, 't2'), I('dib:ojo', 80, 142, 58, 37, { ink: 't1', cell: 1, rot: -6 }),
  ], { ch: c3.id });
  add([
    ...carta(3, 10, 14, 1.5, 't1'), ...carta(4, 77, 28, -2, 't2'), ...carta(5, 14, 86, -1.5, 't3'),
    I('dib:flor', 78, 96, 62, 62, { ink: 't1', cell: 1 }),
    T('Elegí una, da vuelta la página y respondela.', 14, 164, 120, 28, { font: 'Abril Fatface', size: 21, lead: 1.15, va: 'center' }),
  ], { ch: c3.id });
  // 26-27 responde quien lee
  add([
    T('Mi futuro posible', 14, 16, 122, 22, { font: 'Abril Fatface', size: 34, lead: 1, va: 'center' }),
    ...Array.from({ length: 15 }, (_, i) => S('rect', 14, 52 + i * 9.6, 120, .3, { ink: 't2' })),
  ], { ch: c3.id });
  add([
    S('rect', 14, 18, 120, 120, { ink: 't2', fill: 'contorno' }),
    T('Dibujalo, pegalo o sacale una foto.', 14, 141, 120, 10, { font: 'Reenie Beanie', size: 20, lead: .9 }),
    T('Este ejemplar es para:', 14, 164, 70, 10, { font: 'Reenie Beanie', size: 20, lead: .9 }),
    S('rect', 14, 186, 120, .3, { ink: 't2' }),
  ], { ch: c3.id });
  // 28 contratapa
  add([
    S('circ', -30, 60, 118, 118, { ink: 't1' }), S('circ', 60, 60, 118, 118, { ink: 't3' }), S('circ', 15, 128, 118, 118, { ink: 't2' }),
    T('Por eso nos juntamos a soñar, futuros posibles.', 14, 16, 120, 42, { font: 'Abril Fatface', size: 25, lead: 1.15 }),
  ]);
  return doc;
}
