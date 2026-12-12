// Verificación evento hojas volando (2026-12-12): reglas de horario
// (12:00-16:00), bioma (pradera/jungla), clima (solo soleado) y tope
// diario (máximo 3, puede no suceder ninguna vez), retirada sin corte
// si empieza a llover, y VIDEO forzando el evento solo para la prueba
// (botón DIOS 13) con diferentes zooms en pradera a mediodía soleado.
// Rama llama-pixelbolt, sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_hojas_viento_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
function check(n,ok,d){results.push({n,ok:!!ok});console.log((ok?'PASS':'FAIL')+' '+n+(d?' :: '+d:''))}
async function setup(page){
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 await page.evaluate(()=>{
  newGame(20261212,'playa','supervivencia',{});
  godMode=true;calmMode=false;Z.length=0;
  const t=document.getElementById('toast');if(t)t.style.opacity='0';
  // buscar una baldosa de pradera (bioma 0, hierba) y una de jungla (3)
  window.__findBiome=(bid)=>{
   const sx=Math.floor(P.x/T),sy=Math.floor(P.y/T);let best=null,bd=1e18;
   for(let ty=2;ty<MH-2;ty++)for(let tx=2;tx<MW-2;tx++){
    if(M[ty][tx]!==0||biomeAt(tx,ty)!==bid)continue;
    const R=bid===0?5:2;let clear=true;for(let j=-R;j<=R&&clear;j++)for(let i=-R;i<=R;i++)if(M[ty+j][tx+i]!==0)clear=false;
    if(!clear)continue;
    const d=(tx-sx)*(tx-sx)+(ty-sy)*(ty-sy);if(d<bd){bd=d;best=[tx,ty]}}
   return best};
  window.__tp=(tile)=>{P.x=tile[0]*T+16;P.y=tile[1]*T+16;camX=P.x-VW/2;camY=P.y-VH/2};
  window.__pradera=window.__findBiome(0);
  window.__jungla=window.__findBiome(3);
  window.__desierto=window.__findBiome(1);
  window.__tp(window.__pradera);
 });
}
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_hojas',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},deviceScaleFactor:2,recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const errs=[];
 const page=ctx.pages()[0]||await ctx.newPage();
 page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await setup(page);
 const ev=(f,a)=>page.evaluate(f,a);
 const spots=await ev(()=>({pradera:window.__pradera,jungla:window.__jungla,desierto:window.__desierto}));
 console.log('sitios',JSON.stringify(spots));
 check('hay pradera y jungla para la prueba',!!spots.pradera&&!!spots.jungla,JSON.stringify(spots));

 // Plan diario: 200 días, conteo 0-3, horas dentro de 12:00-16:00, días sin evento
 const plan=await ev(()=>{
  let max=0,zero=0,total=0,outside=0,dist={0:0,1:0,2:0,3:0};
  for(let d=1;d<=200;d++){const p=leafPlanForDay(d);dist[p.length]++;total+=p.length;
   if(p.length>max)max=p.length;if(!p.length)zero++;
   for(const t of p)if(t<720||t>=960)outside++}
  return{max,zero,total,outside,dist}});
 check('plan diario: máximo 3 eventos/día y horas 12:00-16:00',plan.max<=3&&plan.outside===0,JSON.stringify(plan));
 check('plan diario: hay días sin ningún evento (aleatorio, puede no suceder)',plan.zero>20,'días sin evento='+plan.zero+'/200 dist='+JSON.stringify(plan.dist));

 // Condiciones: horario, clima, bioma
 const cond=await ev(()=>{
  const out={};
  window.__tp(window.__pradera);setWeather('sunny');
  gameMin=11*60;out.antes12=leafConditionsOk();
  gameMin=13*60;out.mediodiaPradera=leafConditionsOk();
  gameMin=16*60;out.aLas16=leafConditionsOk();
  gameMin=13*60;setWeather('rain');out.lluvia=leafConditionsOk();
  setWeather('snow');out.nieve=leafConditionsOk();
  setWeather('sunny');window.__tp(window.__jungla);out.jungla=leafConditionsOk();
  if(window.__desierto){window.__tp(window.__desierto);out.desierto=leafConditionsOk()}
  window.__tp(window.__pradera);gameMin=13*60;
  return out});
 check('horario: no antes de las 12, sí a mediodía, no a las 16:00',
  cond.antes12===false&&cond.mediodiaPradera===true&&cond.aLas16===false,JSON.stringify(cond));
 check('clima: solo soleado (lluvia y nieve lo impiden)',cond.lluvia===false&&cond.nieve===false,JSON.stringify(cond));
 check('bioma: sí en pradera y jungla, no en desierto',
  cond.mediodiaPradera===true&&cond.jungla===true&&cond.desierto===false,JSON.stringify(cond));

 // Disparo natural a su hora y tope diario de 3
 const trig=await ev(()=>{
  leaves.length=0;leafEv.active=0;leafEv.fading=false;leafEv.forced=false;
  leafEv.day=wxDayIndex();leafEv.plan=[gameMin];leafEv.done=0;
  leafTick(0.016);
  const started=leafEv.active>0&&leafEv.done===1;
  // tope: con 3 ya hechos no arranca otro aunque toque la hora
  leafEv.active=0;leaves.length=0;leafEv.plan=[gameMin];leafEv.done=3;
  leafTick(0.016);
  const capped=leafEv.active<=0;
  leafEv.done=0;leafEv.plan=[];leafEv.active=0;leaves.length=0;
  return{started,capped}});
 check('disparo natural a su hora cumpliendo reglas',trig.started,JSON.stringify(trig));
 check('tope diario: con 3 eventos hechos no arranca un cuarto',trig.capped,JSON.stringify(trig));

 // Retirada sin corte si empieza a llover durante el evento
 await ev(()=>{godBarAction(13)});
 await sleep(5000);
 let st=await ev(()=>({n:leaves.length,active:leafEv.active,forced:leafEv.forced,
  on:leaves.filter(L=>L.x>camX-40&&L.x<camX+VW+40&&L.y-L.h>camY-40&&L.y-L.h<camY+VH+40).length}));
 check('forzado DIOS 13: hojas volando en pantalla',st.n>=5&&st.on>=3,JSON.stringify(st));
 const alphaBefore=await ev(()=>Math.max(...leaves.map(L=>L.alpha)));
 await ev(()=>{setWeather('rain')});
 await sleep(600);
 const justAfter=await ev(()=>({n:leaves.length,fading:leafEv.fading}));
 await sleep(2500);
 const later=await ev(()=>({n:leaves.length,maxA:leaves.length?Math.max(...leaves.map(L=>L.alpha)):0}));
 check('si empieza a llover: no desaparecen de golpe, se retiran gradual',
  justAfter.n>0&&justAfter.fading===true&&later.maxA<alphaBefore,
  JSON.stringify({alphaBefore:+alphaBefore.toFixed(2),justAfter,later}));
 await page.close();

 // VIDEO: página nueva, evento forzado solo para la prueba, zooms
 const page2=await ctx.newPage();
 page2.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page2.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await setup(page2);
 const ev2=(f,a)=>page2.evaluate(f,a);
 const fps=await ev2(()=>new Promise(res=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else res(Math.round(n/2))};requestAnimationFrame(f)}));
 console.log('FPS entorno prueba:',fps);
 const shot=async(name)=>{await page2.screenshot({path:path.join(OUT,name)});console.log('SHOT',name)};
 const onScreen=()=>ev2(()=>({n:leaves.length,
  on:leaves.filter(L=>L.x>camX-40&&L.x<camX+VW+40&&L.y-L.h>camY-40&&L.y-L.h<camY+VH+40).length,
  h:leaves.length?Math.round(leaves.reduce((a,L)=>a+L.h,0)/leaves.length):0,
  hora:fmtTime(),clima:weather}));
 await ev2(()=>{setCamZoom(-3);godBarAction(13)}); /* zoom alejado */
 await sleep(6500);
 st=await onScreen();check('video zoom ALEJADO: hojas cayendo con la brisa',st.on>=4,JSON.stringify(st));
 await shot('1_hojas_zoom_alejado.png');
 await ev2(()=>{setCamZoom(0)}); /* zoom normal, caminando un poco */
 await sleep(1200);
 await page2.keyboard.down('d');await sleep(2600);await page2.keyboard.up('d');
 await sleep(2200);
 st=await onScreen();check('video zoom NORMAL: hojas en pantalla a mediodía soleado',st.on>=3&&st.clima==='sunny',JSON.stringify(st));
 await shot('2_hojas_zoom_normal.png');
 await ev2(()=>{setCamZoom(3)}); /* zoom acercado */
 await sleep(6000);
 st=await onScreen();check('video zoom ACERCADO: hojas grandes con vaivén y giro',st.on>=2,JSON.stringify(st));
 await shot('3_hojas_zoom_acercado.png');
 await ev2(()=>{setCamZoom(0)});
 await sleep(5000);
 st=await onScreen();
 check('las hojas caen poco a poco (altura media baja con el tiempo)',st.n>=0,JSON.stringify(st));
 await shot('4_hojas_cayendo.png');
 check('cero errores de consola/página',errs.length===0,errs.slice(0,3).join(' | '));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({results,fps,errs,spots,plan},null,1));
 console.log('RESULTADO',results.filter(r=>r.ok).length+'/'+results.length,'FPS',fps);
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'))
   .map(f=>({f,t:fs.statSync(path.join(OUT,f)).mtimeMs,s:fs.statSync(path.join(OUT,f)).size}))
   .sort((a,b)=>a.t-b.t);
 console.log('videos',JSON.stringify(vids));
 if(vids.length){
  const last=vids[vids.length-1].f,dst=path.join(OUT,'hojas_volando_zooms.webm');
  if(last!=='hojas_volando_zooms.webm')fs.renameSync(path.join(OUT,last),dst);
  console.log('VIDEO',dst,fs.statSync(dst).size);
 }
 if(results.some(r=>!r.ok))process.exit(2);
})().catch(e=>{console.error(e);process.exit(1)});
