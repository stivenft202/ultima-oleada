// Explosiones Pixelbolt granada/dinamita (2026-12-12). OLEADAS + DIOS, video. Sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_explosion_pixelbolt_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_explosion_pixelbolt',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=f=>page.evaluate(f);
 await ev(()=>{newGame(20261212,'aleatorio','oleadas',{});godMode=true;weather='sunny';gameMin=17*60+40;setCamZoom(1);const t=document.getElementById('toast');if(t)t.style.opacity='0';
   hotbar[0]=null;hotbar[1]=null;godTransfer('granada',20);godTransfer('dinamita',20);godTransfer('antorcha',1);equipToHand('granada',0);activeHand=0;
   window.__keep=setInterval(()=>{camX=P.x-VW/2;camY=P.y-VH/2;P.hp=100},100);});
 await sleep(700);
 console.log('MODO',JSON.stringify(await ev(()=>({mode:gameMode,wave:wave,st:st,god:godMode}))));
 chk('hoja explosión cargada 512x256',await ev(()=>{const im=explosionImg();return im&&im.complete&&im.naturalWidth===512&&im.naturalHeight===256}));
 chk('radios/mechas intactos',await ev(()=>GRENADE_R===112&&DYN_R===210&&GRENADE_FUSE===1.5&&DYN_FUSE===5));
 chk('barril no usa grenadeFx (sin tocar)',await ev(()=>!barrelBoom.toString().includes('grenadeFx')));
 // Grupo de zombis a la derecha
 await ev(()=>{Z.length=0;hordeQueue.length=0;
   const tipos=[0,0,1,0,2,0,1,0];
   const pos=[[170,-60],[205,-30],[180,0],[215,30],[175,60],[245,-55],[250,5],[240,65]];
   tipos.forEach((tp,i)=>{spawnZAt(P.x+pos[i][0],P.y+pos[i][1],tp);const z=Z[Z.length-1];z.sp=(z.sp||40)*0.25;});
   camX=P.x-VW/2;camY=P.y-VH/2;});
 const estado=()=>ev(()=>({z:Z.length,fx:grenadeFx.length,fxBig:grenadeFx.filter(f=>f.big).length,dyns:dyns.length,encendidas:dyns.filter(d=>d.lit).length}));
 // FPS del entorno durante la acción
 await ev(()=>{window.__fpsN=0;window.__fpsT=performance.now();const loop=()=>{window.__fpsN++;if(performance.now()-window.__fpsT<12000)requestAnimationFrame(loop)};requestAnimationFrame(loop)});
 // Granada real 1: mira + tiro con grenadeClick (cursor fijado en el grupo)
 const throwGrenade=async(dx,dy)=>{
   await page.evaluate(([dx,dy])=>{mx=VW/2+dx;my=VH/2+dy;grenadeLatch=false;grenadeAim=false;grenadeClick()},[dx,dy]);
   await sleep(350);
   await ev(()=>{grenadeLatch=false;grenadeClick()});
 };
 await throwGrenade(200,0);
 console.log('GRANADA EN VUELO',JSON.stringify(await estado()));
 // Esperar explosión y capturar en el pico de la bola
 let shot1=false;
 for(let i=0;i<40;i++){await sleep(120);const s=await ev(()=>grenadeFx.length?grenadeFx[0].t:-1);
   if(s>0.18&&!shot1){await page.screenshot({path:path.join(OUT,'1_granada_explosion.png')});shot1=true;console.log('CAPTURA GRANADA t=',s)}
   if(shot1&&s>0.75){await page.screenshot({path:path.join(OUT,'2_granada_humo.png')});console.log('CAPTURA HUMO t=',s);break}}
 chk('granada explotó con efecto Pixelbolt',shot1);
 await sleep(1200);
 // Segunda granada a otro grupo que entra
 await ev(()=>{const tipos=[0,1,0,0];const pos=[[190,-90],[230,-70],[200,-40],[240,-15]];
   tipos.forEach((tp,i)=>{spawnZAt(P.x+pos[i][0],P.y+pos[i][1],tp);const z=Z[Z.length-1];z.sp=(z.sp||40)*0.25;});});
 await throwGrenade(215,-55);
 await sleep(2600);
 console.log('TRAS 2 GRANADAS',JSON.stringify(await estado()));
 // Dinamitas en cadena: colocadas en fila (atajo declarado: se siembran
 // en el suelo; la primera se enciende con lightDynamite y su mecha se
 // acorta a 0,6 s para el video; la cadena usa el retardo real).
 await ev(()=>{Z.length=0;hordeQueue.length=0;
   const tipos=[0,0,1,0,2,0];const pos=[[150,-70],[185,-35],[160,5],[200,40],[150,75],[235,0]];
   tipos.forEach((tp,i)=>{spawnZAt(P.x+pos[i][0],P.y+pos[i][1],tp);const z=Z[Z.length-1];z.hp=900;z.sp=(z.sp||40)*0.2;});
   dyns.length=0;
   [[85,10],[165,-35],[245,5]].forEach(p=>dyns.push({x:P.x+p[0],y:P.y+p[1],lit:false,t:0,cave:-1}));
   lightDynamite(dyns[0]);dyns[0].t=0.6;});
 console.log('DINAMITAS',JSON.stringify(await estado()));
 let shotD=false,maxFx=0;
 for(let i=0;i<60;i++){await sleep(130);const s=await estado();maxFx=Math.max(maxFx,s.fx);
   if(s.fxBig>=1&&!shotD){await sleep(160);await page.screenshot({path:path.join(OUT,'3_dinamita_explosion.png')});shotD=true;console.log('CAPTURA DINAMITA',JSON.stringify(s))}
   if(s.dyns===0&&s.fx===0)break;}
 chk('dinamita explotó (efecto grande)',shotD);
 chk('cadena: las 3 dinamitas explotaron',await ev(()=>dyns.length===0));
 console.log('MAX FX SIMULTÁNEOS',maxFx);
 await sleep(1500);
 await page.screenshot({path:path.join(OUT,'4_despues.png')});
 const fps=await ev(()=>Math.round(window.__fpsN/12)); /* ventana de conteo: 12 s */
 console.log('FPS ENTORNO PRUEBA',fps);
 chk('sin errores de consola/página',errs.length===0);
 console.log('ERRORES',JSON.stringify(errs));
 console.log('RESULTADO',pass+' PASS',fail+' FAIL');
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 console.log('VIDEO',JSON.stringify(vids));
 process.exit(fail?1:0);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
