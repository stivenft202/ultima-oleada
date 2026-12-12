// 5 órdenes de Stiven 2026-12-12: arrastre dos manos sin pegar al cursor,
// lanzacohetes 1 disparo + recarga R de 3 s con animación, rifle=escopeta,
// recarga lanzallamas 2 s con sonido propio derivado.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_5ordenes_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_5ordenes',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 const center=async sel=>{const b=await (await page.$(sel)).boundingBox();return{x:b.x+b.width/2,y:b.y+b.height/2}};
 const invCenter=id=>ev(id=>{const i=inv.findIndex(s=>s&&s.id===id);const el=[...document.querySelectorAll('#invGrid .inv-slot')].find(e=>+e.dataset.inv===i);if(!el)return null;const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,inv:i}},id);
 async function dragReal(from,to,shotMid){
   await page.mouse.move(from.x,from.y);await sleep(250);
   await page.mouse.down();await sleep(200);
   await page.mouse.move((from.x+to.x)/2,(from.y+to.y)/2,{steps:10});await sleep(250);
   if(shotMid)await page.screenshot({path:path.join(OUT,shotMid)});
   await page.mouse.move(to.x,to.y,{steps:10});await sleep(300);
   await page.mouse.up();await sleep(450);
 }

 /* ---------- arranque DIOS/oleadas, sin zombis ---------- */
 await ev(()=>{newGame(20261212,'playa','oleadas');godMode=true;calmMode=true;Z.length=0;hordeQueue=[];syncGodBadge();gameMin=12*60;weather='sunny';});
 await sleep(800);

 /* ---------- 1 ARRASTRE: dos manos en ambas, arrastrar otra encima ---------- */
 // Escopeta (dos manos) en ambas + pistola y katana en inventario
 let st=await ev(()=>{inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);
   godTransfer('esc',1);godTransfer('pistol',1);godTransfer('katana',1);godTransfer('rif',1);
   equipToHand('esc',1);syncInv();
   return{h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id],inv:inv.filter(Boolean).map(s=>s.id)}});
 chk('preparación: escopeta dos manos en ambas ranuras',st.h[0]==='esc'&&st.h[1]==='esc',st);
 await ev(()=>openInventory());await sleep(600);
 await page.screenshot({path:path.join(OUT,'1a_inventario_escopeta_dos_manos.png')});
 // Arrastrar la PISTOLA (una mano) desde inventario a la ranura de mano 0
 let from=await invCenter('pistol');let to=await center('#hotbar .slot[data-slot="0"]');
 await dragReal(from,to,'1b_arrastrando_pistola_encima.png');
 st=await ev(()=>({h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id],dragId,dragFromType,
   ghostHidden:$('hbGhost').hidden,escInv:invCount('esc'),pistolInv:invCount('pistol')}));
 chk('1a pistola soltada en mano 0 y escopeta FUERA de ambas manos',st.h[0]==='pistol'&&!st.h[1],st);
 chk('1a la escopeta NO se pegó al cursor (sin drag ni fantasma)',st.dragId===null&&st.ghostHidden===true,st);
 chk('1a escopeta sigue en inventario x1, pistola x1 (sin duplicar/perder)',st.escInv===1&&st.pistolInv===1,st);
 await page.mouse.move(900,200);await sleep(500);
 await page.screenshot({path:path.join(OUT,'1c_tras_soltar_sin_pegarse_al_cursor.png')});

 // Otra vez: escopeta dos manos y arrastrar RIFLE (dos manos) encima
 st=await ev(()=>{hotbar[0]=null;hotbar[1]=null;syncInv();equipToHand('esc',0);syncInv();
   return{h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id]}});
 chk('preparación 2: escopeta otra vez en ambas',st.h[0]==='esc'&&st.h[1]==='esc',st);
 await sleep(400);
 from=await invCenter('rif');to=await center('#hotbar .slot[data-slot="1"]');
 await dragReal(from,to,null);
 st=await ev(()=>({h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id],dragId,ghostHidden:$('hbGhost').hidden,
   escInv:invCount('esc'),rifInv:invCount('rif')}));
 chk('1b rifle (dos manos) ocupa ambas y escopeta sale sin pegarse',st.h[0]==='rif'&&st.h[1]==='rif'&&st.dragId===null&&st.ghostHidden,st);
 chk('1b sin duplicar/perder (esc x1, rif x1)',st.escInv===1&&st.rifInv===1,st);
 await page.screenshot({path:path.join(OUT,'1d_rifle_dos_manos_escopeta_en_inventario.png')});

 // Inventario LLENO: 30 ranuras ocupadas, arrastrar katana sobre el rifle
 st=await ev(()=>{const fill=['log','tablon','piedra','arena','cemento','fibra','tela','carbon','yesca','ceramica'];
   let k=0;for(let i=0;i<INV_N;i++){if(!inv[i])inv[i]={id:fill[k++%fill.length],n:1}}
   syncInv();return{llenas:inv.filter(Boolean).length,h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id]}});
 chk('preparación 3: inventario lleno 30/30 con rifle en ambas manos',st.llenas===30&&st.h[0]==='rif',st);
 await sleep(400);
 from=await invCenter('katana');to=await center('#hotbar .slot[data-slot="0"]');
 await dragReal(from,to,null);
 st=await ev(()=>({h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id],dragId,ghostHidden:$('hbGhost').hidden,
   rifInv:invCount('rif'),katInv:invCount('katana'),llenas:inv.filter(Boolean).length}));
 chk('1c inventario lleno: katana en una mano, rifle sale sin pegarse y NO se pierde',st.h[0]==='katana'&&!st.h[1]&&st.dragId===null&&st.rifInv===1&&st.katInv===1,st);
 await page.screenshot({path:path.join(OUT,'1e_inventario_lleno_katana_rifle_guardado.png')});
 await ev(()=>closeInventory());await sleep(400);

 /* ---------- datos base 2/3/4/5 ---------- */
 const datos=await ev(()=>({magCohete:WP[11].mag,relCohete:WP[11].rel,relLlama:WP[10].rel,magLlama:WP[10].mag,
   sndRifle:WP[3].snd,sndEscopeta:WP[1].snd,
   effMagCoheteConMejora:(()=>{const o=P.upg.mag[11];P.upg.mag[11]=3;const v=effMag(11);P.upg.mag[11]=o;return v})(),
   effRelCoheteConMejora:(()=>{const o=P.upg.rel[11];P.upg.rel[11]=3;const v=effRel(11);P.upg.rel[11]=o;return v})(),
   effRelLlamaConMejora:(()=>{const o=P.upg.rel[10];P.upg.rel[10]=3;const v=effRel(10);P.upg.rel[10]=o;return v})(),
   tipCohete:hbItem('lanzacohetes'),tipLlama:hbItem('lanzallamas'),
   sndCoheteRecarga:!!SND.lanzacohetes_recarga,sndLlamaRecarga:!!SND.lanzallamas_recarga}));
 chk('2 cargador lanzacohetes = 1 (también con mejora de cargador)',datos.magCohete===1&&datos.effMagCoheteConMejora===1,datos);
 chk('3 recarga lanzacohetes = 3 s (también con mejora)',datos.relCohete===3&&datos.effRelCoheteConMejora===3,datos);
 chk('5 recarga lanzallamas = 2 s (también con mejora), depósito 100',datos.relLlama===2&&datos.effRelLlamaConMejora===2&&datos.magLlama===100,datos);
 chk('4 sonido rifle = sonido escopeta (mismo snd)',datos.sndRifle==='shotgunShot'&&datos.sndRifle===datos.sndEscopeta,datos);
 chk('tooltip lanzacohetes dice Cargador 1 / Dos manos',/Cargador 1/.test(datos.tipCohete.d)&&datos.tipCohete.hands==='Dos manos',datos.tipCohete);
 chk('tooltip lanzallamas dice Depósito 100 / Dos manos',/Depósito 100/.test(datos.tipLlama.d)&&datos.tipLlama.hands==='Dos manos',datos.tipLlama);
 chk('sonidos de recarga registrados (cohete y lanzallamas)',datos.sndCoheteRecarga&&datos.sndLlamaRecarga,datos);
 // Duraciones reales dentro del navegador (Audio metadata)
 const dur=await ev(async()=>{const d=k=>new Promise(r=>{const a=new Audio(SND[k]);a.onloadedmetadata=()=>r(+a.duration.toFixed(3));a.onerror=()=>r(-1);setTimeout(()=>r(-2),4000)});
   return{coheteRecarga:await d('lanzacohetes_recarga'),llamaRecarga:await d('lanzallamas_recarga'),escopetaDisparo:await d('shotgunShot')}});
 chk('duración sonido recarga cohete = 3,000 s',Math.abs(dur.coheteRecarga-3)<0.01,dur);
 chk('duración sonido recarga lanzallamas = 2,000 s',Math.abs(dur.llamaRecarga-2)<0.01,dur);
 console.log('DURACIONES navegador',JSON.stringify(dur));

 /* ---------- 2+3 CICLO LANZACOHETES con clic y R reales ---------- */
 // Sin DIOS para que la munición cuente de verdad; calmMode sigue (sin zombis)
 st=await ev(()=>{godMode=false;calmMode=true;Z.length=0;syncGodBadge();
   inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);
   invAdd('lanzacohetes',1);invAdd('cohete',3);invAdd('lanzallamas',1);invAdd('combustible',100);
   P.mag[11]=1;P.res[11]=3;P.mag[10]=100;P.res[10]=100;P.cd=0;P.rl=0;
   equipToHand('lanzacohetes',1);syncInv();
   return{wi:P.wi,ammo:P.ammo,res:resOf(11),h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id]}});
 chk('preparación cohete: equipado dos manos, 1 cargado, reserva 3',st.wi===11&&st.ammo===1&&st.res===3,st);
 await ev(()=>setCamZoom(4));await sleep(500);
 await page.mouse.move(1050,300);await sleep(900);
 await page.screenshot({path:path.join(OUT,'2a_lanzacohetes_apuntando.png')});
 // Tooltip en la ranura de mano
 const hb1=await center('#hotbar .slot[data-slot="1"]');
 await page.mouse.move(hb1.x,hb1.y);await sleep(600);
 await page.screenshot({path:path.join(OUT,'2b_tooltip_lanzacohetes.png')});
 await page.mouse.move(1050,300);await sleep(400);
 // DISPARO 1 (clic real)
 const t0=Date.now();
 await page.mouse.down();await sleep(120);await page.mouse.up();
 await sleep(700);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),res:resOf(11),balas:Bu.length}));
 chk('2 tras disparar: cargador 0 y NO recarga solo (rl=0)',st.ammo===0&&st.rl===0,st);
 await page.screenshot({path:path.join(OUT,'2c_tras_disparo_sin_recarga_automatica.png')});
 // Clic con cargador vacío: no dispara ni recarga solo
 await page.mouse.down();await sleep(120);await page.mouse.up();await sleep(500);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2)}));
 chk('2 clic vacío: sigue 0 y sin recargar (espera la R)',st.ammo===0&&st.rl===0,st);
 // RECARGA con R real: medir 3 s, capturas de la animación, intento de disparo en medio
 await page.keyboard.press('r');
 const tR=Date.now();await sleep(350);
 st=await ev(()=>({rl:+P.rl.toFixed(2),rlTot:P.rlTot,ammo:P.ammo}));
 chk('3 R arranca recarga de 3 s',st.rlTot===3&&st.rl>2.2&&st.rl<=3,st);
 await page.screenshot({path:path.join(OUT,'3a_recarga_bajando_tubo.png'),clip:{x:440,y:140,width:400,height:400}});
 await sleep(550); // cogiendo el cohete
 await page.screenshot({path:path.join(OUT,'3b_recarga_cogiendo_cohete.png'),clip:{x:440,y:140,width:400,height:400}});
 // Intento de disparo DURANTE la recarga (antes de que acabe): no sale cohete
 const antes=await ev(()=>({balas:Bu.length,rl:+P.rl.toFixed(2)}));
 await page.mouse.down();await sleep(120);await page.mouse.up();await sleep(200);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),balas:Bu.length}));
 chk('3 no puede disparar durante la recarga',antes.rl>0.4&&st.ammo===0&&st.rl>0&&st.balas<=antes.balas,{antes,st});
 await sleep(450); // metiendo/empujando el cohete
 await page.screenshot({path:path.join(OUT,'3c_recarga_metiendo_cohete.png'),clip:{x:440,y:140,width:400,height:400}});
 await sleep(450);
 await page.screenshot({path:path.join(OUT,'3d_recarga_empujando.png'),clip:{x:440,y:140,width:400,height:400}});
 // Esperar a que termine y medir cuánto tardó desde la R (reloj real)
 let finR=0;for(let i=0;i<50;i++){const r=await ev(()=>P.rl);if(r<=0){finR=Date.now()-tR;break}await sleep(120)}
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),res:resOf(11)}));
 console.log('RECARGA COHETE ms desde R hasta cargado:',finR);
 chk('3 al terminar (~3 s reales): 1 cohete cargado y reserva baja a 2',st.ammo===1&&st.rl===0&&st.res===2&&finR>=2700&&finR<=4600,{st,finR});
 await page.screenshot({path:path.join(OUT,'3e_recarga_terminada_apuntando.png')});
 // DISPARO 2 + RECARGA 2
 await page.mouse.move(1050,300);await sleep(300);
 await page.mouse.down();await sleep(120);await page.mouse.up();await sleep(700);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2)}));
 chk('2 segundo disparo: cargador 0 otra vez',st.ammo===0&&st.rl===0,st);
 await page.keyboard.press('r');await sleep(3600);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),res:resOf(11)}));
 chk('2 segunda recarga R: cargado 1, reserva 1',st.ammo===1&&st.rl===0&&st.res===1,st);
 // Sin munición: vaciar reserva, disparar y R no recarga
 await ev(()=>{P.res[11]=0;P.cd=0});
 await page.mouse.down();await sleep(120);await page.mouse.up();await sleep(700);
 await page.keyboard.press('r');await sleep(700);
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),res:resOf(11)}));
 chk('2 sin cohetes en reserva: R NO recarga',st.ammo===0&&st.rl===0&&st.res===0,st);
 await page.screenshot({path:path.join(OUT,'2d_sin_cohetes_no_recarga.png')});

 /* ---------- 5 RECARGA LANZALLAMAS 2 s ---------- */
 st=await ev(()=>{hotbar[0]=null;hotbar[1]=null;syncInv();equipToHand('lanzallamas',1);
   P.mag[10]=40;P.ammo=40;P.res[10]=100;P.cd=0;P.rl=0;syncInv();P.ammo=40;
   return{wi:P.wi,ammo:P.ammo,h:[hotbar[0]&&hotbar[0].id,hotbar[1]&&hotbar[1].id]}});
 chk('preparación lanzallamas: dos manos, depósito 40/100',st.wi===10&&st.ammo===40,st);
 const hbL=await center('#hotbar .slot[data-slot="1"]');
 await page.mouse.move(hbL.x,hbL.y);await sleep(600);
 await page.screenshot({path:path.join(OUT,'5a_tooltip_lanzallamas.png')});
 await page.mouse.move(1050,300);await sleep(400);
 await page.keyboard.press('r');const tL=Date.now();await sleep(350);
 st=await ev(()=>({rl:+P.rl.toFixed(2),rlTot:P.rlTot}));
 chk('5 R lanzallamas: recarga de 2 s',st.rlTot===2&&st.rl>1.2&&st.rl<=2,st);
 await page.screenshot({path:path.join(OUT,'5b_recargando_lanzallamas.png'),clip:{x:440,y:140,width:400,height:400}});
 let finL=0;for(let i=0;i<50;i++){const r=await ev(()=>P.rl);if(r<=0){finL=Date.now()-tL;break}await sleep(120)}
 st=await ev(()=>({ammo:P.ammo,rl:+P.rl.toFixed(2),res:resOf(10)}));
 console.log('RECARGA LANZALLAMAS ms desde R hasta lleno:',finL);
 chk('5 al terminar (~2 s reales): depósito lleno 100, reserva 40',st.ammo===100&&st.rl===0&&st.res===40&&finL>=1700&&finL<=3600,{st,finL});

 /* ---------- 4 RIFLE dispara (sonido = escopeta, verificado en datos) ---------- */
 st=await ev(()=>{invAdd('rif',1);invAdd('esc',1);hotbar[0]=null;hotbar[1]=null;syncInv();
   equipToHand('rif',1);P.mag[3]=8;P.ammo=8;P.cd=0;P.rl=0;return{wi:P.wi,snd:WP[P.wi].snd}});
 await page.mouse.move(1050,300);await sleep(500);
 await page.mouse.down();await sleep(120);await page.mouse.up();await sleep(600);
 const rif=await ev(()=>({ammo:P.ammo}));
 chk('4 rifle dispara normal (8->7) con snd de escopeta',st.snd==='shotgunShot'&&rif.ammo===7,{st,rif});
 await page.screenshot({path:path.join(OUT,'4_rifle_disparando.png')});

 chk('cero errores de consola/página',errs.length===0,errs.slice(0,5));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({pass,fail,errs,datos,dur},null,1));
 console.log('RESULTADO pass='+pass+' fail='+fail);
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 if(vids.length)fs.renameSync(path.join(OUT,vids[0]),path.join(OUT,'5ordenes.webm'));
 console.log('video',vids);
 process.exit(fail?1:0);
})().catch(e=>{console.error('ERROR',e);process.exit(2)});
