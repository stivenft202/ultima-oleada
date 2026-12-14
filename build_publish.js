#!/usr/bin/env node
// Genera publish/: el mismo juego separado en carpetas (index.html + css/ +
// js/ + assets/) con scripts clásicos en el mismo orden que build.js.
// No reescribe lógica: copia src/ y solo cambia rutas (__ASSET__ -> assets/).
// El index.html lleva un comentario con la fecha y hora de Colombia de la
// generación: así cambia en cada update y Stiven comprueba la hora de la
// última actualización en ese archivo clave.
const fs=require('fs'),path=require('path');
const ROOT=__dirname,SRC=path.join(ROOT,'src'),OUT=path.join(ROOT,'publish');
const CSS_ORDER=['fonts.css','tokens.css','layout.css','hud.css','inventory.css','components.css','menus.css','shop.css','design-system.css'];
const JS_ORDER=['core.js','platform.js','sprites_pilot.js','world.js','audio.js','data.js','sfx.js','save.js','game.js','respawn.js','random_events.js','gore.js','entities.js','input.js','characters.js','clock.js','ui/item-art.js','ui/ui-components.js','ui/shop-ui.js','ui/inventory-ui.js','ui/menu-ui.js','combat.js','update.js','renderer.js','design-system.js','main.js'];
const HEADERS={
 'core.js':'Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.',
 'platform.js':'Capa de plataforma: storageGet/storageSet/storageRemove (mismas claves), toggleFullscreen, quitGame, unlockAchievement (stub).',
 'sprites_pilot.js':'Sprites PILOT_SPRITES recortados de la imagen de referencias; las imágenes viven en assets/images/pilot/.',
 'world.js':'Mapa procedural: biomas, lago, río, arroyo, cueva y tiles. Define buildMap y el terreno que lee el render.',
 'audio.js':'Sonidos SND (assets/audio/) y reproducción de audio.',
 'data.js':'Estado y datos: armas, dificultad, opciones y preferencias guardadas.',
 'sfx.js':'Efectos de sonido sintetizados y de ambiente.',
 'save.js':'Guardado manual (SAVE_KEY) y pantallas de guardado; usa la capa platform.js.',
 'random_events.js':'Eventos aleatorios del mundo: registro de fichas, motor de sorteos único y evento METEORITO.',
 'game.js':'Flujo de partida, tienda entre oleadas, música del menú y ambiente de cueva.',
 'respawn.js':'Respawn: tabla única por recurso y dificultad, reloj común y revisiones de minas, montoncitos y rebrote de árboles.',
 'gore.js':'Sangre, desmembramientos y muerte.',
 'entities.js':'Entidades, récords y objetos del mundo.',
 'input.js':'Teclas reasignables y mando.',
 'characters.js':'Personajes jugables y selección.',
 'clock.js':'Reloj, clima y ciclo día/noche.',
 'ui/item-art.js':'Arte de ítems (assets/items/) compartido por inventario, barra y tienda.',
 'ui/ui-components.js':'Componentes de interfaz e iconos dibujados.',
 'ui/shop-ui.js':'Interfaz de la tienda y mejoras.',
 'ui/inventory-ui.js':'Inventario, barra rápida, descarte y pestaña Personaje.',
 'ui/menu-ui.js':'Menús, pausa, controles, opciones y modo DIOS (F6-F12).',
 'combat.js':'Combate: disparos, daño y oleadas.',
 'update.js':'Actualización del juego por frame.',
 'renderer.js':'Render: chunks, tiles, objetos, luz, clima y personajes.',
 'design-system.js':'Sistema de diseño: PALETTE, ICON_CATALOG, hoja viva #styleguide y validador de depuración.',
 'main.js':'Bucle principal e inicialización.'};
fs.rmSync(OUT,{recursive:true,force:true});
for(const d of ['css','js/ui','assets/audio','assets/fonts','assets/images/pilot','assets/items'])fs.mkdirSync(path.join(OUT,d),{recursive:true});
for(const f of CSS_ORDER){let t=fs.readFileSync(path.join(SRC,'css',f),'utf8');t=t.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g,'../assets/$1');if(f==='fonts.css'){/* Fuentes incrustadas en base64: abriendo desde Google Drive (G:) los .ttf sueltos no siempre cargan y los menús salen con otra fuente */for(const fn of ['press-start-2p.ttf','oswald-sub.ttf']){const b64=fs.readFileSync(path.join(SRC,'assets','fonts',fn)).toString('base64');t=t.replace('../assets/fonts/'+fn,'data:font/ttf;base64,'+b64)}}fs.writeFileSync(path.join(OUT,'css',f),t)}
/* Imágenes que se dibujan DENTRO del canvas del mundo (árboles, sprites
   piloto de edificios/vehículos, mesa y antorcha en mano): van incrustadas
   en base64, no como archivo suelto. Abriendo el juego desde la carpeta
   local (file://, como lo abre Stiven desde Drive) una imagen de archivo
   "contamina" el canvas y el navegador prohíbe exportarlo: por eso al
   guardar partida la miniatura salía vacía («SIN IMAGEN», 2026-12-08).
   Como data URL la imagen es del mismo origen y la captura funciona. */
