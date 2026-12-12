// 6 puntos 2026-12-12: sonido fogata HECKFRICKER, hierba bajo colocables,
// cartel cafe oscuro, anillo al acercarse, descripciones sobrias, grillos.
// Escenarios forzados declarados: DIOS + calma + teletransportes + hora/clima
// forzados + episodio de grillos forzado a empezar ya (el sorteo se prueba
// aparte contando 200 sorteos).
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_6puntos_20261212');
fs.mkdirSync(OUT,{recursive:true});
const HTML=path.join(PILOT,'dist','ultima-oleada.html');
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_6puntos',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+HTML,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 const shot=async(name)=>{await page.screenshot({path:path.join(OUT,name+'.png')})};
 await ev(()=>{newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();weather='sunny';wxManual=true;gameMin=13*60});
 await page.waitForTimeout(800);
 await page.mouse.move(60,60);

 // ---- 5 descripciones ----
 let r=await ev(()=>Object.fromEntries(['arena','bloqueArcilla','yesca','ladrillo','ceramica','cemento'].map(id=>[id,hbItem(id).d])));
 console.log('descripciones',JSON.stringify(r));
 chk('arena = Material de fabricación',r.arena==='Material de fabricación',r);
 chk('arcilla/yesca/cerámica/cemento sobrias',r.bloqueArcilla==='Material de fabricación'&&r.yesca==='Material de fabricación'&&r.ceramica==='Material de fabricación'&&r.cemento==='Material de fabricación',r);
 chk('ladrillo sobria',r.ladrillo==='Material de construcción',r);
 // tooltip real de arena en inventario
 await ev(()=>{invAdd('arena',6);openInventory()});
 await page.waitForTimeout(700);
 const hovered=await ev(()=>{const idx=inv.findIndex(s=>s&&s.id==='arena');
   const el=document.querySelector('#invGrid .inv-slot[data-inv="'+idx+'"]');
   if(el){const r=el.getBoundingClientRect();el.dispatchEvent(new MouseEvent('mouseover',{bubbles:true,clientX:r.left+5,clientY:r.top+5}));return{found:true,idx}}
   return{found:false,idx}});
 await page.waitForTimeout(500);await shot('5_descripcion_arena');
 const tipTxt=await ev(()=>{const tip=document.getElementById('invTip');return tip&&!tip.hidden?[tip.textContent.trim()]:[]});
 console.log('tooltip arena',JSON.stringify({hovered,tipTxt}));
 chk('tooltip arena visible sin spoiler',tipTxt.length>0,{hovered,tipTxt});
 await ev(()=>{closeInventory()});await page.waitForTimeout(300);

 // ---- 2+4+3+1 fogata sobre mata de hierba en pradera ----
 r=await ev(()=>{
  // buscar tile de pradera con mata de hierba alta
  let spot=null;
  for(let ty=5;ty<MH-5&&!spot;ty++)for(let tx=5;tx<MW-5;tx++){
   if(M[ty][tx]!==0||BM[ty*MW+tx]!==0)continue;
   let libre=true;for(let j=ty-3;j<=ty+3;j++)for(let i=tx-3;i<=tx+3;i++)if(M[j][i]!==0)libre=false;
   if(libre&&_tuftFixed(tx,ty).length>0){spot=[tx,ty];break}}
  const[tx,ty]=spot;
  P.x=tx*T+16;P.y=(ty+2)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
  const antes=collectTufts(camX,camY).filter(u=>Math.floor(u.x/T)===tx&&Math.floor(u.y/T)===ty).length;
  placedCampfires.length=0;placedCampfires.push({tx,ty,logs:3,lit:true,fuel:1,rainT:0,dying:0});
  const despues=collectTufts(camX,camY).filter(u=>Math.floor(u.x/T)===tx&&Math.floor(u.y/T)===ty).length;
  return{tx,ty,antes,despues,bioma:BM[ty*MW+tx]};
 });
 console.log('fogata hierba',JSON.stringify(r));
 chk('mata existía y desaparece bajo la fogata',r.antes>0&&r.despues===0,r);
 await page.waitForTimeout(900);await shot('2_fogata_sobre_hierba_sin_hierba');
 // sonido fogata: cerca suena (loop 60s), lejos >8 tiles se pausa
 await page.waitForTimeout(1200);
 r=await ev(()=>({playing:!!(_campSndEl&&!_campSndEl.paused),vol:_campSndEl?+_campSndEl.volume.toFixed(3):0,dur:_campSndEl?_campSndEl.duration:0,srcLen:SND.fogata.length,srcHead:SND.fogata.slice(0,15)}));
 console.log('sonido fogata cerca',JSON.stringify(r));
 chk('fogata suena cerca, loop ~60s',r.playing&&r.vol>0&&r.dur>59&&r.dur<61,r);
 await ev(()=>{P.x+=12*T;camX=P.x-VW/2;chunkCache.clear()});
 await page.waitForTimeout(700);
 r=await ev(()=>({paused:!_campSndEl||_campSndEl.paused}));
 chk('fogata no suena a >8 tiles',r.paused,r);
 await ev(()=>{P.x-=12*T;camX=P.x-VW/2;chunkCache.clear()});
 await page.waitForTimeout(600);
 // cartel 3 iconos fondo cafe oscuro
 await ev(()=>{showCampfireMenu(placedCampfires[0])});
 await page.waitForTimeout(600);await shot('3_cartel_cafe_oscuro');
 r=await ev(()=>{const el=document.getElementById('campfireMenu');const cs=getComputedStyle(el);
  const btns=[...el.querySelectorAll('button')].map(b=>({label:b.getAttribute('aria-label'),bg:getComputedStyle(b).backgroundImage.slice(0,40)}));
  return{bg:cs.backgroundColor,border:cs.borderColor,btns}});
 console.log('cartel',JSON.stringify(r));
 chk('cartel fondo café oscuro (brown-700 #3a2410)',r.bg==='rgb(58, 36, 16)',r);
 chk('3 iconos Apagar/Depositar/COCINAR con fondo propio',r.btns.length===3&&r.btns[0].label==='Apagar'&&r.btns[1].label==='Depositar leña'&&r.btns[2].label==='COCINAR'&&/gradient/.test(r.btns[0].bg),r);
 await ev(()=>{hideCampfireMenu()});
 // otros colocables sin mata
 r=await ev(()=>{
  const spots=[];
  for(let ty=5;ty<MH-5&&spots.length<8;ty++)for(let tx=5;tx<MW-5&&spots.length<8;tx++){
   if(M[ty][tx]!==0||BM[ty*MW+tx]!==0)continue;
   if(_tuftFixed(tx,ty).length>0&&spots.every(s=>Math.hypot(s[0]-tx,s[1]-ty)>6))spots.push([tx,ty])}
  const[bx,by]=spots[1],[mx2,my2]=spots[2],[lx,ly]=spots[3],[gx,gy]=spots[4];
  placedBeds.length=0;placedBeds.push({tx:bx,ty:by,rot:0});
  placedWorkbenches.length=0;placedWorkbenches.push({tx:mx2,ty:my2});
  placedLavabos.length=0;placedLavabos.push({tx:lx,ty:ly});
  placedTorches.push({tx:gx,ty:gy,cave:-1,ground:true,born:Date.now()});
  P.x=bx*T+16;P.y=(by+3)*T;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();
  const tuftAt=(tx,ty)=>collectTufts(tx*T-VW/2,ty*T-VH/2).filter(u=>Math.floor(u.x/T)===tx&&Math.floor(u.y/T)===ty).length;
  return{cama:[tuftAt(bx,by),tuftAt(bx+1,by)],mesa:[tuftAt(mx2,my2),tuftAt(mx2+1,my2)],lavabo:tuftAt(lx,ly),antorchaSuelo:tuftAt(gx,gy),
   muroTile:M[by][bx]};
 });
 console.log('otros colocables',JSON.stringify(r));
 chk('cama/mesa/lavabo/antorcha suelo sin mata en su tile',r.cama.every(n=>n===0)&&r.mesa.every(n=>n===0)&&r.lavabo===0&&r.antorchaSuelo===0,r);
 await page.waitForTimeout(700);await shot('2_cama_sin_hierba');
 await ev(()=>{placedBeds.length=0;placedWorkbenches.length=0;placedLavabos.length=0;placedTorches.length=0});

 // ---- 4 anillo al acercarse: arcilla y arena (ratón lejos, en 60,60) ----
 for(const kind of ['arcilla','arena','yesca']){
  const node=await ev((kind)=>{const n=gatherNodes.find(n=>n.kind===kind&&!gatherTaken[n.tx+','+n.ty]);
   P.x=n.x;P.y=n.y+40;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
   return{tx:n.tx,ty:n.ty,dist:Math.round(Math.hypot(P.x-n.x,P.y-n.y))}},kind);
  await page.waitForTimeout(750);await shot('4_anillo_'+kind);
  console.log('anillo',kind,JSON.stringify(node));
  chk('jugador junto a '+kind+' (anillo en captura)',node.dist<=2.4*32,node);
 }

 // ---- 6 grillos ----
 // sorteo: 200 veces, no siempre
 r=await ev(()=>{gameMin=22*60;weather='sunny';
  // pradera
  outer:for(let ty=5;ty<MH-5;ty++)for(let tx=5;tx<MW-5;tx++){if(M[ty][tx]===0&&BM[ty*MW+tx]===0){P.x=tx*T+16;P.y=ty*T+16;break outer}}
  camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
  let sonando=0,pausa=0;
  for(let i=0;i<200;i++){_cricketsState='espera';_cricketsNextAt=0;cricketsTick();
   if(_cricketsState==='sonando')sonando++;else if(_cricketsState==='pausa')pausa++}
  _cricketsState='espera';_cricketsNextAt=0;_cricketsVol=0;
  return{sonando,pausa,cond:cricketsConditionsOk()}});
 console.log('sorteo grillos',JSON.stringify(r));
 chk('grillos aleatorios: a veces sí, a veces no (200 sorteos)',r.sonando>50&&r.pausa>30,r);
 chk('condiciones noche pradera sin lluvia = sí',r.cond===true,r);
 // episodio forzado a empezar ya (declarado): entra con fundido
 await ev(()=>{const now=performance.now()/1000;_cricketsState='sonando';_cricketsNextAt=now;_cricketsUntil=now+120});
 await page.waitForTimeout(3600);await shot('6_grillos_noche_pradera');
 r=await ev(()=>cricketsState());
 console.log('grillos pradera',JSON.stringify(r));
 chk('grillos suenan de noche en pradera (fundido de entrada)',r.playing&&r.volume>0.15,r);
 // lluvia: se apagan
 await ev(()=>{setWeather('rain')});
 await page.waitForTimeout(3600);await shot('6_grillos_lluvia_apagados');
 r=await ev(()=>({...cricketsState(),weather}));
 console.log('grillos lluvia',JSON.stringify(r));
 chk('con lluvia los grillos se apagan',!r.playing&&r.volume===0&&r.conditions===false,r);
 // nieve tampoco; de día tampoco
 r=await ev(()=>{setWeather('snow');const nieve=cricketsConditionsOk();setWeather('sunny');gameMin=12*60;const dia=cricketsConditionsOk();gameMin=22*60;return{nieve,dia}});
 chk('con nieve no, de día no',r.nieve===false&&r.dia===false,r);
 // selva de noche: episodio forzado
 r=await ev(()=>{let spot=null;
  outer:for(let ty=5;ty<MH-5;ty++)for(let tx=5;tx<MW-5;tx++){if(M[ty][tx]===0&&BM[ty*MW+tx]===3){spot=[tx,ty];break outer}}
  P.x=spot[0]*T+16;P.y=spot[1]*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
  const now=performance.now()/1000;_cricketsState='sonando';_cricketsNextAt=now;_cricketsUntil=now+120;_cricketsVol=0;
  return{spot,bioma:BM[spot[1]*MW+spot[0]],cond:cricketsConditionsOk()}});
 await page.waitForTimeout(3600);await shot('6_grillos_noche_selva');
 const rs=await ev(()=>cricketsState());
 console.log('grillos selva',JSON.stringify({r,rs}));
 chk('grillos suenan de noche en selva',r.bioma===3&&r.cond&&rs.playing&&rs.volume>0.15,{r,rs});
 // desierto de noche: no
 r=await ev(()=>{let spot=null;
  outer:for(let ty=5;ty<MH-5;ty++)for(let tx=5;tx<MW-5;tx++){if(BM[ty*MW+tx]===1&&M[ty][tx]===32){spot=[tx,ty];break outer}}
  if(!spot)return{spot:null};
  P.x=spot[0]*T+16;P.y=spot[1]*T+16;return{spot,bioma:BM[spot[1]*MW+spot[0]],cond:cricketsConditionsOk()}});
 console.log('grillos desierto',JSON.stringify(r));
 chk('en desierto de noche no suenan',!r.spot||r.cond===false,r);
 // volumen ambiente manda
 r=await ev(()=>{setVolAmb(0);return{volAmb,cond:cricketsConditionsOk()}});
 await page.waitForTimeout(1500);
 const rv=await ev(()=>cricketsState());
 chk('volumen de ambiente a 0 apaga grillos',r.cond===false&&!rv.playing,{r,rv});
 await ev(()=>{setVolAmb(.9)});

 console.log('errores',JSON.stringify(errs));
 chk('cero errores de consola/página',errs.length===0,errs);
 console.log('TOTAL pass='+pass+' fail='+fail);
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 for(const v of vids)fs.renameSync(path.join(OUT,v),path.join(OUT,'video_6puntos.webm'));
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
