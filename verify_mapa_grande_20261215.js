// Mapa grande (M): pausa real, flecha según la mirada, margen, colores exactos.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/mapa_grande_2026-12-15';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(n,ok,x)=>{results.push({n,ok});console.log(ok?'OK  ':'FAIL',n,x?JSON.stringify(x):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_mapa_'+Date.now(),{
  args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();const errs=[];
 page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof toggleBigMap==='function',{timeout:60000});
 await page.waitForTimeout(1200);await page.keyboard.press('Enter');await page.waitForTimeout(400);
 // Escena forzada declarada: base construida a mano junto al jugador + zombi cercano.
 const setup=await page.evaluate(()=>{
  window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);
  newGame(20261215,'playa','supervivencia');godMode=true;gameMin=10*60;P.hunger=55;
  const bx=Math.floor(P.x/T),by=Math.floor(P.y/T);
  // muros/puerta/baldosa nuevos (terreno exacto del minimapa)
  for(let i=-3;i<=3;i++){M[by-4][bx+i]=90;wallMat[(bx+i)+','+(by-4)]='ladrillo';paintTile(bx+i,by-4)}
  M[by-4][bx]=92;wallMat[bx+','+(by-4)]='hierro';paintTile(bx,by-4);
  for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){if(M[by+j][bx+i]===0){M[by+j][bx+i]=97;paintTile(bx+i,by+j)}}
  placedWorkbenches.length=0;placedWorkbenches.push({tx:bx-3,ty:by-2});
  placedFurnaces.length=0;placedFurnaces.push({tx:bx+2,ty:by-2,input:null,output:null,prog:0,smelting:false});
  placedStorage.length=0;
  placedStorage.push({kind:'caja',tx:bx-3,ty:by+2,name:'CAJA',color:2,items:Array(9).fill(null)});
  placedStorage.push({kind:'cofre',tx:bx+3,ty:by+2,name:'COFRE',color:4,items:Array(16).fill(null)});
  placedBeds.length=0;placedBeds.push({tx:bx-1,ty:by+3,rot:0});
  placedLavabos.length=0;placedLavabos.push({tx:bx+2,ty:by+3});
  placedCampfires.length=0;placedCampfires.push({tx:bx,ty:by+2,logs:3,lit:true,fuel:100});
  placedFlags.length=0;placedFlags.push({tx:bx+4,ty:by,base:true,color:0});
  mmRef={tx:bx-5,ty:by+4,seen:true};
  Z.length=0;spawnZAt(P.x+5*T,P.y-2*T,0);
  _mmLast=0;drawMinimap();
  return{bx,by,bindMap:BIND.map,bindMute:BIND.mute,
   actions:ACTIONS.filter(a=>a[0]==='map').length,
   snd:typeof SND!=='undefined'?SND.mapaAbrir:null};
 });
 check('M abre el mapa (reasignable) y silencio pasa a N',
  setup.bindMap==='KeyM'&&setup.bindMute==='KeyN'&&setup.actions===1,setup);
 check('sonido de pergamino registrado',/mapa_abrir\.ogg/.test(setup.snd||''),setup.snd);
 const sndDur=await page.evaluate(()=>new Promise(res=>{
  const a=new Audio(SND.mapaAbrir);a.onloadedmetadata=()=>res(a.duration);
  a.onerror=()=>res(-1);setTimeout(()=>res(-2),4000)}));
 check('sonido carga y dura ~1,42 s',sndDur>1.3&&sndDur<1.55,sndDur);
 await page.waitForTimeout(600);
 await page.screenshot({path:OUT+'/00_base_antes_del_mapa.png'});
 // Abrir con M de verdad y medir margen / pausa
 await page.keyboard.press('KeyM');await page.waitForTimeout(500);
 const before=await page.evaluate(()=>({zx:Z[0].x,zy:Z[0].y,gameMin,hunger:P.hunger,px:P.x,py:P.y}));
 let s=await page.evaluate(()=>{
  const panel=document.getElementById('bigMapPanel').getBoundingClientRect();
  return{open:bigMapOpen,hidden:document.getElementById('bigMap').hidden,
   panel:{left:panel.left,top:panel.top,right:panel.right,bottom:panel.bottom,w:panel.width,h:panel.height},
   zoom:bigMapZoom,view:bigMapView};});
 check('M abre el mapa grande',s.open&&!s.hidden,s);
 check('margen pequeño lados/arriba: se ve el juego detrás, no tapa todo',
  s.panel.left>=24&&s.panel.top>=16&&s.panel.right<=1256&&s.panel.bottom<=704&&s.panel.w>1100,s.panel);
 await page.screenshot({path:OUT+'/01_mapa_abierto_construcciones.png'});
 // Pausa real: 2,5 s con W pulsada dentro del mapa
 await page.keyboard.down('KeyW');await page.waitForTimeout(2500);await page.keyboard.up('KeyW');
 const during=await page.evaluate(()=>({zx:Z[0].x,zy:Z[0].y,gameMin,hunger:P.hunger,px:P.x,py:P.y,open:bigMapOpen}));
 check('pausa real: zombi, reloj, hambre y jugador congelados',
  during.open&&during.zx===before.zx&&during.zy===before.zy&&
  during.gameMin===before.gameMin&&during.hunger===before.hunger&&
  during.px===before.px&&during.py===before.py,{before,during});
 // Colores exactos: base del mapa == mmTileColor; construcciones marcadas
 s=await page.evaluate(()=>{
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const bg=_bigMapBase.getContext('2d');
  const bx=Math.floor(P.x/T),by=Math.floor(P.y/T);
  const wallPx=[...bg.getImageData(bx-2,by-4,1,1).data].slice(0,3);
  const doorPx=[...bg.getImageData(bx,by-4,1,1).data].slice(0,3);
  const floorPx=[...bg.getImageData(bx-1,by+1,1,1).data].slice(0,3);
  const cv=document.getElementById('bigMapCv'),g=cv.getContext('2d');
  const at=(tx,ty,want)=>{const x=Math.round(bigMapView.dx+(tx+.5)*bigMapView.scale),
   y=Math.round(bigMapView.dy+(ty+.5)*bigMapView.scale);
   const img=g.getImageData(x-6,y-6,13,13).data;
   for(let i=0;i<img.length;i+=4)if(img[i]===want[0]&&img[i+1]===want[1]&&img[i+2]===want[2])return want;
   return[...g.getImageData(x,y,1,1).data].slice(0,3)};
  return{wallPx,wallWant:hex(mmTileColor(bx-2,by-4)),
   doorPx,doorWant:hex(mmTileColor(bx,by-4)),
   floorPx,floorWant:hex(mmTileColor(bx-1,by+1)),
   cajaPx:at(bx-3,by+2,hex(STORAGE_COLORS[2].light)),cajaWant:hex(STORAGE_COLORS[2].light),
   mesaPx:at(bx-2.5,by-2,[232,216,176]),hornoPx:at(bx+2.5,by-2,[86,91,97])};
 });
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 check('terreno con el color exacto del minimapa (muro ladrillo, puerta hierro, baldosa)',
  eq(s.wallPx,s.wallWant)&&eq(s.doorPx,s.doorWant)&&eq(s.floorPx,s.floorWant),s);
 check('construcciones visibles con su color (caja azul, mesa, horno)',
  eq(s.cajaPx,s.cajaWant)&&eq(s.mesaPx,[232,216,176])&&eq(s.hornoPx,[86,91,97]),s);
 // Flechita según la mirada (aim) en 4 direcciones
 const arrow=await page.evaluate(()=>{
  const cv=document.getElementById('bigMapCv'),g=cv.getContext('2d');
  const px=bigMapView.dx+(P.x/T)*bigMapView.scale,py=bigMapView.dy+(P.y/T)*bigMapView.scale;
  const creamN=(x0,y0,x1,y1)=>{let n=0;const img=g.getImageData(x0,y0,x1-x0,y1-y0).data;
   for(let i=0;i<img.length;i+=4)if(img[i]>240&&img[i+1]>225&&img[i+2]>180)n++;return n};
  const out={};
  for(const[name,a]of[['este',0],['sur',Math.PI/2],['oeste',Math.PI],['norte',-Math.PI/2]]){
   aim=a;drawBigMap();
   const E=creamN(px+3,py-6,px+16,py+6),W=creamN(px-16,py-6,px-3,py+6);
   const S=creamN(px-6,py+3,px+6,py+16),N=creamN(px-6,py-16,px+6,py-3);
   out[name]={E,W,S,N,ok:(name==='este'&&E>W+4)||(name==='oeste'&&W>E+4)||
                        (name==='sur'&&S>N+4)||(name==='norte'&&N>S+4)};}
  aim=0;drawBigMap();return out;});
 check('flechita apunta a donde mira la cabeza (E/S/O/N)',
  arrow.este.ok&&arrow.sur.ok&&arrow.oeste.ok&&arrow.norte.ok,arrow);
 // Zoom con ruedita y arrastre
 const z0=await page.evaluate(()=>bigMapZoom);
 await page.mouse.move(640,360);await page.mouse.wheel(0,-600);await page.waitForTimeout(250);
 const z1=await page.evaluate(()=>bigMapZoom);
 check('ruedita acerca el mapa',z1>z0,{z0,z1});
 const c0=await page.evaluate(()=>({cx:bigMapCX,cy:bigMapCY}));
 await page.mouse.move(640,360);await page.mouse.down();
 await page.mouse.move(520,300,{steps:8});await page.mouse.up();await page.waitForTimeout(200);
 const c1=await page.evaluate(()=>({cx:bigMapCX,cy:bigMapCY}));
 check('arrastrar mueve el mapa',Math.abs(c1.cx-c0.cx)>1&&Math.abs(c1.cy-c0.cy)>0.5,{c0,c1});
 await page.evaluate(()=>{bigMapZoom=12;bigMapCX=Math.floor(P.x/T);bigMapCY=Math.floor(P.y/T);aim=0;drawBigMap()});
 await page.waitForTimeout(300);
 await page.screenshot({path:OUT+'/04_mapa_zoom_construcciones.png'});
 // Vista completa de la isla (zoom fuera) para la captura
 await page.evaluate(()=>{bigMapZoom=1;bigMapCX=300;bigMapCY=300;drawBigMap()});
 await page.waitForTimeout(300);
 await page.screenshot({path:OUT+'/02_mapa_isla_completa.png'});
 // ESC cierra, botón abre, X cierra, M cierra
 await page.keyboard.press('Escape');await page.waitForTimeout(250);
 s=await page.evaluate(()=>({open:bigMapOpen,hidden:document.getElementById('bigMap').hidden}));
 check('ESC cierra el mapa',!s.open&&s.hidden,s);
 await page.click('#mapBtn');await page.waitForTimeout(400);
 s=await page.evaluate(()=>({open:bigMapOpen}));
 check('botón MAPA abre',s.open,s);
 await page.screenshot({path:OUT+'/03_mapa_boton_abierto.png'});
 await page.click('#bigMapClose');await page.waitForTimeout(250);
 s=await page.evaluate(()=>({open:bigMapOpen}));
 check('X cierra el mapa',!s.open,s);
 await page.keyboard.press('KeyM');await page.waitForTimeout(350);
 await page.keyboard.press('KeyM');await page.waitForTimeout(250);
 s=await page.evaluate(()=>({open:bigMapOpen,hidden:document.getElementById('bigMap').hidden}));
 check('M abre y M cierra',!s.open&&s.hidden,s);
 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
