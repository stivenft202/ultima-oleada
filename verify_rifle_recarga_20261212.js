// Corrección 2026-12-12: la recarga del RIFLE suena como la de la ESCOPETA
// (mismo archivo shotgunReload.ogg). Antes wi=3 caía al sonido sintético
// sRel en playReload. El video de Playwright no lleva audio: la prueba es
// por código/archivo, espiando playAU y el src del elemento que suena.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_rifle_recarga_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_rifle_recarga',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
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

 // Recarga REAL del rifle (wi=3) por la función reload() del juego
 let st=await ev(()=>{P.wi=3;P.ammo=1;P.rl=0;window.__sndLog.length=0;reload();
   return{log:window.__sndLog.slice(),rl:P.rl,wi:P.wi}});
 chk('recarga rifle suena shotgunReload',st.log.length===1&&st.log[0].k==='shotgunReload',st);
 chk('archivo de la recarga del rifle = shotgunReload.ogg',!!(st.log[0]&&/shotgunReload\.ogg/.test(st.log[0].src)),st.log[0]);
 await sleep(400);
 await page.screenshot({path:path.join(OUT,'1_rifle_recargando.png')});
 await ev(()=>{P.rl=0});

 // Recarga REAL de la escopeta (wi=1): mismo archivo
 st=await ev(()=>{P.wi=1;P.ammo=1;P.rl=0;window.__sndLog.length=0;reload();
   return{log:window.__sndLog.slice(),rl:P.rl,wi:P.wi}});
 chk('recarga escopeta suena shotgunReload (el mismo)',st.log.length===1&&st.log[0].k==='shotgunReload'&&/shotgunReload\.ogg/.test(st.log[0].src),st);
 await sleep(400);
 await page.screenshot({path:path.join(OUT,'2_escopeta_recargando.png')});
 await ev(()=>{P.rl=0});

 // Disparo de ambos sigue siendo shotgunShot (ya estaba cambiado)
 st=await ev(()=>{window.__sndLog.length=0;playShot(3);playShot(1);return window.__sndLog.slice()});
 chk('disparo rifle y escopeta = shotgunShot.ogg',st.length===2&&st.every(x=>x.k==='shotgunShot'&&/shotgunShot\.ogg/.test(x.src)),st);

 // El sonido viejo del rifle ya no existe en SND (no se carga ni suena)
 st=await ev(()=>({rifleShot:typeof SND.rifleShot,shotgunReload:SND.shotgunReload,menu:document.getElementById('menuUpdate').textContent}));
 chk('SND sin rifleShot (archivo viejo no se carga)',st.rifleShot==='undefined',st);
 chk('menú solo última versión fecha/hora/minutos',/2026-12-12 14:50/.test(st.menu),st.menu);

 chk('cero errores de página/consola',errs.length===0,errs);
 console.log('RESULTADO '+pass+' PASS / '+fail+' FAIL');
 await ctx.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
