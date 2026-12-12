// Goteo de cueva + chispas al minar (2026-12-12): video en DIOS dentro de
// una cueva real, goteo sutil unos segundos y minado en dos minerales.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_goteo_chispas_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_goteo',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);

 // Arranque DIOS supervivencia, sin zombis, pico de cristal + linterna
 let st=await ev(()=>{newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();
   inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);
   invAdd('picoCristal',1);invAdd('lamp',1);
   equipToHand('picoCristal',0);equipToHand('lamp',1);activeHand=0;syncInv();
   if(P){P.lamp=1;P.lampOn=1}
   return{h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id],lamp:P.lamp}});
 chk('preparación DIOS: pico de cristal + linterna en manos',st.h[0]==='picoCristal'&&st.h[1]==='lamp',st);

 // Entrar a la cueva junto a una mina de cobre/hierro (teletransporte DIOS)
 await ev(()=>godTeleport('cueva'));
 await sleep(1600);
 st=await ev(()=>({inCave,inBunker:typeof inBunker!=='undefined'&&inBunker,
   mines:curMines.map(m=>m.type),px:P.x,py:P.y,
   near:curMines.map(m=>({type:m.type,d:Math.round(Math.hypot(P.x-m.x,P.y-m.y))})).sort((a,b)=>a.d-b.d).slice(0,4)}));
 chk('dentro de una cueva real (no búnker)',st.inCave&&!st.inBunker,st);
 console.log('MINAS cueva:',JSON.stringify(st.mines),'cercanas:',JSON.stringify(st.near));
 await ev(()=>{setCamZoom(6)});await sleep(500);
 await page.mouse.move(760,300);await sleep(300);

 // --- GOTEO: observar 9 s reales, contar gotas que nacen ---
 const dripLog=await ev(async()=>{
   const seen=new Set();let born=0,maxActive=0,ripples=0;const t0=performance.now();
   window.__dripBorn=0;
   const iv=setInterval(()=>{for(const d of caveDrips){if(!seen.has(d)){seen.add(d);born++}if(d.ripple&&!d.__r){d.__r=1;ripples++}}maxActive=Math.max(maxActive,caveDrips.length)},60);
   await new Promise(r=>setTimeout(r,9000));clearInterval(iv);
   return{born,ripples,maxActive,secs:+((performance.now()-t0)/1000).toFixed(1)};
 });
 console.log('GOTEO 9s:',JSON.stringify(dripLog));
 chk('goteo: nacen gotas ocasionales (1-5 en 9 s, sin lluvia subterránea)',dripLog.born>=1&&dripLog.born<=5,dripLog);
 chk('goteo: máximo 3 a la vez',dripLog.maxActive<=3,dripLog);
 chk('goteo: las gotas dejan ondita al tocar el suelo',dripLog.ripples>=1,dripLog);
 await page.screenshot({path:path.join(OUT,'1_cueva_goteo.png')});

 // Captura de una gota cayendo: esperar a que haya una en el aire
 let shotDrip=false;
 for(let i=0;i<40&&!shotDrip;i++){
   const has=await ev(()=>caveDrips.some(d=>!d.ripple&&d.t/d.fall>.35&&d.t/d.fall<.9));
   if(has){await page.screenshot({path:path.join(OUT,'2_gota_cayendo.png')});shotDrip=true}
   else await sleep(180);
 }
 chk('captura de gota cayendo tomada',shotDrip);

 // FPS del entorno de prueba (no es el PC de Stiven)
 const fps=await ev(async()=>{let n=0;const t0=performance.now();
   await new Promise(r=>{const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else r()};requestAnimationFrame(f)});
   return Math.round(n/((performance.now()-t0)/1000))});
 console.log('FPS entorno prueba (headless, no PC Stiven):',fps);

 // --- CHISPAS: minar dos minerales distintos con clic mantenido real ---
 async function mineScreenPos(type){
   return await ev(type=>{
     const m=curMines.find(m=>m.type===type&&mineResLeft(m).r>0);
     if(!m)return null;
     // acercarse a la mina (atajo de prueba declarado: teletransporte DIOS)
     const spot=(typeof nearMineSpot==='function')?nearMineSpot(m):null;
     if(spot){P.x=spot[0]*T+16;P.y=spot[1]*T+16}else{P.x=m.x;P.y=m.y+26}
     camX=P.x-VW/2;camY=P.y-VH/2;
     const r=cv.getBoundingClientRect();
     return{type:m.type,x:m.x,y:m.y,
       sx:r.left+(m.x-camX)/VW*r.width, sy:r.top+(m.y-camY)/VH*r.height,
       res:mineResLeft(m).r};
   },type);
 }
 async function mineAndCapture(type,shot){
   const pos=await mineScreenPos(type);
   if(!pos){chk('mina '+type+' disponible',false);return null}
   await sleep(600);
   await page.mouse.move(pos.sx,pos.sy);await sleep(350);
   await page.mouse.down();
   // el golpe (y las chispas) llega a los 0,66 s de cada pasada: sondear
   // las partículas y capturar justo cuando aparecen
   const seenCols=new Set();let shotDone=false;
   for(let i=0;i<70;i++){
     const cols=await ev(()=>Pa.filter(p=>p.k==='g').map(p=>p.c));
     cols.forEach(c=>seenCols.add(c));
     if(!shotDone&&cols.length>=4){await page.screenshot({path:path.join(OUT,shot)});shotDone=true}
     if(shotDone&&i>45)break;
     await sleep(90);
   }
   if(!shotDone)await page.screenshot({path:path.join(OUT,shot)});
   const sparks=[...seenCols],sparks2=[];
   await page.mouse.up();await sleep(400);
   const after=await ev(type=>{const m=curMines.find(m=>m.type===type);return m?mineResLeft(m).r:null},type);
   console.log('CHISPAS',type,JSON.stringify({golpe1:sparks,golpe2:sparks2,resAntes:pos.res,resDespues:after}));
   return{sparks:sparks.concat(sparks2),pos,after};
 }
 const types=await ev(()=>[...new Set(curMines.filter(m=>mineResLeft(m).r>0).map(m=>m.type))]);
 console.log('TIPOS en la cueva:',JSON.stringify(types));
 // preferir cobre (naranja) y otro bien distinto (oro/cristal/hierro...)
 const first=types.includes('cobre')?'cobre':types[0];
 let second=['oro','cristal','hierro','plata','acero','obsidiana','carbon'].find(t=>types.includes(t)&&t!==first)||types.find(t=>t!==first);
 const r1=await mineAndCapture(first,'3_chispas_'+first+'.png');
 // segundo mineral: buscar otra cueva con un mineral distinto y entrar
 // junto a esa mina (atajo de prueba DIOS declarado)
 if(!second){
   const found=await ev(first=>{
     for(const c of CAVES){
       if(!caveCache[c.idx])caveCache[c.idx]=buildCaveMap(c);
       const ms=(caveCache[c.idx].mines||[]).filter(m=>m.type!==first);
       const pref=['oro','cristal','hierro','plata','acero','obsidiana','carbon'];
       ms.sort((a,b)=>pref.indexOf(a.type)-pref.indexOf(b.type));
       if(ms.length)return{idx:c.idx,type:ms[0].type};
     }
     return null;
   },first);
   console.log('OTRA CUEVA para segundo mineral:',JSON.stringify(found));
   if(found){
     await ev(()=>{exitCave(1)});await sleep(1500);
     await ev(f=>{
       if(!caveCache[f.idx])caveCache[f.idx]=buildCaveMap(CAVES.find(c=>c.idx===f.idx));
       const mine=caveCache[f.idx].mines.find(m=>m.type===f.type);
       enterCave(f.idx,1,mine);
     },found);
     await sleep(1600);
     second=found.type;
     const t2=await ev(()=>({inCave,mines:curMines.map(m=>m.type)}));
     console.log('SEGUNDA CUEVA:',JSON.stringify(t2));
     await ev(()=>{setCamZoom(6);if(P){P.lamp=1;P.lampOn=1}});await sleep(500);
   }
 }
 chk('chispas en '+first+': hay partículas de chispa (k=g) tras el golpe',!!r1&&r1.sparks.length>=3,r1&&r1.sparks);
 const r2=second?await mineAndCapture(second,'4_chispas_'+second+'.png'):null;
 chk('chispas en '+second+': hay partículas de chispa tras el golpe',!!r2&&r2.sparks.length>=3,r2&&r2.sparks);
 if(r1&&r2){
   const c1=new Set(r1.sparks),c2=new Set(r2.sparks);
   const diff=[...c1].some(c=>!c2.has(c))||[...c2].some(c=>!c1.has(c));
   chk('colores de chispa distintos según mineral ('+first+' vs '+second+')',diff,{a:[...c1],b:[...c2]});
 }

 // Fuera de la cueva no debe gotear: salir y comprobar
 await ev(()=>{exitCave(1)});await sleep(1400);
 const out=await ev(()=>({inCave,drips:caveDrips.length}));
 chk('en superficie no hay goteo de cueva',!out.inCave&&out.drips===0,out);

 chk('cero errores de página/consola',errs.length===0,errs);
 const vid=page.video();
 await ctx.close();
 let vidPath=null;
 if(vid){vidPath=await vid.path();const dest=path.join(OUT,'goteo_chispas.webm');
   if(vidPath!==dest){fs.copyFileSync(vidPath,dest);vidPath=dest}}
 console.log(JSON.stringify({pass,fail,fps,video:vidPath,errs},null,1));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({pass,fail,fps,dripLog,types,first,second,errs},null,1));
 process.exit(fail?1:0);
})().catch(e=>{console.error('ERROR',e);process.exit(2)});
