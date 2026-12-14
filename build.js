#!/usr/bin/env node
// FASE E — Ensambla src/ en UN SOLO archivo HTML: dist/ultima-oleada.html.
// Reproducible: mismo resultado cada vez que se corre (sin marcas de tiempo).
// El JS queda en UN SOLO bloque <script> y en el mismo orden que el original.
// Los placeholders __ASSET__<ruta>__ se sustituyen por data:<mime>;base64,...
// usando los archivos de src/assets/ y el manifiesto (el archivo final sigue
// siendo autocontenido, sin referencias externas).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');

const CSS_ORDER = ['fonts.css', 'tokens.css', 'layout.css', 'hud.css', 'inventory.css',
                   'components.css', 'menus.css', 'shop.css', 'design-system.css'];
const JS_ORDER = ['core.js', 'platform.js', 'sprites_pilot.js', 'world.js', 'audio.js', 'data.js', 'sfx.js',
                  'save.js', 'game.js', 'respawn.js', 'random_events.js', 'gore.js', 'entities.js', 'input.js',
                  'characters.js', 'clock.js', 'ui/item-art.js', 'ui/ui-components.js',
                  'ui/shop-ui.js', 'ui/inventory-ui.js', 'ui/menu-ui.js',
                  'combat.js', 'update.js', 'renderer.js', 'design-system.js', 'main.js'];

const manifest = JSON.parse(
  fs.readFileSync(path.join(SRC, 'assets', 'manifest.json'), 'utf8'));

function embed(text) {
  return text.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g, (m, p) => {
    const entry = manifest[p];
    if (!entry) throw new Error('asset no declarado en el manifiesto: ' + p);
    const buf = fs.readFileSync(path.join(SRC, 'assets', p));
    if (buf.length !== entry.bytes) {
      throw new Error(`tamaño distinto en ${p}: ${buf.length} != ${entry.bytes}`);
    }
    return 'data:' + entry.mime + ';base64,' + buf.toString('base64');
  });
}

function readCSS(name) {
  const f = path.join(SRC, 'css', name);
  if (!fs.existsSync(f)) throw new Error('falta CSS: ' + name);
  return fs.readFileSync(f, 'utf8');
}
function readJS(name) {
  const f = path.join(SRC, 'js', name);
  if (!fs.existsSync(f)) throw new Error('falta JS: ' + name);
  return fs.readFileSync(f, 'utf8');
}

const css = embed(CSS_ORDER.map(readCSS).join('\n'));
/* Un bloque <script> por archivo (2026-12-13): la pantalla de carga
   arranca en 0% y avanza según el tamaño REAL ya incrustado de cada
   archivo ejecutado, no de golpe al final. */
const _jsParts = JS_ORDER.map((n) => embed(readJS(n)));
const _jsTotal = _jsParts.reduce((a, t) => a + t.length, 0);
let _jsAcc = 0;
const js = _jsParts.map((t) => {
  _jsAcc += t.length;
  const pct = Math.round(_jsAcc / _jsTotal * 90);
  return t + '\n;window.__boot&&window.__boot(' + pct + ');\n</script>\n<script>\n';
}).join('');

let tpl = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
if (!tpl.includes('/*__CSS__*/') || !tpl.includes('/*__JS__*/')) {
  throw new Error('la plantilla no tiene los marcadores /*__CSS__*/ / /*__JS__*/');
}
if ((tpl.match(/__ASSET__/g) || []).length) {
  throw new Error('la plantilla no debe tener placeholders de assets');
}
const out = tpl.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js);
// (Con función de reemplazo: el contenido se inserta literal, sin que
// String.replace interprete los $ del código del juego — p. ej. $' o $&.)
if (out.includes('__ASSET__')) {
  throw new Error('quedaron placeholders __ASSET__ sin sustituir');
}
if ((out.match(/<script/g) || []).length !== JS_ORDER.length + 2 ||
    (out.match(/<\/script>/g) || []).length !== JS_ORDER.length + 2) {
  throw new Error('el ensamblado debe tener un bloque <script> de carga + uno por archivo JS');
}
if ((out.match(/<style/g) || []).length !== 1 ||
    (out.match(/<\/style>/g) || []).length !== 1) {
  throw new Error('el ensamblado debe tener exactamente UN bloque <style>');
}

fs.mkdirSync(DIST, { recursive: true });
const outPath = path.join(DIST, 'ultima-oleada.html');
fs.writeFileSync(outPath, out, 'utf8');
const md5 = crypto.createHash('md5').update(out, 'utf8').digest('hex');
console.log('dist/ultima-oleada.html');
console.log('  bytes:', Buffer.byteLength(out, 'utf8'));
console.log('  md5:  ', md5);
console.log('  css:  ', CSS_ORDER.length, 'archivos,', Buffer.byteLength(css, 'utf8'), 'bytes');
console.log('  js:   ', JS_ORDER.length, 'archivos,', Buffer.byteLength(js, 'utf8'), 'bytes');
