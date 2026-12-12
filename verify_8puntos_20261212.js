// Orden 8 puntos (2026-12-12) puntos 1,3,4,5,6,7,8: llama fogata
// pequeña, recetas normales, arcilla/yesca/arena en grupitos con E,
// tooltip TRONCOS sobre hierba, iconos IA sin texto ni title.
// Escenarios forzados declarados: DIOS + calma + teletransportes.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_8puntos_20261212');
fs.mkdirSync(OUT,{recursive:true});
const HTML=path.join(PILOT,'dist','ultima-oleada.html');
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_8puntos',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+HTML,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 const shot=async(name)=>{await page.screenshot({path:path.join(OUT,name+'.png')})};
 await ev(()=>{newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();weather='sunny';gameMin=13*60});
 await page.waitForTimeout(800);

 // ---- 4/5/6 sitios y grupitos (conteo sobre el mapa generado) ----
 let r=await ev(()=>{
  const by={};for(const n of gatherNodes)by[n.kind]=(by[n.kind]||0)+1;
  const nearFresh=(x,y)=>{for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++){const t=M[j]&&M[j][i];if(t===37||t===39||t===40||t===43)return true}return false};
  const arena=gatherNodes.filter(n=>n.kind==='arena');
  const arc=gatherNodes.filter(n=>n.kind==='arcilla');
  const yes=gatherNodes.filter(n=>n.kind==='yesca');
  const clustered=(list)=>list.filter(n=>list.some(m=>m!==n&&Math.hypot(m.tx-n.tx,m.ty-n.ty)<=4)).length;
  return{by,
   arenaTiles:[...new Set(arena.map(n=>M[n.ty][n.tx]))],
   arenaPlaya:arena.filter(n=>M[n.ty][n.tx]===20).length,
   arenaDesierto:arena.filter(n=>M[n.ty][n.tx]===32).length,
   arenaEnGrupo:clustered(arena)+'/'+arena.length,
   arcillaMal:arc.filter(n=>M[n.ty][n.tx]===20||M[n.ty][n.tx]===32||BM[n.ty*MW+n.tx]===1||!(nearFresh(n.tx,n.ty)||(BM[n.ty*MW+n.tx]===5&&M[n.ty][n.tx]===41))).length,
   arcillaEnGrupo:clustered(arc)+'/'+arc.length,
   yescaMal:yes.filter(n=>!((M[n.ty][n.tx]===0&&BM[n.ty*MW+n.tx]!==5&&BM[n.ty*MW+n.tx]!==6)||M[n.ty][n.tx]===32)).map(n=>[n.tx,n.ty,M[n.ty][n.tx],BM[n.ty*MW+n.tx]]),
   yescaEnGrupo:clustered(yes)+'/'+yes.length,
   dios:['arena','yesca','bloqueArcilla'].map(id=>[id,GOD_ITEMS.includes(id)])};
 });
 console.log('nodos',JSON.stringify(r));
 chk('arena solo playa(20)/desierto(32), en ambos',r.arenaTiles.every(t=>t===20||t===32)&&r.arenaPlaya>0&&r.arenaDesierto>0,r);
 chk('arcilla solo orillas río/lago/pantano',r.arcillaMal===0&&r.by.arcilla>40,r.by);
 chk('yesca superficie sitios secos',r.yescaMal.length===0&&r.by.yesca>60,r.yescaMal);
 chk('arena/yesca/bloqueArcilla en DIOS',r.dios.every(d=>d[1]),r.dios);

 // recoger con E cada montoncito (teletransporte declarado)
 for(const [kind,item] of [['arcilla','bloqueArcilla'],['arena','arena'],['yesca','yesca']]){
  const node=await ev((kind)=>{const n=gatherNodes.find(n=>n.kind===kind&&!gatherTaken[n.tx+','+n.ty]);
   P.x=n.x;P.y=n.y+18;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
   return{tx:n.tx,ty:n.ty,tile:M[n.ty][n.tx],antes:invCount(kind==='arcilla'?'bloqueArcilla':kind)}},kind);
  await page.waitForTimeout(650);
  await shot('montoncito_'+kind);
  await page.keyboard.press('e');await page.waitForTimeout(450);
  const after=await ev((item)=>invCount(item),item);
  chk(kind+' se recoge con E (+'+(after-node.antes)+')',after>node.antes,{node,after});
 }

 // ---- 5 yesca en cuevas ----
 r=await ev(()=>{let total=0,conYesca=0;for(const c of CAVES){const b=buildCaveMap(c,1);const y=(b.gather||[]).filter(n=>n.kind==='yesca').length;total+=y;if(y>0)conYesca++}
  return{cuevas:CAVES.length,conYesca,totalYesca:total}});
 console.log('cuevas',JSON.stringify(r));
 chk('yesca aleatoria en cuevas',r.conYesca>=Math.ceil(r.cuevas*0.6)&&r.totalYesca>0,r);
 // recoger yesca dentro de una cueva con E
 const caveIdx=await ev(()=>{for(const c of CAVES){const b=buildCaveMap(c,1);if((b.gather||[]).some(n=>n.kind==='yesca'))return c.idx}return -1});
 await ev((i)=>{enterCave(i,1)},caveIdx);
 await page.waitForTimeout(1200);
 r=await ev(()=>{const n=curGather.find(n=>n.kind==='yesca');
   if(n){P.x=n.x;P.y=n.y+18;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;return{antes:invCount('yesca'),enCueva:inCave}}return null});
 await page.waitForTimeout(700);await shot('yesca_cueva');
 await page.keyboard.press('e');await page.waitForTimeout(450);
 const yesAfter=await ev(()=>invCount('yesca'));
 chk('yesca de cueva se recoge con E',r&&yesAfter>r.antes,{r,yesAfter});
 await ev(()=>{exitCave(1)});await page.waitForTimeout(1300);

 // ---- 3 recetas fabricación normal ----
 r=await ev(()=>{
  const get=o=>RECIPES.find(x=>x.out===o);
  const desc=hbItem('fogata').d;
  // fabricar de verdad: ladrillo x2 con arcilla x3, cerámica x2 con arcilla x2
  invAdd('bloqueArcilla',5);invAdd('fibra',4);invAdd('piedra',2);invAdd('arena',1);
  const b0={ladrillo:invCount('ladrillo'),ceramica:invCount('ceramica'),tela:invCount('tela'),cemento:invCount('cemento'),arcilla:invCount('bloqueArcilla')};
  doCraft(RECIPES.findIndex(x=>x.out==='ladrillo'));
  doCraft(RECIPES.findIndex(x=>x.out==='ceramica'));
  doCraft(RECIPES.findIndex(x=>x.out==='tela'));
  doCraft(RECIPES.findIndex(x=>x.out==='cemento'));
  return{tela:get('tela'),ladrillo:get('ladrillo'),ceramica:get('ceramica'),cemento:get('cemento'),desc,b0,
   b1:{ladrillo:invCount('ladrillo'),ceramica:invCount('ceramica'),tela:invCount('tela'),cemento:invCount('cemento'),arcilla:invCount('bloqueArcilla')}};
 });
 console.log('recetas',JSON.stringify(r));
 chk('rollo tela fibra x4 normal (ya existía)',!r.tela.station&&r.tela.req.fibra===4&&r.b1.tela===r.b0.tela+1,r.tela);
 chk('ladrillo x2 arcilla x3 normal',!r.ladrillo.station&&r.ladrillo.n===2&&r.ladrillo.req.bloqueArcilla===3&&r.b1.ladrillo===r.b0.ladrillo+2,r.ladrillo);
 chk('cerámica x2 arcilla x2 normal',!r.ceramica.station&&r.ceramica.n===2&&r.ceramica.req.bloqueArcilla===2&&r.b1.ceramica===r.b0.ceramica+2,r.ceramica);
 chk('cemento piedra x2 + arena x1 normal',!r.cemento.station&&r.cemento.req.piedra===2&&r.cemento.req.arena===1&&r.b1.cemento===r.b0.cemento+1,r.cemento);
 chk('descripción fogata exacta',r.desc==='Cocina o ilumina el entorno',r.desc);
 // foto de la pestaña crafting con las recetas
 await ev(()=>{openInventory();setInvTab('crafting')});
 await page.waitForTimeout(700);await shot('recetas_fabricacion_normal');
 await ev(()=>{closeInventory()});await page.waitForTimeout(400);

 // ---- 1+7+8 fogata: llama pequeña, TRONCOS legible, iconos ----
 const base=await ev(()=>{
  outer:for(let y=spawnTY-40;y<spawnTY+40;y++)for(let x=spawnTX-40;x<spawnTX+40;x++){
   let ok=true;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(!M[y+dy]||M[y+dy][x+dx]!==0)ok=false;
   if(ok)return[x,y];
  }return[spawnTX,spawnTY];
 });
 await ev(([x,y])=>{P.x=(x+1)*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
  placedCampfires.length=0;placedCampfires.push({tx:x+2,ty:y,logs:0,lit:false,fuel:0,rainT:0,dying:0});
  weather='sunny';gameMin=13*60},base);
 await page.waitForTimeout(800);
 await shot('7_troncos_sobre_hierba');
 // encender: 3 troncos + mechero
 await ev(()=>{const c=placedCampfires[0];c.logs=3;c.lit=true;c.fuel=1;invAdd('mechero',1);invAdd('log',3)});
 await page.waitForTimeout(900);
 await shot('1_llama_pequena_dia');
 await ev(()=>{gameMin=22*60});await page.waitForTimeout(900);
 await shot('1_llama_pequena_noche_luz');
 r=await ev(()=>({lit:placedCampfires[0].lit,fuel:placedCampfires[0].fuel}));
 chk('fogata encendida con luz (noche)',r.lit===true,r);
 await ev(()=>{gameMin=13*60});await page.waitForTimeout(500);
 // menú E: iconos sin texto, sin title, tooltip del juego al hover
 await page.keyboard.press('e');await page.waitForTimeout(700);
 r=await ev(()=>{const el=document.getElementById('campfireMenu');
  return{visible:el&&el.style.display!=='none',botones:el?el.querySelectorAll('button').length:0,
   textos:el?[...el.querySelectorAll('button')].map(b=>b.textContent.trim()):[],
   titles:[...document.querySelectorAll('[title]')].map(e=>e.tagName+':'+e.getAttribute('title')),
   canvases:el?el.querySelectorAll('canvas').length:0}});
 console.log('menu fogata',JSON.stringify(r));
 chk('menú fogata 3 iconos sin texto debajo',r.visible&&r.botones===3&&r.canvases===3&&r.textos.every(t=>t===''),r);
 chk('ningún title de Windows en el juego',r.titles.length===0,r.titles);
 await shot('8_iconos_fogata');
 const btns=await page.$$('#campfireMenu button');
 const labels=[];
 for(let i=0;i<btns.length;i++){
  const bb=await btns[i].boundingBox();
  await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(450);
  labels.push(await ev(()=>{const t=document.getElementById('campfireTip');return t&&t.style.display!=='none'?t.textContent:null}));
  await shot('8_icono_hover_'+i);
 }
 chk('tooltip del juego al cursor: Apagar/Depositar leña/COCINAR',
  JSON.stringify(labels)===JSON.stringify(['Apagar','Depositar leña','COCINAR']),labels);
 // apagar con el primer icono
 await btns[0].click();await page.waitForTimeout(500);
 r=await ev(()=>({lit:placedCampfires[0].lit,menu:document.getElementById('campfireMenu').style.display}));
 chk('icono Apagar apaga la fogata',r.lit===false&&r.menu==='none',r);
 await shot('8_fogata_apagada');

 chk('cero errores de consola/página',errs.length===0,errs.slice(0,5));
 console.log('RESULTADO '+pass+' PASS / '+fail+' FAIL');
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 for(const v of vids)fs.renameSync(path.join(OUT,v),path.join(OUT,'video_8puntos.webm'));
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
