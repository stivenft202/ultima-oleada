// Verificación orden grande 2026-12-13: jefe 3 aspectos, palo de
// madera, hachas piedra/hierro/acero, pantalla de carga, audio primer
// clic y meteorito DIOS 15. Capturas sin video salvo meteorito (mp4
// montado aparte si hace falta; aquí captura del impacto).
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_orden_grande_20261213');
fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const check=(name,ok,extra)=>{console.log((ok?'PASS':'FAIL')+' '+name+(extra?' :: '+extra:''));ok?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_orden1213',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const t0=Date.now();
 await page.goto('file://'+path.join(PILOT,'publish/index.html'));
 // pantalla de carga: debe llegar a 100 y desaparecer con el menú listo
 let bootSeen=null;
 for(let i=0;i<40;i++){const b=await page.evaluate(()=>({pct:window.__bootPct,el:!!document.getElementById('bootLoading'),menu:!document.getElementById('menu').hidden})).catch(()=>null);
  if(b&&b.el)bootSeen=b; if(b&&b.pct>=100)break; await page.waitForTimeout(150)}
 const loadMs=Date.now()-t0;
 await page.waitForTimeout(700);
 const bootEnd=await page.evaluate(()=>({pct:window.__bootPct,el:!!document.getElementById('bootLoading')}));
 check('carga llega a 100% y la pantalla desaparece',bootEnd.pct===100&&!bootEnd.el,'ms='+loadMs+' visto='+JSON.stringify(bootSeen));
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 // audio: primer clic suena (click precargado y listo)
 const audio=await page.evaluate(async()=>{
  const a=AU.click&&AU.click[0];
  const antes={ready:a?a.readyState:-1,pools:Object.keys(AU).length};
  sClick();
  await new Promise(r=>setTimeout(r,350));
  return{antes,despues:{paused:a?a.paused:null,t:a?a.currentTime:-1}};
 });
 check('audio clic precargado (readyState>=2) y pool perezoso',audio.antes.ready>=2&&audio.antes.pools<=3,JSON.stringify(audio));
 await page.screenshot({path:OUT+'/menu_principal.png'});

 const res=await page.evaluate(()=>{
  newGame(20261213,'playa','supervivencia',{});
  gameMin=10*60;weather='sunny';calmMode=true;godMode=true;
  // palos: conteo y sitios
  const palos=gatherNodes.filter(n=>n.kind==='paloMadera');
  let malBioma=0,lejos=0;
  for(const n of palos){const b=BM[n.ty*MW+n.tx];if(b===1||b===2||b===6)malBioma++;
   let cerca=false;for(let j=n.ty-3;j<=n.ty+3&&!cerca;j++)for(let i=n.tx-3;i<=n.tx+3;i++){const t=M[j]&&M[j][i];if((t===22||t===23||t===42)&&Math.hypot(i-n.tx,j-n.ty)>=1.8&&Math.hypot(i-n.tx,j-n.ty)<=3.4)cerca=true}
   if(!cerca)lejos++}
  // recetas
  const rec={};for(const r of RECIPES)rec[r.out]=r.req;
  // jefe variantes
  const dist={1:0,2:0,3:0};for(let i=0;i<600;i++){Z.length=0;spawnZAt(P.x,P.y-300,5);dist[Z[0].variante]++}
  return{palos:palos.length,malBioma,lejos,rec:{hachaPiedra:rec.hachaPiedra,hachaHierro:rec.hachaHierro,hachaAcero:rec.hachaAcero,barraHierro:rec.barraHierro,barraAcero:rec.barraAcero},
   dist,zt5:ZT[5],dmg:{p:MELEE_DMG.hachaPiedra,h:MELEE_DMG.hachaHierro,a:MELEE_DMG.hachaAcero},
   god:['paloMadera','hachaHierro','hachaAcero','barraHierro','barraAcero'].map(id=>GOD_ITEMS.includes(id)),
   loot:CHEST_LOOT_TIERS[2].filter(x=>x.id.startsWith('hacha'))};
 });
 check('palos sembrados abundantes',res.palos>80,'n='+res.palos);
 check('palos nunca playa/desierto/ruinas',res.malBioma===0,'mal='+res.malBioma);
 check('palos a 2-3 tiles de un árbol',res.lejos===0,'lejos='+res.lejos);
 check('receta hacha piedra 2 palos+2 piedras',JSON.stringify(res.rec.hachaPiedra)==='{"paloMadera":2,"piedra":2}',JSON.stringify(res.rec));
 check('receta hacha hierro 3 barras+3 palos',JSON.stringify(res.rec.hachaHierro)==='{"barraHierro":3,"paloMadera":3}');
 check('receta hacha acero 3 barras+3 palos',JSON.stringify(res.rec.hachaAcero)==='{"barraAcero":3,"paloMadera":3}');
 check('daño creciente piedra<hierro<acero',res.dmg.p<res.dmg.h&&res.dmg.h<res.dmg.a,JSON.stringify(res.dmg));
 check('jefe 3 variantes al azar',res.dist[1]>120&&res.dist[2]>120&&res.dist[3]>120,JSON.stringify(res.dist));
 check('objetos nuevos en DIOS',res.god.every(Boolean));
 check('hachas raras en cofres',res.loot.length===2,JSON.stringify(res.loot));

 // captura jefe 3 variantes + oleadas mezcla completa
 await page.evaluate(()=>{
  let best=null;for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(BM[y*MW+x]===0&&WALK_T.includes(M[y][x])){const d=Math.hypot(x*T-P.x,y*T-P.y);if(!best||d<best.d)best={x,y,d}}
  if(best){P.x=best.x*T+16;P.y=best.y*T+16}
  setCamZoom(2);Z.length=0;
  for(let v=1;v<=3;v++){spawnZAt(P.x+(v-2)*84,P.y-70,5);const z=Z[Z.length-1];z.variante=v;z.sp=0;z.dir=2;z.ph=v;z.atkAnim=0;z.f=0;z.sc=99}
  camX=P.x-VW/2;camY=P.y-VH/2;
  window.__fz=setInterval(()=>{for(const z of Z){z.dir=2;z.atkAnim=0;z.sp=0;z.sc=99;z.ph+=0.05}camX=P.x-VW/2;camY=P.y-VH/2},30);
  const t=document.getElementById('toast');if(t)t.style.opacity='0';
 });
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/jefe_3_variantes.png'});
 await page.evaluate(()=>{
  clearInterval(window.__fz);Z.length=0;
  const tipos=[0,1,2,3,4,6,0,1,5];
  tipos.forEach((t,i)=>{spawnZAt(P.x+(i%3-1)*76,P.y-120+Math.floor(i/3)*62,t);const z=Z[Z.length-1];z.variante=(i%3)+1;z.sp=0;z.dir=2;z.ph=i;z.atkAnim=0;z.f=0;z.sc=99});
  window.__fz=setInterval(()=>{for(const z of Z){z.dir=2;z.atkAnim=0;z.sp=0;z.sc=99;z.ph+=0.05}camX=P.x-VW/2;camY=P.y-VH/2},30);
 });
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/oleadas_mezcla_completa_jefe.png'});
 await page.evaluate(()=>clearInterval(window.__fz));

 // palo: resaltado + E + reaparición fuera de vista
 const palo=await page.evaluate(async()=>{
  Z.length=0;setCamZoom(2);
  const n=gatherNodes.find(n=>n.kind==='paloMadera');
  P.x=n.x-26;P.y=n.y+6;camX=P.x-VW/2;camY=P.y-VH/2;
  window.__palo=n;
  return{tx:n.tx,ty:n.ty,antes:invCount('paloMadera')};
 });
 await page.waitForTimeout(600);
 await page.screenshot({path:OUT+'/palo_resaltado_E.png'});
 const palo2=await page.evaluate(()=>{
  const n=window.__palo;const antes=invCount('paloMadera');
  const ok=tryGatherNode();
  const trasE=invCount('paloMadera');
  // reaparición: vence el plazo pero el jugador mira el sitio -> sigue oculto
  gatherTaken[n.tx+','+n.ty]=fruitTotalMin()-1;
  const visibleMirando=gatherReady(n,n.tx+','+n.ty);
  P.x=n.x+900;P.y=n.y;
  const visibleLejos=gatherReady(n,n.tx+','+n.ty);
  return{ok,antes,trasE,visibleMirando,visibleLejos};
 });
 check('palo se obtiene solo con E (+1)',palo2.ok&&palo2.trasE===palo2.antes+1,JSON.stringify(palo2));
 check('palo no reaparece en vista y sí fuera',palo2.visibleMirando===false&&palo2.visibleLejos===true);

 // fabricar hachas y talar con acero
 const craft=await page.evaluate(()=>{
  invAdd('paloMadera',20);invAdd('piedra',10);invAdd('barraHierro',3);invAdd('barraAcero',3);
  const idx=id=>RECIPES.findIndex(r=>r.out===id);
  // hachaPiedra ya viene de inicio: se quita para poder fabricarla
  invRemove('hachaPiedra',1);
  doCraft(idx('hachaPiedra'));doCraft(idx('hachaHierro'));doCraft(idx('hachaAcero'));
  return{p:invHas('hachaPiedra'),h:invHas('hachaHierro'),a:invHas('hachaAcero'),palos:invCount('paloMadera')};
 });
 check('fabricadas las 3 hachas',craft.p&&craft.h&&craft.a,JSON.stringify(craft));
 await page.evaluate(()=>{setInvTab('crafting');document.getElementById('inventory').hidden=false;invOpen=true;renderCrafting()});
 await page.waitForTimeout(500);
 await page.screenshot({path:OUT+'/recetas_hachas.png'});
 await page.evaluate(()=>{document.getElementById('inventory').hidden=true;invOpen=false});

 // meteorito DIOS 15 en selva, playa y junto a base: siempre cae
 for(const sitio of ['jungla','playa','base']){
  const met=await page.evaluate(async(sitio)=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   Z.length=0;placedMeteors.length=0;meteorFx=null;godMode=true;calmMode=true;gameMin=10*60;
   if(sitio==='base'){ // base cercada de muros alrededor
     const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
     for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)if(Math.max(Math.abs(i),Math.abs(j))===3)M[pty+j][ptx+i]=90;
   }else{
     const b=sitio==='jungla'?3:2;let best=null;
     for(let y=0;y<MH;y++)for(let x=0;x<MW;x++)if(BM[y*MW+x]===b&&WALK_T.includes(M[y][x])){const d=Math.hypot(x*T-P.x,y*T-P.y);if(!best||d<best.d)best={x,y,d}}
     if(best){P.x=best.x*T+16;P.y=best.y*T+16}
   }
   camX=P.x-VW/2;camY=P.y-VH/2;
   const antes=placedMeteors.length;
   const ok=godMeteor();
   const volando=!!meteorFx;
   await wait(3200);
   return{ok,volando,antes,despues:placedMeteors.length};
  },sitio);
  check('DIOS 15 cae en '+sitio,met.ok&&met.volando&&met.despues===met.antes+1,JSON.stringify(met));
  if(sitio==='jungla')await page.screenshot({path:OUT+'/meteorito_selva_crater.png'});
 }
 check('cero errores de consola',errs.length===0,errs.slice(0,3).join(' | '));
 console.log('TOTAL '+pass+' PASS / '+fail+' FAIL · carga '+loadMs+' ms');
 await ctx.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
