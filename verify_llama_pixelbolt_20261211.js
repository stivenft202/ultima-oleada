// Verificación llama Pixelbolt v7 integrada (2026-12-11):
// lanzallamas real prende un zombi; fase 1 -> fase 2 a los 3 s en
// tiempo real; tirada de fase 3 a los 10 s (forzada alta y baja en
// dos zombis para probar ambas ramas); muerte ~21 s; bucle de arder
// continuo; video del zombi ardiendo; cero errores. Sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_llama_pixelbolt_20261211');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
function check(n,ok,d){results.push({n,ok:!!ok});console.log((ok?'PASS':'FAIL')+' '+n+(d?' :: '+d:''))}
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_llama_pixelbolt',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},deviceScaleFactor:2,recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=f=>page.evaluate(f);
 await ev(()=>{newGame(20261211,'playa','supervivencia',{});gameMin=10*60;weather='sunny';godMode=true;setCamZoom(3);const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 const zInfo=()=>ev(()=>{const z=Z[0];if(!z)return null;const r=document.getElementById('c').getBoundingClientRect();return{x:r.left+(z.x-camX)*r.width/VW,y:r.top+(z.y-camY)*r.height/VH,phase:z.burnPhase,elapsed:z.burnElapsed,burnT:z.burnT,roll:z.burnRoll,dead:!!z.dead,hp:z.hp}});
 const shot=async(name)=>{const p=await zInfo();await page.screenshot({path:path.join(OUT,name),clip:{x:Math.max(0,p.x-200),y:Math.max(0,p.y-260),width:400,height:420}});console.log('SHOT',name,JSON.stringify(p));return p};
 // Lanzallamas real sobre un zombi tanque quieto (hp alto: muere por quemadura)
 await ev(()=>{Z.length=0;spawnZAt(P.x+110,P.y,3);const z=Z[Z.length-1];z.sp=0;z.hp=5000;z.dir=2;hotbar[0]=null;hotbar[1]=null;godTransfer('lanzallamas',1);equipToHand('lanzallamas',0);aim=0;camX=P.x-VW/2;camY=P.y-VH/2;window.__fl=setInterval(()=>{aim=0;P.cd=0;shoot();camX=P.x-VW/2;camY=P.y-VH/2;const zz=Z[0];if(zz){zz.sp=0;zz.x=P.x+110;zz.y=P.y}},130)});
 let t0=Date.now(),info=null;
 for(let i=0;i<40;i++){info=await zInfo();if(info&&info.burnT>0)break;await sleep(200)}
 check('lanzallamas prende al zombi (fase 1)',info&&info.phase===1,JSON.stringify(info));
 const tIgnite=Date.now();await ev(()=>{clearInterval(window.__fl)});
 await sleep(700);await shot('fase1_zoom.png');
 const snd1=await ev(()=>burnLoopState());
 check('bucle continuo de arder sonando',snd1.playing&&snd1.count>=1,JSON.stringify(snd1));
 // Fase 2 natural a los 3 s
 let tPhase2=null;
 for(let i=0;i<40;i++){info=await zInfo();if(info&&info.phase===2){tPhase2=Date.now();break}await sleep(150)}
 check('fase 2 a los ~3 s de juego',tPhase2&&info.elapsed>=3&&info.elapsed<3.6,'t='+((tPhase2-tIgnite)/1000).toFixed(2)+'s '+JSON.stringify(info));
 await ev(()=>{clearInterval(window.__fl)});
 await sleep(500);await shot('fase2_zoom.png');
 await page.screenshot({path:path.join(OUT,'fase2_pantalla.png')});
 // Dejarlo arder en video unos segundos en fase 2 (ciclo de frames)
 await sleep(3500);await shot('fase2_zoom_otro_frame.png');
 // Tirada fase 3: adelantar reloj de quemadura a 9,95 s y forzar tirada alta
 await ev(()=>{const z=Z[0];z.burnElapsed=9.95;z.burnRollDone=false;window.__rnd=Math.random;Math.random=()=>0.99;setTimeout(()=>{Math.random=window.__rnd},600)});
 await sleep(900);info=await zInfo();
 check('tirada alta (>5) -> fase 3',info&&info.phase===3&&info.roll>5,JSON.stringify(info));
 await shot('fase3_zoom.png');
 await sleep(2500);
 // Muerte por quemadura ~21 s: adelantar burnT y esperar muerte + cadáver quemado
 await ev(()=>{const z=Z[0];z.hp=1;z.burnT=Math.min(z.burnT,1.2)});
 let dead=null;
 for(let i=0;i<30;i++){dead=await ev(()=>({z:!!Z[0],dead:Z[0]?!!Z[0].dead:null,corpses:corpses.length,burned:corpses.filter(c=>c.burned).length}));if(dead.burned>0)break;await sleep(300)}
 check('muere y queda cadáver quemado',dead&&dead.burned>0,JSON.stringify(dead));
 await sleep(800);
 const snd2=await ev(()=>burnLoopState());
 check('bucle se apaga sin zombis ardiendo',!snd2.playing||snd2.count===0,JSON.stringify(snd2));
 await page.screenshot({path:path.join(OUT,'cadaver_quemado.png')});
 // Rama tirada baja: segundo zombi, tirada 1 -> se queda en fase 2
 await ev(()=>{Z.length=0;spawnZAt(P.x+110,P.y,0);const z=Z[Z.length-1];z.sp=0;z.hp=5000;igniteZombie(z,22);z.burnPhase=2;z.burnElapsed=9.95;window.__rnd=Math.random;Math.random=()=>0.01;setTimeout(()=>{Math.random=window.__rnd},600);camX=P.x-VW/2;camY=P.y-VH/2});
 await sleep(900);info=await zInfo();
 check('tirada baja (<=5) -> sigue en fase 2',info&&info.phase===2&&info.roll<=5,JSON.stringify(info));
 const imgOk=await ev(()=>{const im=burnFlameImg();return{complete:im.complete,w:im.naturalWidth,h:im.naturalHeight}});
 check('hoja Pixelbolt cargada 1536x384',imgOk.complete&&imgOk.w===1536&&imgOk.h===384,JSON.stringify(imgOk));
 console.log('ERRORES',JSON.stringify(errs));
 check('cero errores de página/consola',errs.length===0,errs.join(' | ').slice(0,300));
 const fails=results.filter(r=>!r.ok);
 console.log(fails.length?('FALLOS: '+fails.length):'TODO PASS ('+results.length+' checks)');
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 console.log('VIDEO',JSON.stringify(vids));
 process.exit(fails.length?1:0);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
