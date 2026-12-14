// Muestra espuma y olas de playa (2026-12-14, aprobada por Stiven).
// Escena forzada declarada: teletransporte a un tramo de costa sur,
// mediodía fijo y modo DIOS solo para estar quieto mirando la orilla.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/espuma_olas_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(n,ok,x)=>{results.push({n,ok});console.log(ok?'OK  ':'FAIL',n,x?JSON.stringify(x):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_espuma_'+Date.now(),{
  args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],
  viewport:{width:1280,height:720},
  recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof drawSeaFoam==='function',{timeout:60000});
 await page.waitForTimeout(1500);await page.keyboard.press('Enter');await page.waitForTimeout(500);
 const spot=await page.evaluate(()=>{
  window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);
  newGame(20261214,'playa','supervivencia');godMode=true;gameMin=11*60;
  // punto de costa más al sur, jugador en la arena mirando al mar
  let best=coastPts[0];for(const p of coastPts)if(p[1]>best[1])best=p;
  P.x=best[0];P.y=best[1]-46;P.hp=P.maxhp||100;
  if(typeof camX!=='undefined'){camX=P.x-VW/2;camY=P.y-VH/2}
  return{coast:best,px:P.x,py:P.y,foamOn:SEA_FOAM_ON};
 });
 console.log('spot',JSON.stringify(spot));
 await page.waitForTimeout(900);
 // muestreo del alcance durante >1 ciclo completo (3,6 s)
 const samples=[];
 for(let k=0;k<22;k++){
  const s=await page.evaluate(()=>({reach:_seaFoamStats.reach,chunks:_seaFoamStats.chunks,bubbles:_seaFoamStats.bubbles,cycle:_seaFoamStats.cycle}));
  samples.push(s);await page.waitForTimeout(220);
 }
 const reaches=samples.map(s=>s.reach);
 const rMin=Math.min(...reaches),rMax=Math.max(...reaches);
 check('ola sube sobre la arena y se retira al agua (alcance varía)',
  rMax>=14&&rMin<=0&&rMax-rMin>=18,{rMin,rMax});
 check('tope de trazos: tramos<=90 y burbujitas<=42',
  samples.every(s=>s.chunks<=90&&s.bubbles<=42&&s.chunks>0),
  {maxChunks:Math.max(...samples.map(s=>s.chunks)),maxBubbles:Math.max(...samples.map(s=>s.bubbles))});
 check('ciclo de 3,6 s por tiempo real',samples.every(s=>s.cycle===3.6),{cycle:samples[0].cycle});
 // capturas en tres momentos del ciclo
 await page.screenshot({path:OUT+'/01_ola_en_la_orilla.png'});
 await page.waitForTimeout(1300);
 await page.screenshot({path:OUT+'/02_ola_retirandose.png'});
 await page.waitForTimeout(1500);
 await page.screenshot({path:OUT+'/03_ola_subiendo.png'});
 // personaje parado donde llega la espuma: no debe quedar tapado
 await page.evaluate(()=>{let best=coastPts[0];for(const p of coastPts)if(p[1]>best[1])best=p;
  P.x=best[0]+60;P.y=best[1]-8;camX=P.x-VW/2;camY=P.y-VH/2});
 await page.waitForTimeout(1600);
 await page.screenshot({path:OUT+'/04_personaje_en_la_espuma.png'});
 // reversibilidad: apagar la bandera vuelve a las líneas punteadas
 const rev=await page.evaluate(()=>{SEA_FOAM_ON=false;return SEA_FOAM_ON});
 await page.waitForTimeout(500);
 await page.screenshot({path:OUT+'/05_reversible_lineas_viejas.png'});
 await page.evaluate(()=>{SEA_FOAM_ON=true});
 check('reversible con SEA_FOAM_ON=false',rev===false,{rev});
 check('cero errores',errs.length===0,errs.slice(0,5));
 const vid=page.video();
 await ctx.close();
 if(vid){const vp=await vid.path();fs.renameSync(vp,OUT+'/video_espuma_olas.webm');console.log('video',OUT+'/video_espuma_olas.webm')}
 const pass=results.every(r=>r.ok);
 console.log(pass?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 process.exit(pass?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
