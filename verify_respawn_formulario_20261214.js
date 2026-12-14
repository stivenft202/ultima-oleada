// Formulario completo de respawn en js/respawn.js (2026-12-14).
// Escena forzada declarada: teletransporte, reloj de juego acelerado
// a mano (survDay/gameMin), nodos/minas de prueba junto al jugador y
// caída de árboles llamada directo (fellTree). Sin trucos de tiempo
// real: todas las cuentas son minutos de juego absolutos.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/respawn_2026-12-14';
const ICONS=OUT+'/iconos';
fs.mkdirSync(ICONS,{recursive:true});
const results=[];const check=(name,ok,extra)=>{results.push({name,ok,extra});console.log(ok?'OK  ':'FAIL',name,extra?JSON.stringify(extra):'')};
const EXPECTED={
 minas:{cobre:[360,720,1440],carbon:[360,720,1440],hierro:[1440,1440,2880],plata:[1440,1440,2880],acero:[720,1440,2880],oro:[1440,2880,4320],cristal:[1440,2880,4320],obsidiana:[2880,4320,4320]},
 superficie:{piedra:[720,720,720],marmol:[720,720,720],arena:[720,720,1440],arcilla:[720,720,1440],cemento:[1440,1440,1440],yesca:[1440,1440,1440],fibra:[1440,1440,1440],paloMadera:[1440,1440,1440]},
 cueva:{piedra:[720,720,1440],arena:[720,1440,1440],arcilla:[1440,720,720],yesca:[720,1440,1440]},
 fruta:{cereza:[1440,1440,1440],manzana:[1440,1440,1440],pera:[1440,1440,1440],limon:[1440,1440,1440],platano:[1440,1440,1440],naranja:[1440,1440,1440],mango:[1440,1440,1440],coco:[2880,1440,1440],frutaLunar:[1440,1440,1440],resina:[1440,1440,1440]},
 arboles:{resina:[1440,1440,2880],resto:[1440,1440,2880]}};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_respawn_profile_'+Date.now(),{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof respawnMinutes==='function'&&typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(700);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);newGame(20261214,'playa','supervivencia');godMode=true});
 await page.waitForTimeout(500);
 // 1) Tabla exacta, grupo por grupo y dificultad por dificultad.
 const tabla=await page.evaluate((exp)=>{
   const diffs=['FACIL','NORMAL','DIFICIL'],out={},bad=[];
   for(const g in exp){out[g]={};for(const k in exp[g]){
     out[g][k]=diffs.map(d=>respawnMinutes(g,k,d));
     if(JSON.stringify(out[g][k])!==JSON.stringify(exp[g][k]))bad.push(g+'/'+k+'='+out[g][k]);
   }}
   return{out,bad};
 },EXPECTED);
 check('tabla exacta: 32 recursos x 3 dificultades',tabla.bad.length===0,tabla.bad);
 // 2) Minas: al agotarse apuntan su hora; revisión cerca/lejos.
 const minas=await page.evaluate(()=>{
   const diffs=['FACIL','NORMAL','DIFICIL'],deltas={};
   survDay=2;gameMin=600;
   for(const tipo of Object.keys(RESPAWN_MIN.minas)){deltas[tipo]=diffs.map(d=>{
     setDiff(d,true);const m={type:tipo,x:P.x,y:P.y,tx:1,ty:1,key:'test:'+tipo};
     const st={r:0,at:0};const antes=respawnNowMin();respawnMineDeplete(m,st);
     return st.at-antes;});}
   setDiff('NORMAL',true);survDay=2;gameMin=600;
   const m={type:'cobre',x:P.x+100,y:P.y,tx:1,ty:1,key:'test:rev'};
   surfaceMines=[m];mineState[m.key]={r:0,at:respawnNowMin()};
   respawnMineTick();const cerca=mineState[m.key].r;
   m.x=P.x+400;respawnMineTick();const lejos=mineState[m.key].r;
   return{deltas,cerca,lejos,at:mineState[m.key].at};
 });
 check('minas: hora al agotarse según tipo/dificultad',
   JSON.stringify(minas.deltas)===JSON.stringify(EXPECTED.minas),minas.deltas);
 check('minas: cumplido el tiempo cerca no rellena, lejos sí',
   minas.cerca===0&&minas.lejos===3&&minas.at===0,minas);
 // 3) Superficie: recoger con E apunta la hora; revisión cerca/lejos.
 const sup=await page.evaluate(()=>{
   const diffs=['FACIL','NORMAL','DIFICIL'],deltas={};
   survDay=2;gameMin=600;
   for(const kind of Object.keys(RESPAWN_MIN.superficie)){deltas[kind]=diffs.map(d=>{
     setDiff(d,true);const antes=respawnNowMin();
     const at=respawnScheduleGather('test:'+kind,'superficie',kind);
     delete gatherTaken['test:'+kind];return at-antes;});}
   // Recogida real con E de una piedra junto al jugador (NORMAL).
   setDiff('NORMAL',true);survDay=2;gameMin=600;
   const nodo={tx:Math.floor(P.x/T),ty:Math.floor(P.y/T),x:P.x,y:P.y,kind:'piedra',big:false};
   const guardados=gatherNodes;gatherNodes=[nodo];
   const antes=respawnNowMin();const okE=tryGatherNode();
   const deltaE=gatherTaken[nodo.tx+','+nodo.ty]-antes;
   // Revisión: hora cumplida pero jugador encima -> no; lejos -> sí.
   gatherTaken[nodo.tx+','+nodo.ty]=respawnNowMin();
   const cerca=respawnSurfaceGatherReady(nodo,nodo.tx+','+nodo.ty);
   const px=P.x;P.x=nodo.x+600;
   const lejos=respawnSurfaceGatherReady(nodo,nodo.tx+','+nodo.ty);
   P.x=px;gatherNodes=guardados;
   return{deltas,okE,deltaE,cerca,lejos};
 });
 check('superficie: hora según tipo/dificultad',
   JSON.stringify(sup.deltas)===JSON.stringify(EXPECTED.superficie),sup.deltas);
 check('superficie: E recoge piedra y apunta 12 h (NORMAL)',sup.okE&&sup.deltaE===720,sup);
 check('superficie: cumplido el tiempo cerca no vuelve, lejos sí',sup.cerca===false&&sup.lejos===true,sup);
 // 4) Cueva: recoger con E apunta la hora; sin condición de distancia.
 const cue=await page.evaluate(()=>{
   const diffs=['FACIL','NORMAL','DIFICIL'],deltas={};
   survDay=2;gameMin=600;
   for(const kind of Object.keys(RESPAWN_MIN.cueva)){deltas[kind]=diffs.map(d=>{
     setDiff(d,true);const antes=respawnNowMin();
     const at=respawnScheduleGather('test:cave:'+kind,'cueva',kind);
     delete gatherTaken['test:cave:'+kind];return at-antes;});}
   setDiff('DIFICIL',true);survDay=2;gameMin=600;
   const nodo={tx:5,ty:5,x:P.x,y:P.y,kind:'arcilla'};
   const gCave=curGather,gIn=inCave,gCur=curCave;
   curGather=[nodo];inCave=true;curCave={idx:7};
   const antes=respawnNowMin();const okE=tryCaveGather();
   const deltaE=gatherTaken['cave7:5,5']-antes;
   gatherTaken['cave7:5,5']=respawnNowMin();
   const listoEncima=respawnCaveGatherReady('cave7:5,5');
   curGather=gCave;inCave=gIn;curCave=gCur;
   return{deltas,okE,deltaE,listoEncima};
 });
 check('cueva: hora según tipo/dificultad (arcilla 1d/12h/12h incluida)',
   JSON.stringify(cue.deltas)===JSON.stringify(EXPECTED.cueva),cue.deltas);
 check('cueva: E recoge arcilla DIFICIL y apunta 12 h, vuelve sin alejarse',
   cue.okE&&cue.deltaE===720&&cue.listoEncima===true,cue);
 // 5) Fruta y resina: caída real apunta la hora; coco en FACIL 2 días.
 const fru=await page.evaluate(()=>{
   let frutal=null,coco=null,resina=null;
   for(let ty=2;ty<MH-2&&(!frutal||!coco||!resina);ty++)for(let tx=2;tx<MW-2;tx++){
     const f=fruitOf(tx,ty);
     if(f&&f!=='coco'&&!frutal)frutal={tx,ty,f};
     if(f==='coco'&&!coco)coco={tx,ty,f};
     if(!resina&&resinOf(tx,ty))resina={tx,ty};
     if(frutal&&coco&&resina)break;
   }
   const diffs=['FACIL','NORMAL','DIFICIL'];
   const deltaFruta=diffs.map(d=>{setDiff(d,true);survDay=2;gameMin=600;Pk.length=0;
     const antes=respawnNowMin();dropFruits(frutal.tx,frutal.ty);
     return fruitHarvested[frutal.tx+','+frutal.ty]-antes;});
   const deltaCoco=diffs.map(d=>{setDiff(d,true);survDay=2;gameMin=600;Pk.length=0;
     const antes=respawnNowMin();dropFruits(coco.tx,coco.ty);
     return fruitHarvested[coco.tx+','+coco.ty]-antes;});
   const deltaResina=diffs.map(d=>{setDiff(d,true);survDay=2;gameMin=600;Pk.length=0;
     const antes=respawnNowMin();dropResin(resina.tx,resina.ty);
     return resinHarvested[resina.tx+','+resina.ty]-antes;});
   return{frutal,coco,resina,deltaFruta,deltaCoco,deltaResina};
 });
 check('fruta: 1 día en las 3 dificultades',JSON.stringify(fru.deltaFruta)==='[1440,1440,1440]',fru);
 check('coco: FACIL 2 días, NORMAL/DIFICIL 1 día',JSON.stringify(fru.deltaCoco)==='[2880,1440,1440]',fru);
 check('resina: 1 día en las 3 dificultades',JSON.stringify(fru.deltaResina)==='[1440,1440,1440]',fru);
 // 6) Árboles: con resina y resto, 1d/1d/2d; revisión cerca/ocupado/lejos.
 const arb=await page.evaluate(()=>{
   let resin=null,plain=null;
   for(let ty=2;ty<MH-2&&(!resin||!plain);ty++)for(let tx=2;tx<MW-2;tx++){
     const t=M[ty][tx];if(![21,22,23,30,31,42].includes(t))continue;
     const sp=t===30?'platano':treeSpecies(t,tx,ty);
     if(!resin&&RESIN_SPECIES[sp])resin={tx,ty,tile:t,sp};
     else if(!plain&&!RESIN_SPECIES[sp]&&sp!=='platano')plain={tx,ty,tile:t,sp};
     if(resin&&plain)break;
   }
   const diffs=['FACIL','NORMAL','DIFICIL'],deltas={};
   for(const [kind,tr] of [['resina',resin],['resto',plain]]){
     deltas[kind]=diffs.map(d=>{
       setDiff(d,true);survDay=2;gameMin=600;
       M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);
       delete treeState[tr.tx+','+tr.ty];logPiles.length=0;Pk.length=0;
       P.x=tr.tx*T+16;P.y=tr.ty*T+68;
       const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
       const antes=respawnNowMin();fellTree(tr.tx,tr.ty,st);
       return st.regrowAtGameMin-antes;});
   }
   const tr=resin;setDiff('FACIL',true);survDay=2;gameMin=600;
   M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);delete treeState[tr.tx+','+tr.ty];
   logPiles.length=0;Pk.length=0;P.x=tr.tx*T+16;P.y=tr.ty*T+68;
   const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
   fellTree(tr.tx,tr.ty,st);const suelo=M[tr.ty][tr.tx];
   survDay=3;gameMin=600;treeTick(0.016);const cerca=M[tr.ty][tr.tx];
   P.x=tr.tx*T+16+1200;P.y=tr.ty*T+16;M[tr.ty][tr.tx]=90;paintTile(tr.tx,tr.ty);
   treeTick(0.016);const ocupado=M[tr.ty][tr.tx];
   M[tr.ty][tr.tx]=suelo;paintTile(tr.tx,tr.ty);treeTick(0.016);
   const libre=M[tr.ty][tr.tx];
   return{resin,plain,deltas,suelo,cerca,ocupado,libre};
 });
 check('árboles con resina y resto: 1d/1d/2d',
   JSON.stringify(arb.deltas)===JSON.stringify(EXPECTED.arboles),arb);
 check('árbol: cerca no rebrota, suelo ocupado no, lejos y libre sí',
   arb.cerca===arb.suelo&&arb.ocupado===90&&arb.libre===arb.resin.tile,arb);
 // 7) Guardar/cargar conserva todas las cuentas; partida vieja carga.
 const antesGuardar=await page.evaluate((tr)=>{
   setDiff('NORMAL',true);survDay=2;gameMin=600;godMode=true;
   M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);delete treeState[tr.tx+','+tr.ty];
   logPiles.length=0;Pk.length=0;P.x=tr.tx*T+16;P.y=tr.ty*T+68;camX=P.x-VW/2;camY=P.y-VH/2;
   const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
   fellTree(tr.tx,tr.ty,st);
   gatherTaken['10,10']=respawnNowMin()+720;
   gatherTaken['cave0:5,5']=respawnNowMin()+720;
   mineState['test:save']={r:0,at:respawnNowMin()+720};
   fruitHarvested['11,11']=respawnNowMin()+1440;
   resinHarvested['12,12']=respawnNowMin()+1440;
   gameMin=900;
   const ok=saveSurvSlot(8);
   return{ok,arbol:st.regrowAtGameMin,gather:gatherTaken['10,10'],
     cave:gatherTaken['cave0:5,5'],mina:mineState['test:save'].at,
     fruta:fruitHarvested['11,11'],resina:resinHarvested['12,12']};
 },arb.resin);
 await page.screenshot({path:OUT+'/01_arbol_talado_esperando_respawn.png'});
 const loadOk=await page.evaluate(()=>{setDiff('FACIL',true);survDay=9;gameMin=0;return loadSurvSlot(8,'supervivencia')});
 console.log('LOAD',loadOk,'SAVE',JSON.stringify(antesGuardar));
 await page.waitForTimeout(900);
 const cargado=await page.evaluate((tr)=>{
   const st=treeState[tr.tx+','+tr.ty];
   return{diff,survDay,gameMin,arbol:st&&st.regrowAtGameMin,
     gather:gatherTaken['10,10'],cave:gatherTaken['cave0:5,5'],
     mina:mineState['test:save']&&mineState['test:save'].at,
     fruta:fruitHarvested['11,11'],resina:resinHarvested['12,12'],tile:M[tr.ty][tr.tx]};
 },arb.resin);
 check('guardar/cargar conserva cuentas de árbol, montoncitos, mina, fruta y resina',
   cargado.arbol===antesGuardar.arbol&&cargado.gather===antesGuardar.gather&&
   cargado.cave===antesGuardar.cave&&cargado.mina===antesGuardar.mina&&
   cargado.fruta===antesGuardar.fruta&&cargado.resina===antesGuardar.resina&&
   cargado.diff==='NORMAL',cargado);
 // Partida vieja: árbol sin regrowAtGameMin, mina numérica, horas viejas.
 await page.evaluate((tr)=>{
   const k=survSlotKey('supervivencia',8);const d=JSON.parse(storageGet(k));
   d.diff='DIFICIL';d.day=4;d.gameMin=600;
   const st=d.trees[tr.tx+','+tr.ty];st.dead=true;st.falling=false;st.tile=tr.tile;
   delete st.regrowAtGameMin;st.regrowAt=99999;
   d.mines['test:save']=17;
   d.gather['10,10']=100;d.fruit['11,11']=100;d.resin['12,12']=100;
   storageSet(k,JSON.stringify(d));loadSurvSlot(8,'supervivencia');
 },arb.resin);
 await page.waitForTimeout(900);
 const viejo=await page.evaluate((tr)=>{
   const st=treeState[tr.tx+','+tr.ty];
   const mina=mineResLeft({type:'cobre',key:'test:save',tx:1,ty:1,x:P.x,y:P.y});
   return{diff,restanArbol:st?st.regrowAtGameMin-respawnNowMin():null,
     tile:M[tr.ty][tr.tx],minaR:mina.r,minaAt:mina.at,
     gatherPendiente:respawnGatherPending('10,10'),
     frutaLista:respawnReadyAt(fruitHarvested['11,11']),
     resinaLista:respawnReadyAt(resinHarvested['12,12'])};
 },arb.resin);
 check('partida vieja: árbol cuenta completa DIFICIL 2 días, mina numérica y horas viejas listas',
   viejo.diff==='DIFICIL'&&Math.abs(viejo.restanArbol-2880)<2&&viejo.minaR===3&&
   viejo.gatherPendiente===false&&viejo.frutaLista&&viejo.resinaLista,viejo);
 // 8) Iconos reales del juego para el Word RESPAWNS.
 const iconIds=['menaCobre','carbon','menaHierro','menaPlata','menaAcero','menaOro',
   'cristalCuarzo','obsidiana','piedra','bloqueMarmol','arena','bloqueArcilla',
   'cemento','yesca','fibra','paloMadera','cereza','manzana','pera','limon',
   'platano','naranja','mango','coco','frutaLunar','resina'];
 // Iconos desde el HTML único (data URL): en publish/ con file:// el
 // canvas se contamina y toDataURL falla.
 const iconPage=await ctx.newPage();
 await iconPage.goto('file://'+path.join(__dirname,'dist/ultima-oleada.html'));
 await iconPage.waitForFunction(()=>typeof drawShopIcon==='function',{timeout:60000});
 await iconPage.waitForFunction((ids)=>ids.every(id=>!ITEM_ART[id]||ITEM_ART[id].complete),iconIds,{timeout:30000}).catch(()=>{});
 const icons=await iconPage.evaluate((ids)=>{
   const out={};
   for(const id of ids){
     const img=ITEM_ART[id];
     if(img&&img.complete&&img.naturalWidth){
       const cv=document.createElement('canvas');cv.width=256;cv.height=160;
       drawItemArt(cv,id,true);out[id]=cv.toDataURL('image/png');
     }else{
       const cv=document.createElement('canvas');cv.width=64;cv.height=40;
       drawShopIcon(cv,id);out[id]=cv.toDataURL('image/png');
     }
   }
   return out;
 },iconIds);
 for(const id of iconIds){
   fs.writeFileSync(ICONS+'/'+id+'.png',Buffer.from(icons[id].split(',')[1],'base64'));
 }
 check('iconos reales exportados para el Word',iconIds.every(id=>fs.statSync(ICONS+'/'+id+'.png').size>200),iconIds.length);
 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);
 console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
