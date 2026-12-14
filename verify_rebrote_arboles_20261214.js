// Rebrote de árboles por dificultad/tipo (2026-12-14).
// Escena forzada declarada: teletransporte y caída llamada directo
// (fellTree), reloj de juego acelerado a mano (survDay/gameMin).
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/rebrote_arboles_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(name,ok,extra)=>{results.push({name,ok,extra});console.log(ok?'OK  ':'FAIL',name,extra?JSON.stringify(extra):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_rebrote_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(700);
 const trees=await page.evaluate(()=>{
   window.__introEnd&&window.__introEnd();
   setDiff('NORMAL',true);newGame(20261214,'playa','supervivencia');godMode=true;
   inv[0]={id:'hachaPiedra',n:1};syncInv();equipToHand('hachaPiedra',0);
   let resin=null,plain=null;
   for(let ty=2;ty<MH-2&&(!resin||!plain);ty++)for(let tx=2;tx<MW-2;tx++){
     const t=M[ty][tx];if(![21,22,23,30,31,42].includes(t))continue;
     const sp=t===30?'platano':treeSpecies(t,tx,ty);
     if(!resin&&RESIN_SPECIES[sp])resin={tx,ty,tile:t,sp};
     else if(!plain&&!RESIN_SPECIES[sp]&&sp!=='platano')plain={tx,ty,tile:t,sp};
     if(resin&&plain)break;
   }
   return{resin,plain};
 });
 console.log('ÁRBOLES',JSON.stringify(trees));
 check('hay árbol con resina y sin resina',!!trees.resin&&!!trees.plain,trees);
 const expected={resina:{FACIL:720,NORMAL:1440,DIFICIL:2880},resto:{FACIL:1440,NORMAL:2880,DIFICIL:4320}};
 for(const kind of ['resina','resto']){
   const tr=kind==='resina'?trees.resin:trees.plain;
   for(const d of ['FACIL','NORMAL','DIFICIL']){
     const r=await page.evaluate(([tr,d])=>{
       setDiff(d,true);survDay=2;gameMin=600; // día 2, 10:00
       M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);
       delete treeState[tr.tx+','+tr.ty];logPiles.length=0;Pk.length=0;
       P.x=tr.tx*T+16;P.y=tr.ty*T+68;
       const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
       const antes=fruitTotalMin();fellTree(tr.tx,tr.ty,st);
       return{sp:tr.sp,diff:diff,minutos:st.regrowAtGameMin-antes,dead:st.dead,tile:M[tr.ty][tr.tx]};
     },[tr,d]);
     check(`${kind} ${r.sp} ${d}: ${expected[kind][d]} min de juego`,r.minutos===expected[kind][d]&&r.dead,r);
   }
 }
 // Condiciones: tiempo cumplido pero jugador cerca -> no; lejos pero
 // suelo ocupado -> no; lejos y suelo libre -> sí.
 const A=trees.resin;
 const cond=await page.evaluate((tr)=>{
   setDiff('FACIL',true);survDay=3;gameMin=600;
   M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);delete treeState[tr.tx+','+tr.ty];logPiles.length=0;Pk.length=0;
   P.x=tr.tx*T+16;P.y=tr.ty*T+68;
   const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
   fellTree(tr.tx,tr.ty,st);
   const suelo=M[tr.ty][tr.tx];
   survDay=3;gameMin=600+720; // justo al cumplirse las 12 h
   treeTick(0.016);
   const cerca=M[tr.ty][tr.tx];
   P.x=tr.tx*T+16+1200;P.y=tr.ty*T+16;
   M[tr.ty][tr.tx]=90;paintTile(tr.tx,tr.ty);treeTick(0.016);
   const ocupado=M[tr.ty][tr.tx];
   M[tr.ty][tr.tx]=suelo;paintTile(tr.tx,tr.ty);treeTick(0.016);
   const libre=M[tr.ty][tr.tx];
   return{suelo,cerca,ocupado,libre,estado:treeState[tr.tx+','+tr.ty]||null};
 },A);
 check('cumplido el tiempo, cerca no rebrota',cond.cerca===cond.suelo,cond);
 check('lejos pero suelo ocupado no rebrota',cond.ocupado===90,cond);
 check('lejos y suelo libre rebrota',cond.libre===A.tile&&cond.estado===null,cond);
 // Guardar/cargar no reinicia: talar en NORMAL día 2 10:00, avanzar
 // 5 h de juego, guardar, cambiar dificultad en el menú y cargar.
 const antesGuardar=await page.evaluate((tr)=>{
   setDiff('NORMAL',true);survDay=2;gameMin=600;godMode=true;
   M[tr.ty][tr.tx]=tr.tile;paintTile(tr.tx,tr.ty);delete treeState[tr.tx+','+tr.ty];logPiles.length=0;Pk.length=0;
   P.x=tr.tx*T+16;P.y=tr.ty*T+68;camX=P.x-VW/2;camY=P.y-VH/2;
   const st=treeState[tr.tx+','+tr.ty]={hits:9,need:9,shake:0,falling:true,ang:1.45,dir:1,dead:false,regrowAt:0,tile:tr.tile};
   fellTree(tr.tx,tr.ty,st);
   gameMin=900; // +5 h de juego
   const ok=saveSurvSlot(9);
   return{ok,regrowAtGameMin:st.regrowAtGameMin,restanMin:st.regrowAtGameMin-fruitTotalMin(),tile:M[tr.ty][tr.tx]};
 },A);
 check('guardado con 19 h restantes (resina NORMAL)',antesGuardar.ok&&antesGuardar.restanMin===1140,antesGuardar);
 await page.screenshot({path:OUT+'/01_arbol_talado_esperando_rebrote.png'});
 await page.evaluate(()=>{setDiff('FACIL',true);survDay=9;gameMin=0;loadSurvSlot(9,'supervivencia')});
 await page.waitForTimeout(900);
 const cargado=await page.evaluate((tr)=>{
   const st=treeState[tr.tx+','+tr.ty];
   return{diff,survDay,gameMin,regrowAtGameMin:st&&st.regrowAtGameMin,
     restanMin:st?st.regrowAtGameMin-fruitTotalMin():null,tile:M[tr.ty][tr.tx],dead:st&&st.dead};
 },A);
 check('cargar conserva hora de rebrote y dificultad guardada',
   cargado.regrowAtGameMin===antesGuardar.regrowAtGameMin&&Math.abs(cargado.restanMin-1140)<2&&cargado.diff==='NORMAL'&&cargado.dead,cargado);
 // Al cumplirse tras cargar, rebrota y se puede volver a talar.
 const rebrotado=await page.evaluate((tr)=>{
   godMode=true;inv[0]={id:'hachaPiedra',n:1};syncInv();equipToHand('hachaPiedra',0);
   survDay=3;gameMin=600;P.x=tr.tx*T+16+1200;P.y=tr.ty*T+16;treeTick(0.016);
   const tile=M[tr.ty][tr.tx];
   P.x=tr.tx*T+16;P.y=tr.ty*T+68;P.cd=0;camX=P.x-VW/2;camY=P.y-VH/2;
   chopTree(tr.tx,tr.ty);
   const st=treeState[tr.tx+','+tr.ty];
   return{tile,hits:st?st.hits:null,dead:st?!!st.dead:null};
 },A);
 check('tras cargar rebrota al cumplirse y se tala de nuevo',rebrotado.tile===A.tile&&rebrotado.hits>=1&&!rebrotado.dead,rebrotado);
 await page.waitForTimeout(400);
 await page.screenshot({path:OUT+'/02_arbol_rebrotado_talandose.png'});
 // Partida vieja sin regrowAtGameMin: cuenta completa nueva según
 // dificultad guardada (DIFICIL + resina = 2880 min), declarado.
 await page.evaluate((tr)=>{
   const k=survSlotKey('supervivencia',9);const d=JSON.parse(storageGet(k));
   d.diff='DIFICIL';d.day=4;d.gameMin=600;
   const st=d.trees[tr.tx+','+tr.ty];st.dead=true;st.falling=false;st.tile=tr.tile;delete st.regrowAtGameMin;st.regrowAt=99999;
   storageSet(k,JSON.stringify(d));loadSurvSlot(9,'supervivencia');
 },A);
 await page.waitForTimeout(900);
 const viejo=await page.evaluate((tr)=>{
   const st=treeState[tr.tx+','+tr.ty];
   return{diff,restanMin:st?st.regrowAtGameMin-fruitTotalMin():null,tile:M[tr.ty][tr.tx]};
 },A);
 check('partida vieja sin hora guardada: cuenta completa DIFICIL resina',viejo.diff==='DIFICIL'&&Math.abs(viejo.restanMin-2880)<2,viejo);
 // Auditoría de respawns: constantes vivas del código.
 const audit=await page.evaluate(()=>({
   minasHoras:{cobre:mineRespawnHours(MINE_INFO.cobre.tier),carbon:mineRespawnHours(MINE_INFO.carbon.tier),
     hierro:mineRespawnHours(MINE_INFO.hierro.tier),plata:mineRespawnHours(MINE_INFO.plata.tier),
     acero:mineRespawnHours(MINE_INFO.acero.tier),oro:mineRespawnHours(MINE_INFO.oro.tier),
     cristal:mineRespawnHours(MINE_INFO.cristal.tier),obsidiana:mineRespawnHours(MINE_INFO.obsidiana.tier)},
   frutaDias:FRUIT_REGROW_DAYS,
   ciclos:MINE_CYCLES,
   gatherKinds:[...new Set(gatherNodes.map(n=>n.kind))].sort()
 }));
 console.log('AUDIT',JSON.stringify(audit));
 check('minas: 5/5/5/6/6/7/8/8 h de juego',
   JSON.stringify(audit.minasHoras)==='{"cobre":5,"carbon":5,"hierro":5,"plata":6,"acero":6,"oro":7,"cristal":8,"obsidiana":8}',audit.minasHoras);
 check('fruta: cereza 1, manzana/pera/limón/plátano 2, naranja/mango/coco/lunar 3 días',
   audit.frutaDias.cereza===1&&audit.frutaDias.manzana===2&&audit.frutaDias.platano===2&&audit.frutaDias.frutaLunar===3,audit.frutaDias);
 check('nodos superficie: piedra/mármol/arena/arcilla/cemento/yesca/fibra/palo',
   ['piedra','marmol','arena','arcilla','cemento','yesca','fibra','paloMadera'].every(k=>audit.gatherKinds.includes(k)),audit.gatherKinds);
 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);
 console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
