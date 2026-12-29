'use strict';
/* Ilustraciones propias, dibujadas en grises para pasarlas por trama y tinta. */
const DIBUJOS = (() => {
  const svg = (w, hh, body, defs = '') => ({ w, h: hh, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}" viewBox="0 0 ${w} ${hh}"><defs>${defs}</defs>${body}</svg>` });
  const g = (id, a, b, v = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${v}><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  const r = (id, a, b) => `<radialGradient id="${id}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const flor = (x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
    [0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})"><path d="M0 -8C-34 -34 -36 -84 -4 -118C34 -92 38 -38 0 -8Z" fill="url(#pet)" stroke="#111" stroke-width="3.5"/><path d="M0 -20C-3 -50 -4 -72 -3 -96" fill="none" stroke="#222" stroke-width="2.5"/></g>`).join('') +
    `<circle r="13" fill="#111"/><circle r="5" fill="#fff"/></g>`;
  const pimpollo = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M-4 0L-7 -60C-26 -86 -20 -124 0 -146C20 -124 24 -86 7 -60L4 0Z" fill="url(#pim)" stroke="#111" stroke-width="3.5"/><path d="M0 -64C10 -90 8 -116 0 -140" fill="none" stroke="#111" stroke-width="2.5"/></g>`;
  const hoja = (x, y, s, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0C-46 -40 -44 -120 0 -180C44 -120 46 -40 0 0Z" fill="url(#hoj)"/><path d="M0 0V-164M0 -40L-24 -66M0 -40L24 -66M0 -76L-25 -102M0 -76L25 -102M0 -110L-17 -132M0 -110L17 -132" stroke="#fff" stroke-width="3" fill="none"/></g>`;
  const dj = r('pet', '#8a8a8a', '#f4f4f4') + g('pim', '#555', '#ccc') + g('hoj', '#1a1a1a', '#777');
  const jazmin = svg(940, 1100,
    `<g transform="translate(60 30)"><path d="M640 1120C560 900 300 860 330 600C350 430 520 360 440 40" fill="none" stroke="#111" stroke-width="13"/><path d="M345 700C220 640 150 560 120 430M390 480C520 470 600 420 660 310M505 905C610 860 690 800 720 690" fill="none" stroke="#111" stroke-width="8"/>` +
    hoja(560, 960, 1.15, 75) + hoja(470, 855, 1.1, -70) + hoja(335, 640, 1.15, 62) + hoja(230, 640, 1, -115) + hoja(420, 440, 1, -70) + hoja(560, 455, 1, 120) + hoja(470, 220, .95, 62) + hoja(455, 160, .9, -60) + hoja(660, 820, .9, 100) +
    flor(180, 390, 1.35, 12) + flor(640, 270, 1.45, 30) + flor(390, 600, 1.55, -10) + flor(690, 640, 1.2, 50) + flor(300, 880, 1.3, 24) + flor(440, 110, 1.1, 0) +
    pimpollo(120, 540, .9, -60) + pimpollo(560, 400, .8, -25) + pimpollo(600, 800, .9, 150) + pimpollo(330, 230, .8, -40) + pimpollo(420, 330, .7, -80) + '</g>', dj);
  const florSola = svg(400, 400, flor(200, 214, 1.55), dj);
  const helado = svg(700, 1100,
    `<path d="M160 560L350 1080L540 560Z" fill="url(#bar)" stroke="#111" stroke-width="8" stroke-linejoin="round"/><g clip-path="url(#cono)" stroke="#111" stroke-width="6">${Array.from({ length: 14 }, (_, i) => `<path d="M${-60 + i * 62} 540l330 560M${760 - i * 62} 540l-330 560"/>`).join('')}</g>` +
    `<path d="M118 540C70 380 170 270 350 270S630 380 582 540C600 600 545 625 512 590C490 650 430 645 412 598C390 660 322 660 300 600C276 648 214 640 196 590C160 620 104 598 118 540Z" fill="url(#bo1)" stroke="#111" stroke-width="8"/>` +
    `<path d="M188 330C160 190 240 96 356 96S548 196 512 330C526 376 470 396 446 362C424 408 366 404 350 364C326 410 270 400 252 360C224 392 176 372 188 330Z" fill="url(#bo2)" stroke="#111" stroke-width="8"/>` +
    `<path d="M236 244C240 184 276 146 320 138M172 470C166 420 186 380 214 356" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/>` +
    flor(420, 120, .95, 18) + flor(520, 430, .62, 40), dj + r('bo1', '#ddd', '#777') + r('bo2', '#fff', '#999') + g('bar', '#444', '#aaa', 'x1="0" y1="0" x2="1" y2="0"') + '<clipPath id="cono"><path d="M160 560L350 1080L540 560Z"/></clipPath>');
  const camara = svg(1000, 1200,
    `<path d="M430 640L190 1190M560 640L800 1190M495 640V1190" stroke="#222" stroke-width="30"/><path d="M430 640L190 1190M560 640L800 1190" stroke="#999" stroke-width="7"/><path d="M345 860H645" stroke="#222" stroke-width="12"/>` +
    `<rect x="230" y="590" width="560" height="56" rx="6" fill="url(#mad)" stroke="#111" stroke-width="7"/>` +
    `<path d="M690 130L330 210V530L690 590Z" fill="#333"/>${Array.from({ length: 12 }, (_, i) => { const x = 330 + i * 30, t = i / 12, a = 210 - 80 * t, b = 530 + 60 * t; return `<path d="M${x} ${a}L${x + 15} ${a - 14}V${b + 14}L${x} ${b}Z" fill="#111"/><path d="M${x + 15} ${a - 14}L${x + 30} ${a - 7}V${b + 5}L${x + 15} ${b + 14}Z" fill="#8c8c8c"/>`; }).join('')}` +
    `<rect x="684" y="96" width="92" height="520" rx="8" fill="url(#mad)" stroke="#111" stroke-width="8"/><rect x="764" y="130" width="26" height="430" fill="#ddd" stroke="#111" stroke-width="6"/>` +
    `<rect x="272" y="176" width="66" height="420" rx="8" fill="url(#mad)" stroke="#111" stroke-width="8"/>` +
    `<path d="M272 290H200V282H128V474H200V462H272Z" fill="url(#lat)" stroke="#111" stroke-width="8" stroke-linejoin="round"/><path d="M200 282V474M228 290V462" stroke="#111" stroke-width="6"/><ellipse cx="128" cy="378" rx="24" ry="96" fill="#111"/><ellipse cx="124" cy="372" rx="13" ry="68" fill="url(#vid)"/>` +
    `<circle cx="730" cy="592" r="20" fill="#ddd" stroke="#111" stroke-width="7"/><circle cx="305" cy="570" r="16" fill="#ddd" stroke="#111" stroke-width="7"/>`,
    g('mad', '#999', '#4a4a4a', 'x1="0" y1="0" x2="1" y2="1"') + g('lat', '#eee', '#555') + g('vid', '#fff', '#555'));
  const horizonte = svg(1000, 1400,
    `<rect width="1000" height="1400" fill="url(#cie)"/><circle cx="500" cy="700" r="330" fill="url(#so)"/>` +
    [390, 455, 525, 600, 680].map(q => `<circle cx="500" cy="700" r="${q}" fill="none" stroke="#fff" stroke-width="10" opacity=".7"/>`).join('') +
    `<path d="M0 830C160 770 260 800 400 760S700 800 1000 740V1400H0Z" fill="#777"/><path d="M0 900H1000V1400H0Z" fill="url(#mar)"/>` +
    Array.from({ length: 15 }, (_, i) => { const y = 918 + i * i * 2.1, w = 330 - i * 9; return `<path d="M${500 - w} ${y}q${w / 2} ${-6 - i} ${w} 0t${w} 0" fill="none" stroke="#fff" stroke-width="${4 + i * .9}"/>`; }).join(''),
    g('cie', '#e8e8e8', '#7c7c7c') + g('so', '#fff', '#ddd') + g('mar', '#4a4a4a', '#0c0c0c'));
  const perfil = 'M0 0H258C300 60 330 118 334 190C336 222 330 244 338 264L384 336C392 350 380 360 356 362C352 376 360 386 368 396C360 404 356 408 358 418C366 430 364 440 350 450C346 494 330 520 282 516C246 514 226 524 222 562C218 640 280 672 330 730H0Z';
  const encuentro = svg(1000, 730, `<path d="${perfil}" fill="url(#pa)"/><path d="${perfil}" transform="translate(1000 0) scale(-1 1)" fill="url(#pb)"/>`,
    g('pa', '#111', '#666', 'x1="0" y1="0" x2="1" y2="0"') + g('pb', '#777', '#222', 'x1="0" y1="0" x2="1" y2="0"'));
  const ojo = svg(1000, 640,
    `<path d="M40 340C220 100 780 100 960 340C780 560 220 560 40 340Z" fill="#fff" stroke="#111" stroke-width="22"/><circle cx="500" cy="330" r="168" fill="url(#ir)" stroke="#111" stroke-width="12"/>` +
    Array.from({ length: 36 }, (_, i) => `<path d="M500 256V182" stroke="#fff" stroke-width="5" transform="rotate(${i * 10} 500 330)"/>`).join('') +
    `<circle cx="500" cy="330" r="72" fill="#0a0a0a"/><circle cx="548" cy="280" r="26" fill="#fff"/>` +
    [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `<path d="M${500 + i * 92} ${170 + i * i * 7}q${i * 7} -50 ${i * 22} ${-110 + Math.abs(i) * 9}" fill="none" stroke="#111" stroke-width="16" stroke-linecap="round"/>`).join(''), r('ir', '#222', '#999'));
  const puerta = svg(800, 1100,
    `<path d="M0 760C200 700 520 720 800 750V1100H0Z" fill="url(#pis)"/><path d="M300 780L90 1100H640L520 780Z" fill="#f2f2f2"/><rect x="270" y="150" width="280" height="634" fill="#fff" stroke="#111" stroke-width="20"/><circle cx="410" cy="420" r="88" fill="#aaa"/><path d="M280 640C340 590 400 620 450 596S520 610 540 600V774H280Z" fill="#555"/>` +
    `<path d="M550 150L730 86V876L550 784Z" fill="url(#hj)" stroke="#111" stroke-width="12" stroke-linejoin="round"/><path d="M584 206L696 168V430L584 432ZM584 494L696 496V778L584 722Z" fill="none" stroke="#fff" stroke-width="8"/><circle cx="578" cy="466" r="13" fill="#fff"/>`,
    g('pis', '#999', '#222') + g('hj', '#666', '#222', 'x1="0" y1="0" x2="1" y2="0"'));
  const reloj = svg(800, 800,
    `<circle cx="400" cy="400" r="372" fill="url(#rj)" stroke="#111" stroke-width="28"/>` +
    Array.from({ length: 60 }, (_, i) => `<path d="M400 60V${i % 5 ? 84 : 122}" stroke="#111" stroke-width="${i % 5 ? 5 : 16}" transform="rotate(${i * 6} 400 400)"/>`).join('') +
    `<path d="M400 400L250 220M400 400L590 190" stroke="#111" stroke-width="26" stroke-linecap="round"/><path d="M400 400L430 690" stroke="#111" stroke-width="7"/><circle cx="400" cy="400" r="30" fill="#111"/>`, r('rj', '#fff', '#aaa'));
  return { jazmin, flor: florSola, helado, camara, horizonte, encuentro, ojo, puerta, reloj };
})();
const NOMBRES_DIBUJOS = { jazmin: 'Jazmín chino', flor: 'Flor', helado: 'Helado', camara: 'Cámara de fuelle', horizonte: 'Horizonte', encuentro: 'Encuentro', ojo: 'Ojo', puerta: 'Puerta', reloj: 'Reloj' };
/* Un dibujo de la biblioteca es un recurso más, con id fijo "dib:nombre" */
function recurso(id) {
  if (!id) return null;
  if (id.startsWith('dib:')) {
    const d = DIBUJOS[id.slice(4)];
    return d && { id, name: NOMBRES_DIBUJOS[id.slice(4)], w: d.w, h: d.h, src: 'data:image/svg+xml;utf8,' + encodeURIComponent(d.svg), vector: true };
  }
  return recursos[id] || null;
}
