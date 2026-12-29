// Junta todo en un solo archivo: node empaquetar.mjs → taller-fanzine.html
import { readFileSync, writeFileSync } from 'node:fs';
const l = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const html = l('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, p) => `<style>\n${l(p)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, p) => `<script>\n${l(p).replace(/<\/script/g, '<\\/script')}</script>\n`);
writeFileSync(new URL('taller-fanzine.html', import.meta.url), html);
console.log(`taller-fanzine.html, ${Math.round(html.length / 1024)} KB`);