const EMBED_WORLD_IMG=/^images\/(trees|pilot)\/|^images\/(mesaTrabajo|antorcha_mano|llama_zombi_pixelbolt|charco_salpica_pixelbolt|explosion_pixelbolt|hojas_viento_pixelbolt|niebla_baja_pixelbolt|fogata_iconos)\.png$/;
for(const f of JS_ORDER){let t=fs.readFileSync(path.join(SRC,'js',f),'utf8');t=t.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g,(m,p)=>EMBED_WORLD_IMG.test(p)?'data:image/png;base64,'+fs.readFileSync(path.join(SRC,'assets',p)).toString('base64'):'assets/'+p);const head='/* '+f+' — '+(HEADERS[f]||'')+'\n   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */\n';fs.writeFileSync(path.join(OUT,'js',f),head+t)}
fs.copyFileSync(path.join(SRC,'assets','CREDITS.txt'),path.join(OUT,'assets','CREDITS.txt'));
fs.copyFileSync(path.join(SRC,'ULTIMAS_ACTUALIZACIONES.txt'),path.join(OUT,'ULTIMAS_ACTUALIZACIONES.txt'));
for(const dir of ['audio','fonts','images','items']){const walk=(s,d)=>{for(const e of fs.readdirSync(s,{withFileTypes:true})){const sp=path.join(s,e.name),dp=path.join(d,e.name);if(e.isDirectory()){fs.mkdirSync(dp,{recursive:true});walk(sp,dp)}else fs.copyFileSync(sp,dp)}};walk(path.join(SRC,'assets',dir),path.join(OUT,'assets',dir))}
let tpl=fs.readFileSync(path.join(SRC,'index.html'),'utf8');
const _ts=new Date().toLocaleString('sv-SE',{timeZone:'America/Bogota'});
const _v=_ts.replace(/[^0-9]/g,'');/* versión anti-caché: el index nuevo obliga a cargar JS/CSS nuevos */
tpl=tpl.replace('<style>\n/*__CSS__*/\n</style>',CSS_ORDER.map(f=>'<link rel="stylesheet" href="css/'+f+'?v='+_v+'">').join('\n'));
/* Carga por pasos desde 0% (2026-12-13): antes los scripts clásicos
   bloqueaban el primer pintado y el primer número que se veía era 86%.
   Ahora se cargan uno a uno en el mismo orden, dejando pintar la
   pantalla de carga entre archivo y archivo, y el porcentaje avanza
   según el tamaño real ya cargado (world.js pesa ~7,5 MB por los
   árboles incrustados, por eso su tramo es el grande). */
const _sizes=JS_ORDER.map(f=>fs.statSync(path.join(OUT,'js',f)).size);
const _total=_sizes.reduce((a,b)=>a+b,0);let _acc=0;
const _steps=JS_ORDER.map((f,i)=>{_acc+=_sizes[i];return['js/'+f+'?v='+_v,Math.round(_acc/_total*90)]});
const _loader='<script>\n(function(){var steps='+JSON.stringify(_steps)+';var i=0;'
 +'function next(){if(i>=steps.length)return;var s=document.createElement("script");s.src=steps[i][0];'
 +'s.onload=function(){window.__boot&&window.__boot(steps[i][1]);i++;requestAnimationFrame(function(){setTimeout(next,0)})};'
 +'s.onerror=function(){i++;next()};document.body.appendChild(s)}'
 +'requestAnimationFrame(function(){requestAnimationFrame(next)})})();\n</'+'script>';
tpl=tpl.replace('<script>\n/*__JS__*/\n</script>',_loader);
if(tpl.includes('__CSS__')||tpl.includes('__JS__')||tpl.includes('__ASSET__'))throw new Error('quedan marcadores sin sustituir');
tpl=tpl.replace('<!DOCTYPE html>','<!DOCTYPE html>\n<!-- Última actualización: '+_ts+' (America/Bogota) -->');
fs.writeFileSync(path.join(OUT,'index.html'),tpl);
console.log('publish/ generado');
