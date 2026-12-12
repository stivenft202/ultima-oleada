// Verificación piloto charcos Pixelbolt (2026-12-11): lluvia sin
// charcos al principio; tras minutos de TIEMPO DE JUEGO (1 s real =
// 1 min de juego) se forman poco a poco; salpicadura al pisarlos
// caminando y corriendo; al cesar, secado lento sin desaparición
// brusca en pantalla. Modo DIOS, video. Sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_charcos_20261211');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
function check(n,ok,d){results.push({n,ok:!!ok});console.log((ok?'PASS':'FAIL')+' '+n+(d?' :: '+d:''))}
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_charcos',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},deviceScaleFactor:2,recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261211,'playa','supervivencia',{});gameMin=10*60;godMode=true;calmMode=true;Z.length=0;setCamZoom(2);const t=document.getElementById('toast');if(t)t.style.opacity='0';
  const px=Math.floor(P.x/T),py=Math.floor(P.y/T);
  for(let dy=-9;dy<=9;dy++)for(let dx=-11;dx<=11;dx++){M[py+dy][px+dx]=0;delete wallMat[(px+dx)+','+(py+dy)];paintTile(px+dx,py+dy)}
  window.__W={px,py};P.x=px*T+16;P.y=py*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
  window.__splashSeen=0;window.__ondaSeen=0;
  const _ps=puddleSplash;puddleSplash=function(x,y,b){window.__splashSeen++;return _ps(x,y,b)};
 });
 const shot=async(name)=>{await page.screenshot({path:path.join(OUT,name)});console.log('SHOT',name)};
 // FPS base en este entorno (no es la PC de Stiven)
 const fps=await ev(()=>new Promise(res=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else res(Math.round(n/2))};requestAnimationFrame(f)}));
 console.log('FPS entorno prueba:',fps);
 // 1) Lluvia forzada en DIOS (rueda del clima): sin charcos al principio
 await ev(()=>{setWeather('rain')});
 await sleep(2500);
 let st=await ev(()=>({n:puddles.length,rainMin:+rainAccumMin.toFixed(2),weather}));
 check('lluvia recién empezada: CERO charcos (no inmediatos)',st.n===0&&st.weather==='rain',JSON.stringify(st));
 await shot('1_lluvia_sin_charcos.png');
 // 2) Tras minutos de juego de lluvia sostenida aparecen poco a poco
 let t0=Date.now();
 for(let i=0;i<60;i++){st=await ev(()=>({n:puddles.length,rainMin:+rainAccumMin.toFixed(2),maxR:puddles.length?+Math.max(...puddles.map(q=>q.r)).toFixed(1):0}));if(st.n>=6)break;await sleep(500)}
 check('charcos tras minutos de juego de lluvia (umbral '+4+' min)',st.n>=6&&st.rainMin>=4,JSON.stringify(st)+' espera real '+((Date.now()-t0)/1000).toFixed(1)+'s');
 const r1=st.maxR;await sleep(3000);
 st=await ev(()=>({n:puddles.length,maxR:+Math.max(...puddles.map(q=>q.r)).toFixed(1),onda:puddleFx.filter(f=>f.kind==='onda').length}));
 check('crecen gradual (radio mayor tras seguir lloviendo)',st.maxR>r1,'r '+r1+' -> '+st.maxR+' n='+st.n);
 await shot('2_charcos_formados.png');
 // Exclusiones: agua, baldosa y refugio no admiten charco
 const excl=await ev(()=>{const px=window.__W.px,py=window.__W.py;const keep=M[py-5][px-5];
  M[py-5][px-5]=43;const water=puddleOk(px-5,py-5);
  M[py-5][px-5]=94;const floor=puddleOk(px-5,py-5);
  M[py-5][px-5]=0;const grass=puddleOk(px-5,py-5);
  M[py-5][px-5]=keep;paintTile(px-5,py-5);
  return{water,floor,grass}});
 check('sin charcos sobre agua ni baldosa; sí en hierba',excl.water===false&&excl.floor===false&&excl.grass===true,JSON.stringify(excl));
 // 3) Pisarlos: teletransportar junto al charco mayor y cruzar caminando y corriendo
 const target=await ev(()=>{const q=puddles.reduce((a,b)=>b.r>a.r?b:a);P.x=q.x-45;P.y=q.y-4;camX=P.x-VW/2;camY=P.y-VH/2;return{x:q.x,y:q.y,r:q.r}});
 await sleep(400);
 await page.keyboard.down('d');await sleep(2800);await page.keyboard.up('d');
 let sp=await ev(()=>window.__splashSeen);
 check('salpica al pisarlo caminando',sp>=1,'salpicaduras='+sp+' charco r='+target.r.toFixed(1));
 await shot('3_salpica_caminando.png');
 await ev((t)=>{P.x=t.x-55;P.y=t.y-4;camX=P.x-VW/2;camY=P.y-VH/2},target);
 await sleep(300);
 await page.keyboard.down('Shift');await page.keyboard.down('d');await sleep(2200);
 await page.keyboard.up('d');await page.keyboard.up('Shift');
 sp=await ev(()=>window.__splashSeen);
 check('salpica también corriendo',sp>=2,'salpicaduras totales='+sp);
 await shot('4_salpica_corriendo.png');
 // Zombi pisando charco (barato: ya implementado)
 const zsp=await ev((t)=>{spawnZAt(t.x-40,t.y-4,0);const z=Z[Z.length-1];z.sp=40;return Z.length},target);
 await sleep(2500);
 sp=await ev(()=>window.__splashSeen);
 check('zombi cercano también salpica al pisar',sp>=3,'salpicaduras totales='+sp+' zombis='+zsp);
 await ev(()=>{Z.length=0});
 // 4) Cesa la lluvia: secado lento, nada desaparece de golpe en pantalla
 const before=await ev(()=>{const q=puddles.reduce((a,b)=>b.r>a.r?b:a);P.x=q.x;P.y=q.y-30;camX=P.x-VW/2;camY=P.y-VH/2;return{n:puddles.length,on:puddles.filter(puddleOnScreen).length}});
 await ev(()=>{setWeather('sunny')});
 await sleep(4000);
 const after=await ev(()=>({n:puddles.length,on:puddles.filter(puddleOnScreen).length,maxR:+Math.max(...puddles.map(q=>q.r)).toFixed(1)}));
 check('al cesar: en pantalla siguen secándose lento (fuera de vista pueden retirarse)',after.on>=before.on&&after.maxR>4,JSON.stringify({before,after}));
 await shot('5_secado_lento.png');
 // Mínimo en pantalla: un charco casi seco mirándolo no se retira; fuera de vista sí
 const hold=await ev(()=>{const q=puddles[0];q.r=4.2;P.x=q.x;P.y=q.y-20;camX=P.x-VW/2;camY=P.y-VH/2;return{x:q.x,y:q.y}});
 await sleep(2500);
 const holdSt=await ev((h)=>({still:puddles.some(q=>Math.abs(q.x-h.x)<1&&Math.abs(q.y-h.y)<1)}),hold);
 check('charco casi seco EN pantalla no se desvanece frente al jugador',holdSt.still,JSON.stringify(holdSt));
 await ev((h)=>{P.x=h.x+40*T;P.y=h.y;camX=P.x-VW/2;camY=P.y-VH/2},hold);
 await sleep(2000);
 const goneSt=await ev((h)=>({still:puddles.some(q=>Math.abs(q.x-h.x)<1&&Math.abs(q.y-h.y)<1)}),hold);
 check('fuera de vista sí se retira al secarse',!goneSt.still,JSON.stringify(goneSt));
 // Botón DIOS 12
 const god12=await ev(()=>{puddles.length=0;rainAccumMin=0;weather='sunny';P.x=window.__W.px*T+16;P.y=window.__W.py*T+16;camX=P.x-VW/2;camY=P.y-VH/2;godBarAction(12);return{weather,rainMin:rainAccumMin}});
 check('botón DIOS 12 fuerza lluvia y adelanta formación',god12.weather==='rain'&&god12.rainMin>=6,JSON.stringify(god12));
 await sleep(3500);
 st=await ev(()=>({n:puddles.length}));
 check('con DIOS 12 los charcos empiezan a formarse sin esperar el clima',st.n>=1,JSON.stringify(st));
 await shot('6_dios12_charcos.png');
 check('cero errores de consola/página',errs.length===0,errs.slice(0,3).join(' | '));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({results,fps,errs},null,1));
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 console.log('RESULTADO',results.filter(r=>r.ok).length+'/'+results.length,'FPS',fps);
 await ctx.close();
 const vids2=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 for(const v of vids2){const dst=path.join(OUT,'charcos_lluvia_dios.webm');if(v!=='charcos_lluvia_dios.webm')fs.renameSync(path.join(OUT,v),dst);console.log('VIDEO',dst,fs.statSync(dst).size)}
})().catch(e=>{console.error(e);process.exit(1)});
