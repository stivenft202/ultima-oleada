// Verificación incendio de muros de madera (2026-12-11):
// zombi ardiendo tocando muro de madera 2,5 s -> incendia el tile;
// llama Pixelbolt por fases en el tile; salto a UN vecino a los 40-60 s
// (reloj acelerado en la prueba, rango real muestreado en código);
// deterioro 1,5/s y restos con cenizas; piedra nunca; lluvia apaga
// muro aislado; guardado/carga; video completo. Sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_muro_incendio_20261211');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
function check(n,ok,d){results.push({n,ok:!!ok});console.log((ok?'PASS':'FAIL')+' '+n+(d?' :: '+d:''))}
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_muro_incendio',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},deviceScaleFactor:2,recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261211,'playa','supervivencia',{});gameMin=10*60;weather='sunny';wxManual=true;godMode=true;calmMode=true;setCamZoom(2);const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 // Arena: fila de 5 muros de madera sobre el jugador
 const arena=await ev(()=>{
  const px=Math.floor(P.x/T),py=Math.floor(P.y/T);
  for(let dy=-7;dy<=7;dy++)for(let dx=-8;dx<=8;dx++){M[py+dy][px+dx]=0;delete wallMat[(px+dx)+','+(py+dy)];paintTile(px+dx,py+dy)}
  window.__W={px,py,ty:py-2};
  for(let dx=-2;dx<=2;dx++){const tx=px+dx,ty=py-2,k=tx+','+ty;M[ty][tx]=90;wallMat[k]='madera';wallRot[k]=0;wallHp[k]=120;wallMax[k]=120;paintTile(tx,ty);paintTile(tx,ty-1);paintTile(tx,ty+1)}
  P.x=px*T+16;P.y=(py+1)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
  Z.length=0;spawnZAt(px*T+16,(py-1)*T+14,0);const z=Z[Z.length-1];
  z.sp=0;z.hp=100000;z.dir=0;igniteZombie(z,120);z.burnDps=0.01; /* prueba: que no muera quemado */
  return {px,py};
 });
 const shot=async(name)=>{await page.screenshot({path:path.join(OUT,name)});console.log('SHOT',name)};
 const zoom=async(name)=>{const p=await ev(()=>{const r=document.getElementById('c').getBoundingClientRect();const wx=window.__W.px*T+16,wy=window.__W.ty*T+16;return{x:r.left+(wx-camX)*r.width/VW,y:r.top+(wy-camY)*r.height/VH}});
  await page.screenshot({path:path.join(OUT,name),clip:{x:Math.max(0,p.x-260),y:Math.max(0,p.y-300),width:520,height:460}});console.log('SHOT',name,JSON.stringify(p))};
 await sleep(600);await zoom('0_contacto_zombi_muro.png');
 // Contacto sostenido -> incendio a los ~2,5 s
 let t0=Date.now(),st=null;
 for(let i=0;i<50;i++){st=await ev(()=>({n:wallBurn.length,w:wallBurn[0]?{tx:wallBurn[0].tx,ty:wallBurn[0].ty,phase:wallBurn[0].phase,spreadAt:wallBurn[0].spreadAt}:null,ct:Z[0]?Z[0].wallFireT:null}));if(st.n>=1)break;await sleep(150)}
 const contactS=(Date.now()-t0)/1000;
 check('contacto 2,5 s de juego incendia el tile de madera (reloj real headless más lento)',st.n===1&&contactS>2.2&&contactS<4.2,'t='+contactS.toFixed(2)+'s '+JSON.stringify(st));
 check('spreadAt sorteado en 40-60',st.w&&st.w.spreadAt>=40&&st.w.spreadAt<60,JSON.stringify(st.w));
 await zoom('1_muro_fase1.png');
 // Rango real de propagación: 300 muestras de la función
 const samples=await ev(()=>{let mn=1e9,mx=-1;for(let i=0;i<300;i++){const v=wallFireSpreadDelay();mn=Math.min(mn,v);mx=Math.max(mx,v)}return{mn,mx}});
 check('wallFireSpreadDelay 300 muestras en [40,60)',samples.mn>=40&&samples.mx<60,JSON.stringify(samples));
 // Deterioro medido: hp baja ~1,5/s
 const m1=await ev(()=>({hp:wallHp[wallBurn[0].tx+','+wallBurn[0].ty],t:wallBurn[0].t}));
 await sleep(2000);
 const m2=await ev(()=>({hp:wallHp[wallBurn[0].tx+','+wallBurn[0].ty],t:wallBurn[0].t}));
 const dps=(m1.hp-m2.hp)/Math.max(.01,m2.t-m1.t);
 check('deterioro ~1,5 hp/s de juego',dps>1.2&&dps<1.8,'hp '+m1.hp.toFixed(2)+' -> '+m2.hp.toFixed(2)+' en '+(m2.t-m1.t).toFixed(2)+'s juego, dps='+dps.toFixed(2));
 // Fase 2 natural (3 s desde incendio; ya pasaron ~2 s de medición)
 let ph=null;for(let i=0;i<30;i++){ph=await ev(()=>wallBurn[0]?wallBurn[0].phase:null);if(ph===2)break;await sleep(200)}
 check('llama del tile fase 2 a los 3 s',ph===2,'phase='+ph);
 await zoom('2_muro_fase2.png');
 // Tirada fase 3: acelerar reloj del tile a 9,95 s y forzar tirada alta
 await ev(()=>{wallBurn[0].t=9.95;window.__rnd=Math.random;Math.random=()=>0.99;setTimeout(()=>{Math.random=window.__rnd},700)});
 await sleep(900);
 const ph3=await ev(()=>({phase:wallBurn[0].phase,roll:wallBurn[0].roll}));
 check('tirada alta a los 10 s -> fase 3 en el tile',ph3.phase===3&&ph3.roll>5,JSON.stringify(ph3));
 await zoom('3_muro_fase3.png');await sleep(1200);
 // Propagación: acelerar reloj del tile hasta justo antes de su spreadAt
 const before=await ev(()=>{const w=wallBurn[0];const sa=w.spreadAt;w.t=sa-0.3;return{sa,n:wallBurn.length}});
 await sleep(1600);
 const after=await ev(()=>({n:wallBurn.length,tiles:wallBurn.map(w=>w.tx+','+w.ty+' f'+w.phase)}));
 check('salta a UN vecino de madera al llegar a spreadAt (40-60 s)',after.n===before.n+1,'spreadAt='+before.sa.toFixed(1)+' '+JSON.stringify(after));
 await zoom('4_salto_vecino.png');await sleep(1500);
 // Sonido: sin zombi ardiendo, el bucle sigue por los muros
 await ev(()=>{Z.length=0});
 await sleep(700);
 const snd=await ev(()=>burnLoopState());
 check('bucle de arder suena por muros (sin zombis)',snd.playing&&snd.walls>=1&&snd.count===0,JSON.stringify(snd));
 // Restos: bajar hp del primer tile a 2 (atajo declarado) y ver caída+cenizas
 const rest=await ev(()=>{const w=wallBurn[0]||{tx:window.__W.px,ty:window.__W.ty};if(M[w.ty][w.tx]===90)wallHp[w.tx+','+w.ty]=0.5;return{tx:w.tx,ty:w.ty}});
 await sleep(3000);
 const restSt=await ev((r)=>({tile:M[r.ty][r.tx],ash:Object.keys(wallAsh),burning:wallBurn.length}),rest);
 check('al caer quedan restos (91 + cenizas)',restSt.tile===91&&restSt.ash.includes(rest.tx+','+rest.ty),JSON.stringify(restSt));
 await zoom('5_restos_cenizas.png');await sleep(1200);
 // Piedra nunca: zombi ardiendo tocando muro de piedra 3,5 s
 await ev(()=>{const{px,py}=window.__W;wallBurn.length=0;const tx=px+5,ty=py-2,k=tx+','+ty;
  M[ty][tx]=90;wallMat[k]='piedra';wallRot[k]=0;wallHp[k]=300;wallMax[k]=300;paintTile(tx,ty);
  window.__stone=[tx,ty];window.__igniteStone=igniteWall(tx,ty);
  Z.length=0;spawnZAt(tx*T+16,(ty+1)*T+14,0);const z=Z[Z.length-1];z.sp=0;z.hp=100000;z.dir=0;igniteZombie(z,120);z.burnDps=0.01;
  P.x=tx*T+16;P.y=(py+1)*T+16;camX=P.x-VW/2;camY=P.y-VH/2});
 await sleep(3800);
 const stone=await ev(()=>({n:wallBurn.length,ignite:window.__igniteStone}));
 check('muro de piedra NO se incendia por contacto ni directo',stone.n===0&&stone.ignite===false,JSON.stringify(stone));
 await zoom('6_piedra_no_arde.png');
 // Lluvia apaga muro aislado
 await ev(()=>{Z.length=0;const{px,py}=window.__W;const tx=px-5,ty=py-2,k=tx+','+ty;
  M[ty][tx]=90;wallMat[k]='madera';wallRot[k]=0;wallHp[k]=120;wallMax[k]=120;paintTile(tx,ty);
  wallBurn.length=0;igniteWall(tx,ty);setWeather('rain');P.x=tx*T+16;P.y=(py+1)*T+16;camX=P.x-VW/2;camY=P.y-VH/2});
 await sleep(600);
 const rain1=await ev(()=>wallBurn.length);
 let rain2=rain1;for(let i=0;i<40&&rain2>0;i++){await sleep(400);rain2=await ev(()=>wallBurn.length)}
 check('lluvia apaga muro aislado a los ~3 s',rain1===1&&rain2===0,'antes='+rain1+' despues='+rain2);
 await ev(()=>{setWeather('sunny')});
 // Guardado/carga: muro ardiendo + cenizas persisten (supervivencia)
 const sv=await ev(()=>{const{px,py}=window.__W;igniteWall(px-1,py-2);
  const ok=saveSurvSlot(0);const burnBefore=wallBurn.map(w=>w.tx+','+w.ty);
  wallBurn.length=0;wallAsh={};const ok2=loadSurvSlot(0,'supervivencia');
  return{ok,ok2,burnBefore,burnAfter:wallBurn.map(w=>w.tx+','+w.ty),ashAfter:Object.keys(wallAsh)}});
 check('guardado/carga conserva muro ardiendo y cenizas',sv.ok&&sv.ok2&&sv.burnAfter.length>=1&&sv.ashAfter.length>=1,JSON.stringify(sv));
 await sleep(800);await shot('7_pantalla_final.png');
 console.log('ERRORES',JSON.stringify(errs));
 check('cero errores de página/consola',errs.length===0,errs.join(' | ').slice(0,300));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify(results,null,2));
 const fails=results.filter(r=>!r.ok);
 console.log(fails.length?('FALLOS: '+fails.length):'TODO PASS ('+results.length+' checks)');
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 console.log('VIDEO',JSON.stringify(vids));
 process.exit(fails.length?1:0);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
