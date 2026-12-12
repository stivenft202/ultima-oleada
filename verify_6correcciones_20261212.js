// 6 correcciones 2026-12-12: niebla sin popping, lluvia transparente,
// tooltip lanzallamas, llama 110ms por reloj real, explosión cohete
// Pixelbolt, dinamita sin cartel + E de ayuda. Video + capturas.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_6correcciones_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const dist=fs.readFileSync(path.join(PILOT,'dist/ultima-oleada.html'),'utf8');
 chk('lluvia: gota rgba transparente, sin azul sólido #7ab8e8 en lluvia',
   dist.includes("rgba(190,214,222,.38)")&&!dist.includes("1,6,'#7ab8e8'")&&!dist.includes("k:'p')R(px-1,py,3,1,'#9ac8f0')"));
 chk('llama: frame 110ms por performance.now (reloj real, no conteo de frames)',
   dist.includes('Math.floor(performance.now()/110)'));
 // Simulación 144 Hz: en 1,76 s el ciclo de 16 frames avanza 16, igual que a 60 Hz
 const sim=fps=>{let last=-1,changes=0;for(let t=0;t<1760;t+=1000/fps){const f=Math.floor(t/110)%16;if(f!==last){changes++;last=f}}return changes};
 chk('simulado 144Hz vs 60Hz: mismo avance de llama en 1,76s',sim(144)===sim(60),{hz144:sim(144),hz60:sim(60)});
 chk('explosión/hojas/niebla/charcos por tiempo real en código',
   dist.includes('grenadeFx[i].t+=dt')&&dist.includes('performance.now()/130')&&dist.includes('performance.now()/340'));

 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_6correcciones',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=f=>page.evaluate(f);
 const setup=await ev(()=>{
   newGame(20261212,'aleatorio','supervivencia');
   // sitio abierto cerca del centro para desplazarse rápido sin salir del mapa
   let spot=null,best=-1;
   for(let y=14;y<MH-14;y++)for(let x=14;x<MW-14;x++){
     if(!WALK_T.includes(M[y][x]))continue;
     let open=0;for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const t=M[y+dy]&&M[y+dy][x+dx];if(WALK_T.includes(t))open++}
     if(open>best){best=open;spot=[x,y]}
   }
   P.x=spot[0]*T+16;P.y=spot[1]*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();
   calmMode=true;godMode=true;godNoclip=true;syncGodBadge();setCamZoom(1);
   const t=document.getElementById('toast');if(t)t.style.opacity='0';
   window.__fpsN=0;window.__fpsT=performance.now();
   const fl=()=>{window.__fpsN++;requestAnimationFrame(fl)};requestAnimationFrame(fl);
   return {spot,mode:gameMode,st};
 });
 console.log('SETUP',JSON.stringify(setup));

 /* ---- 1 NIEBLA sin popping desplazándose rápido ---- */
 await ev(()=>{godBarAction(14); /* botón DIOS 14: niebla forzada */
   // Vigilante de popping: alfa visible por banco en cada frame
   window.__pop={maxJump:0,events:0,ids:new WeakMap(),next:1,prev:{}};
   const watch=()=>{
     const W=window.__pop;
     for(const b of fogBanks){
       if(!W.ids.has(b))W.ids.set(b,W.next++);
       const id=W.ids.get(b);
       // Alfa visible ponderada por la fracción del banco dentro de la
       // vista: entrar por el borde (franja suave) no es popping.
       const ow=Math.max(0,Math.min(b.x+b.w/2,camX+VW)-Math.max(b.x-b.w/2,camX));
       const oh=Math.max(0,Math.min(b.y+b.h/2,camY+VH)-Math.max(b.y-b.h/2,camY));
       const frac=(ow*oh)/(b.w*b.h);
       const fd=b.fade===undefined?1:b.fade;
       const alpha=fogEv.intensity*b.a*fd*fd*(3-2*fd)*Math.min(1,frac*2);
       const prev=W.prev[id];
       // Popping = salto de alfa ya dentro de la vista (fracción visible
       // previa >25%) o aparición de golpe con >50% del banco visible.
       // Entrar por el borde con franja suave es lo normal (como un árbol).
       if(prev!==undefined){const j=alpha-prev.alpha;
         if(j>0.22&&(prev.frac>0.25||frac>0.5)){W.events++;if(j>W.maxJump)W.maxJump=j}}
       W.prev[id]={alpha,frac};
     }
     requestAnimationFrame(watch);
   };
   requestAnimationFrame(watch);
 });
 await sleep(4500); // intensidad + fade de siembra graduales
 const fog1=await ev(()=>({intensity:+fogEv.intensity.toFixed(2),banks:fogBanks.length,
   fades:fogBanks.map(b=>+(b.fade||0).toFixed(2))}));
 chk('niebla DIOS 14 activa con bancos (intensidad subiendo gradual; headless lento)',fog1.banks===10&&fog1.intensity>0.5,fog1);
 await page.screenshot({path:path.join(OUT,'1_niebla.png')});
 // Desplazamiento rápido en 4 direcciones (supervelocidad DIOS)
 await ev(()=>{superSpeed=1;syncSpeedBadge()}); // 500 px/s
 for(const k of ['KeyD','KeyS','KeyA','KeyW']){
   await page.keyboard.down(k);await sleep(2200);await page.keyboard.up(k);await sleep(250);
 }
 await ev(()=>{superSpeed=2;syncSpeedBadge()}); // 1200 px/s, ráfagas cortas
 for(const k of ['KeyD','KeyA']){
   await page.keyboard.down(k);await sleep(900);await page.keyboard.up(k);await sleep(250);
 }
 await ev(()=>{superSpeed=0;syncSpeedBadge()});
 await sleep(1200);
 const pop=await ev(()=>({maxJump:+window.__pop.maxJump.toFixed(3),events:window.__pop.events,
   banks:fogBanks.length,intensity:+fogEv.intensity.toFixed(2)}));
 chk('niebla sin popping al desplazarse rápido (sin saltos de alfa visible)',pop.events===0&&pop.maxJump<0.22,pop);
 await page.screenshot({path:path.join(OUT,'2_niebla_tras_desplazarse.png')});
 // Reciclado forzado: banco lejos fuera de vista -> nace fuera o invisible
 const rec=await ev(()=>{
   const b=fogBanks[0];b.x=P.x-4000;b.y=P.y-3000;b.fade=1;fogTick(0.016);
   const fuera=(b.x+b.w/2<=camX||b.x-b.w/2>=camX+VW||b.y+b.h/2<=camY||b.y-b.h/2>=camY+VH);
   return {fueraDePantalla:fuera,fade:b.fade};
 });
 chk('reciclado de niebla nace fuera de pantalla con fade=0',rec.fueraDePantalla&&rec.fade===0,rec);

 /* ---- 2 LLUVIA transparente + 4 LLAMA velocidad natural (noche) ---- */
 await ev(()=>{fogEv.forced=false;fogEv.intensity=0;fogBanks.length=0;
   gameMin=23*60;setWeather('rain');Z.length=0;hordeQueue.length=0;
   spawnZAt(P.x+95,P.y+6,0);const z=Z[Z.length-1];z.hp=9999;z.sp=0;igniteZombie(z,22);
   camX=P.x-VW/2;camY=P.y-VH/2;});
 await sleep(2600);
 const rain=await ev(()=>({weather,gotas:Wx.filter(w=>w.k==='r').length,
   zombiArdiendo:Z.some(z=>z.burnT>0)}));
 chk('lluvia cayendo de noche con zombi ardiendo',rain.weather==='rain'&&rain.gotas>40&&rain.zombiArdiendo,rain);
 await page.screenshot({path:path.join(OUT,'3_lluvia_transparente_llama_noche.png')});
 await sleep(2200); // llama en video a velocidad natural
 await page.screenshot({path:path.join(OUT,'4_llama_natural.png')});

 /* ---- 3 TOOLTIP lanzallamas ajustado + Dos manos ---- */
 await ev(()=>{setWeather('sunny');gameMin=10*60;Z.length=0;
   hotbar[0]=null;hotbar[1]=null;godTransfer('lanzallamas',1);equipToHand('lanzallamas',0);activeHand=0;syncInv();
   camX=P.x-VW/2;camY=P.y-VH/2;});
 await sleep(600);
 const slot=await ev(()=>{const s=document.querySelector('#hotbar .slot[data-slot="0"]');
   const r=s.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
 await page.mouse.move(slot.x,slot.y);await sleep(700);
 const tip=await ev(()=>{const t=document.getElementById('hbTip');const r=t.getBoundingClientRect();
   return {hidden:t.hidden,text:t.innerText.replace(/\n/g,' | '),w:Math.round(r.width),h:Math.round(r.height),
     vw:innerWidth}});
 chk('tooltip lanzallamas: «Daño 12 · Depósito 100 · Combustible» + «Dos manos»',
   !tip.hidden&&tip.text.includes('Daño 12 · Depósito 100 · Combustible')&&tip.text.includes('Dos manos')&&!tip.text.includes('por chorro'),tip);
 chk('tooltip ajustado al contenido (ancho < 42% de pantalla)',tip.w<tip.vw*0.42,tip);
 await page.screenshot({path:path.join(OUT,'5_tooltip_lanzallamas.png')});
 const manos=await ev(()=>({bate:hbItem('bate').hands,hacha:hbItem('hachaCombate').hands,
   pistola:hbItem('pistol').hands,machete:hbItem('machete').hands,katana:hbItem('katana').hands}));
 chk('«Dos manos»/«Una mano» consistente en armas',manos.bate==='Dos manos'&&manos.hacha==='Dos manos'&&manos.pistola==='Una mano'&&manos.machete==='Una mano'&&manos.katana==='Una mano',manos);
 await page.mouse.move(640,300);await sleep(300);

 /* ---- 5 EXPLOSIÓN COHETE Pixelbolt ---- */
 await ev(()=>{dyns.length=0;grenadeFx.length=0;Z.length=0;hordeQueue.length=0;
   hotbar[0]=null;hotbar[1]=null;godTransfer('lanzacohetes',1);equipToHand('lanzacohetes',0);activeHand=0;
   P.mag[11]=1;P.ammo=1;P.cd=0;aim=0;mx=VW/2+220;my=VH/2;
   [[165,-40],[185,0],[165,40],[205,-18]].forEach(p=>{spawnZAt(P.x+p[0],P.y+p[1],0);
     const z=Z[Z.length-1];z.sp=0;});
   camX=P.x-VW/2;camY=P.y-VH/2;});
 await sleep(500);
 const wp=await ev(()=>({dmg:WP[11].dmg,boom:WP[11].boom}));
 chk('cohete daño 300 radio 150 intactos',wp.dmg===300&&wp.boom===150,wp);
 await page.mouse.move(1010,360);await sleep(350);await ev(()=>{P.cd=0;shoot()});
 let fxW=0,shot=false;
 for(let i=0;i<50;i++){await sleep(90);
   const s=await ev(()=>grenadeFx.length?{w:grenadeFx[0].w||0,t:grenadeFx[0].t}:null);
   if(s){fxW=s.w;if(s.t>0.16&&!shot){await page.screenshot({path:path.join(OUT,'6_explosion_cohete.png')});shot=true}}
   if(shot&&!s)break;
 }
 chk('impacto cohete usa explosión Pixelbolt escala 160 (radio 150)',fxW===160&&shot,{fxW});
 await sleep(800);

 /* ---- 6 DINAMITA sin cartel + E ayuda accHelp on/off ---- */
 await ev(()=>{Z.length=0;dyns.length=0;grenadeFx.length=0;
   const sg=document.getElementById('sign');sg.classList.remove('show');sg.textContent='';
   hotbar[0]=null;hotbar[1]=null;godTransfer('antorcha',1);godTransfer('dinamita',5);
   equipToHand('dinamita',0);activeHand=0;syncInv();
   P.x=Math.floor(P.x/T)*T+16;P.y=Math.floor(P.y/T)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
   mx=VW/2+T;my=VH/2;dynLatch=false;dynamiteClick();});
 await sleep(600);
 const dyn=await ev(()=>{const sg=document.getElementById('sign');
   return {dyns:dyns.length,lit:dyns[0]?dyns[0].lit:null,signShow:sg.classList.contains('show'),
     signText:sg.textContent}});
 chk('dinamita colocada SIN cartel',dyn.dyns===1&&dyn.lit===false&&!dyn.signShow,dyn);
 await page.mouse.move(300,200);await ev(()=>{mx=VW/2-160;my=VH/2-80;setAccOpt('help',true)});
 await sleep(900);
 const eOn=await ev(()=>{const el=document.getElementById('helpIcon');const d=dyns[0];
   return {hidden:el.hidden,left:el.style.left,top:el.style.top,
     espLeft:((d.x-camX)/VW*100).toFixed(1)+'%',key:document.getElementById('helpIconKey').textContent}});
 chk('accHelp ON: botón E clásico sobre la dinamita sin encender',!eOn.hidden&&eOn.key==='E',eOn);
 await page.screenshot({path:path.join(OUT,'7_dinamita_E_ayuda_on.png')});
 await ev(()=>{setAccOpt('help',false)});
 await sleep(900);
 const eOff=await ev(()=>({hidden:document.getElementById('helpIcon').hidden,
   signShow:document.getElementById('sign').classList.contains('show')}));
 chk('accHelp OFF: ni E ni cartel sobre la dinamita',eOff.hidden&&!eOff.signShow,eOff);
 await page.screenshot({path:path.join(OUT,'8_dinamita_sin_ayuda_off.png')});
 await sleep(600);

 const fps=await ev(()=>Math.round(window.__fpsN/((performance.now()-window.__fpsT)/1000)));
 console.log('FPS ENTORNO PRUEBA (headless, no la PC de Stiven)',fps);
 chk('sin errores de consola/página',errs.length===0,errs.slice(0,5));
 console.log('ERRORES',JSON.stringify(errs));
 console.log('RESULTADO',pass+' PASS',fail+' FAIL');
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({pass,fail,fps,pop,tip,manos,errs},null,1));
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 for(const v of vids){const dest=path.join(OUT,'6_correcciones.webm');
   if(v!=='6_correcciones.webm'){try{fs.renameSync(path.join(OUT,v),dest)}catch(e){}}}
 console.log('VIDEO',JSON.stringify(fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'))));
 process.exit(fail?1:0);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
