/* Auditoria de colisiones y capas: todos los enemigos y variantes
   contra todos los arboles, plantas, objetos, contenedores, muros y
   colocables, usando spawn_enemigos.js. Simula pasos de upd() con el
   enemigo al norte del objeto y el jugador al sur: debe rodearlo sin
   pisar su tile ni montarse en el jugador. */
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path');const fs=require('fs');
(async()=>{
 const browser=await chromium.launch({args:['--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']});
 const page=await (await browser.newContext({viewport:{width:1280,height:800}})).newPage();
 const errs=[];page.on('pageerror',e=>errs.push(''+e));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'juego','index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof upd==='function');
 await page.evaluate(()=>{newGame(20261220,'playa','supervivencia',{});
  st='play';gameMin=12*60;weather='sunny';godMode=true;mute=true;P.hp=99999;});
 await page.waitForTimeout(600);
 await page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'spawn_enemigos.js'),'utf8')});
 const zona=await page.evaluate(()=>{
  for(let ty=60;ty<MH-60;ty++)for(let tx=60;tx<MW-60;tx++){
   let ok=true;
   for(let j=-6;j<=6&&ok;j++)for(let i=-6;i<=6;i++)if(M[ty+j][tx+i]!==0)ok=false;
   if(ok)return{tx,ty};
  }return null});
 const claves=await page.evaluate(()=>SPAWN_CLAVES);
 const objetos=[
  ['tile',21,'palmera'],['tile',22,'frondoso'],['tile',23,'pino'],
  ['tile',30,'platanera'],['tile',31,'bambu'],['tile',33,'cactus'],
  ['tile',42,'arbolPantano'],['tile',100,'arbol100'],['tile',107,'arbolSeco'],
  ['tile',6,'arbusto'],['tile',7,'flores'],['tile',53,'jardinera'],
  ['tile',5,'roca'],['tile',4,'cajaMadera'],['tile',9,'barril'],
  ['tile',10,'cajaMetal'],['tile',14,'coche'],['tile',35,'contenedor'],
  ['tile',25,'muroRuina'],['tile',26,'columna'],['tile',27,'estatua'],
  ['tile',101,'costal'],['tile',102,'ladrillos'],['tile',103,'caneca'],
  ['tile',104,'cajaFuerte'],['tile',105,'maletin'],
  ['tile',90,'muroBase'],['tile',121,'valla'],
  ['tile',19,'mar'],['tile',37,'rio'],
  ['placed','mesa','mesa'],['placed','horno','horno'],
  ['placed','cocina','cocina'],['placed','storage','cajaCofre'],
  ['placed','cama','cama'],['placed','fogata','fogata'],
  ['placed','bandera','bandera'],['placed','lavabo','lavabo'],
  ['nodo','arbustoBaya','arbustoBaya'],['nodo','hongo','hongo']];
 const matriz={};
 for(const clave of claves){
  matriz[clave]=await page.evaluate(([clave,objetos,zona])=>{
   const cx=(zona.tx+.5)*T,cy=(zona.ty+.5)*T,out={};
   const limpiar=()=>{
    limpiarSpawns();Z.length=0;
    placedWorkbenches.length=0;placedFurnaces.length=0;
    placedKitchens.length=0;placedStorage.length=0;
    placedBeds.length=0;placedCampfires.length=0;
    placedFlags.length=0;placedLavabos.length=0;
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)M[zona.ty+j][zona.tx+i]=0;
    gatherNodes=gatherNodes.filter(n=>!(Math.abs(n.tx-zona.tx)<=2&&Math.abs(n.ty-zona.ty)<=2));
   };
   for(const [kind,val,nombre] of objetos){
    limpiar();
    if(kind==='tile')M[zona.ty][zona.tx]=val;
    else if(kind==='placed'){
     if(val==='mesa')placedWorkbenches.push({tx:zona.tx,ty:zona.ty});
     if(val==='horno')placedFurnaces.push({tx:zona.tx,ty:zona.ty});
     if(val==='cocina')placedKitchens.push({tx:zona.tx,ty:zona.ty});
     if(val==='storage')placedStorage.push({tx:zona.tx,ty:zona.ty,items:[]});
     if(val==='cama')placedBeds.push({tx:zona.tx,ty:zona.ty,rot:0});
     if(val==='fogata')placedCampfires.push({tx:zona.tx,ty:zona.ty,lit:true});
     if(val==='bandera')placedFlags.push({tx:zona.tx,ty:zona.ty,color:0});
     if(val==='lavabo')placedLavabos.push({tx:zona.tx,ty:zona.ty});
    }else if(kind==='nodo'){
     gatherNodes.push({kind:val,tx:zona.tx,ty:zona.ty,x:cx,y:cy});
    }
    gameMin=12*60;P.x=cx;P.y=cy+72;P.hp=99999;P.dead=false;
    const e=spawnEnemigo(clave,cx,cy-72);
    if(clave==='cangrejo'){e.estado='camina';e.dir=Math.PI/2;e.t=99}
    let sobre=0,solido=0,minP=1e9;
    for(let s=0;s<300;s++){
     upd(1/30);
     const etx=Math.floor(e.x/T),ety=Math.floor(e.y/T);
     if(etx===zona.tx&&ety===zona.ty)sobre++;
     if(solP(e.x,e.y))solido++;
     const d=Math.hypot(e.x-P.x,e.y-P.y);if(d<minP)minP=d;
     if(e.muerta||(e.hp!==undefined&&e.hp<=0))break;
    }
    out[nombre]={sobre,solido,minP:Math.round(minP),
     distFinal:Math.round(Math.hypot(e.x-P.x,e.y-P.y))};
   }
   limpiar();
   return out;
  },[clave,objetos,zona]);
  const fallos=Object.entries(matriz[clave]).filter(([,v])=>v.sobre>0);
  console.log(clave,'fallos-sobre:',fallos.map(([k,v])=>k+'('+v.sobre+')').join(',')||'ninguno');
 }
 /* Enemigo contra enemigo y contra jugador, sin objeto */
 const pares=await page.evaluate(zona=>{
  const cx=(zona.tx+.5)*T,cy=(zona.ty+.5)*T,out={};
  for(const clave of SPAWN_CLAVES){
   limpiarSpawns();Z.length=0;gameMin=12*60;
   P.x=cx;P.y=cy+90;P.hp=99999;
   const a=spawnEnemigo(clave,cx-14,cy-70);
   const b=spawnEnemigo(clave,cx+14,cy-70);
   let minAB=1e9,minP=1e9;
   for(let s=0;s<300;s++){upd(1/30);
    minAB=Math.min(minAB,Math.hypot(a.x-b.x,a.y-b.y));
    minP=Math.min(minP,Math.hypot(a.x-P.x,a.y-P.y),Math.hypot(b.x-P.x,b.y-P.y));}
   out[clave]={minEntreEllos:Math.round(minAB),minAlJugador:Math.round(minP)};
  }
  limpiarSpawns();Z.length=0;return out;
 },zona);
 fs.writeFileSync(path.join(__dirname,'auditoria_colisiones_resultado.json'),
  JSON.stringify({zona,matriz,pares,errores:errs.slice(0,5)},null,1));
 console.log('PARES',JSON.stringify(pares));
 console.log('errores',errs.slice(0,3));
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
