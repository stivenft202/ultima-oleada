// Orden 2026-12-12: el DISPARO del rifle vuelve a su sonido propio
// rifle-shot.ogg (no el de la escopeta); la RECARGA del rifle sigue siendo
// shotgunReload.ogg. Escopeta sin cambios. El video de Playwright no lleva
// audio: la prueba es por código, espiando playAU y el src real del pool.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_rifle_disparo_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_rifle_disparo',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 // publish/ (carpeta separada, como la que abre Stiven desde Drive):
 // ahí SND guarda la ruta real del archivo y se puede espiar el nombre.
 await page.goto('file://'+path.join(PILOT,'publish/index.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=f=>page.evaluate(f);

 await ev(()=>{newGame(20261212,'playa','oleadas');godMode=true;calmMode=true;Z.length=0;hordeQueue=[];syncGodBadge();gameMin=12*60;weather='sunny';});
 await sleep(800);

 // Espía: registra cada clave que playAU reproduce y el src real del pool.
 await ev(()=>{window.__sndLog=[];const orig=playAU;window.__origPlayAU=orig;
   playAU=function(k,v){const pool=AU[k];window.__sndLog.push({k,src:pool&&pool[0]?pool[0].src:null});return orig(k,v)}});

 // 1) Disparo REAL del rifle (wi=3) por playShot, la ruta de combat.js
 let st=await ev(()=>{window.__sndLog.length=0;playShot(3);return window.__sndLog.slice()});
 chk('disparo rifle = rifleShot',st.length===1&&st[0].k==='rifleShot',st);
 chk('archivo disparo rifle = rifle-shot.ogg',!!(st[0]&&/rifle-shot\.ogg/.test(st[0].src)),st[0]);

 // 2) Ruta de respaldo de playShot (sin WP[].snd): tampoco shotgunShot
 st=await ev(()=>{const keep=WP[3].snd;WP[3].snd=null;window.__sndLog.length=0;playShot(3);WP[3].snd=keep;return window.__sndLog.slice()});
 chk('respaldo playShot(3) = rifle-shot.ogg (no shotgunShot)',st.length===1&&st[0].k==='rifleShot'&&/rifle-shot\.ogg/.test(st[0].src),st);

 // 3) Recarga REAL del rifle (wi=3) por reload(): sigue shotgunReload
 st=await ev(()=>{P.wi=3;P.ammo=1;P.rl=0;window.__sndLog.length=0;reload();
   return{log:window.__sndLog.slice(),rl:P.rl,wi:P.wi}});
 chk('recarga rifle = shotgunReload.ogg (sin tocar)',st.log.length===1&&st.log[0].k==='shotgunReload'&&/shotgunReload\.ogg/.test(st.log[0].src),st);
 await sleep(400);
 await page.screenshot({path:path.join(OUT,'1_rifle_recargando.png')});
 await ev(()=>{P.rl=0});

 // 4) Escopeta (wi=1): disparo y recarga sin cambios
 st=await ev(()=>{window.__sndLog.length=0;playShot(1);return window.__sndLog.slice()});
 chk('disparo escopeta = shotgunShot.ogg',st.length===1&&st[0].k==='shotgunShot'&&/shotgunShot\.ogg/.test(st[0].src),st);
 st=await ev(()=>{P.wi=1;P.ammo=1;P.rl=0;window.__sndLog.length=0;reload();
   return{log:window.__sndLog.slice(),rl:P.rl,wi:P.wi}});
 chk('recarga escopeta = shotgunReload.ogg',st.log.length===1&&st.log[0].k==='shotgunReload'&&/shotgunReload\.ogg/.test(st.log[0].src),st);
 await sleep(400);
 await page.screenshot({path:path.join(OUT,'2_escopeta_recargando.png')});
 await ev(()=>{P.rl=0});

 // 5) Tabla de armas y SND coherentes; menú solo última versión
 st=await ev(()=>({wpRifle:WP[3].snd,wpEscopeta:WP[1].snd,sndRifle:SND.rifleShot,
   poolRifle:AU.rifleShot&&AU.rifleShot[0]?AU.rifleShot[0].src:null,
   menu:document.getElementById('menuUpdate').textContent}));
 chk('WP[3].snd=rifleShot y WP[1].snd=shotgunShot',st.wpRifle==='rifleShot'&&st.wpEscopeta==='shotgunShot',st);
 chk('SND.rifleShot apunta a rifle-shot.ogg y el pool lo cargó',/rifle-shot\.ogg/.test(st.sndRifle||'')&&/rifle-shot\.ogg/.test(st.poolRifle||''),st);
 chk('menú solo última versión fecha/hora/minutos',/2026-12-12 14:55/.test(st.menu),st.menu);

 chk('cero errores de página/consola',errs.length===0,errs);
 console.log('RESULTADO '+pass+' PASS / '+fail+' FAIL');
 await ctx.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
