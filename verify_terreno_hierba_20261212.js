// Terreno sin tablero + hierba por bioma + icono ALL + TAB (2026-12-12)
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_terreno_hierba_20261212');
fs.mkdirSync(OUT,{recursive:true});
const HTML=process.argv[2],TAG=process.argv[3]||'despues';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_terreno_'+TAG,{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:TAG==='despues'?{dir:OUT,size:{width:1280,height:720}}:undefined});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+HTML);
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();weather='sunny';gameMin=13*60});
 await page.waitForTimeout(600);
 // Buscar transiciones reales: hierba junto a arena, tierra, pantano; centros de bioma
 const spots=await ev(()=>{
  const find=(pred)=>{for(let y=5;y<MH-5;y++)for(let x=5;x<MW-5;x++)if(pred(x,y))return[x,y];return null};
  const adj=(x,y,t)=>[[1,0],[-1,0],[0,1],[0,-1]].some(d=>M[y+d[1]]&&M[y+d[1]][x+d[0]]===t);
  return{
   pradera:find((x,y)=>M[y][x]===0&&BM[y*MW+x]===0&&(adj(x,y,32)||adj(x,y,13)||adj(x,y,41))),
   desierto:find((x,y)=>M[y][x]===32&&adj(x,y,0)),
   jungla:find((x,y)=>M[y][x]===0&&BM[y*MW+x]===3),
   pantano:find((x,y)=>M[y][x]===41),
   playa:[spawnTX,spawnTY],
   bosque:find((x,y)=>M[y][x]===0&&BM[y*MW+x]===4),
  }});
 console.log('spots',JSON.stringify(spots));
 for(const [name,sp] of Object.entries(spots)){
  if(!sp){chk('spot '+name,false);continue}
  await ev(([x,y])=>{P.x=x*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0},sp);
  await page.waitForTimeout(900);
  await page.screenshot({path:path.join(OUT,TAG+'_'+name+'.png')});
 }
 if(TAG==='despues'){
  // FPS + coste horneado de un chunk
  const perf=await ev(async()=>{
   const t0=performance.now();let n=0;
   for(let cy=0;cy<8;cy++)for(let cx=0;cx<8;cx++){paintChunk(cx+20,cy+20);n++}
   const bake=(performance.now()-t0)/n;
   const frames=await new Promise(res=>{let c=0;const s=performance.now();const f=()=>{c++;if(performance.now()-s<2000)requestAnimationFrame(f);else res(c)};requestAnimationFrame(f)});
   return{bakeMs:+bake.toFixed(2),fps:frames/2}});
  console.log('perf',JSON.stringify(perf));chk('horneado chunk medido',perf.bakeMs>0,perf);
  // Caminar en pradera para el video
  await ev(([x,y])=>{P.x=x*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear()},spots.pradera||spots.playa);
  await page.waitForTimeout(700);
  await page.keyboard.down('KeyD');await page.waitForTimeout(2600);await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS');await page.waitForTimeout(1800);await page.keyboard.up('KeyS');
  // TAB oculta todo
  const vis=()=>ev(()=>{const v=id=>{const e=document.getElementById(id);if(!e)return 'absent';const s=getComputedStyle(e);return s.display==='none'||e.hidden?'hidden':'visible'};
   return{mm:v('mmWrap'),cam:v('camZoom'),cons:v('constructBtn'),gear:v('gearBtn'),hot:v('hotbar'),hud:document.querySelector('.hud')?getComputedStyle(document.querySelector('.hud')).display:'absent'}});
  const before=await vis();console.log('antes TAB',JSON.stringify(before));
  await page.keyboard.press('Tab');await page.waitForTimeout(400);
  const hidden=await vis();console.log('con TAB',JSON.stringify(hidden));
  chk('TAB oculta minimapa',hidden.mm==='hidden',hidden);
  chk('TAB oculta zoom camara +/-',hidden.cam==='hidden',hidden);
  chk('TAB oculta construccion',hidden.cons==='hidden'||hidden.cons==='absent',hidden);
  chk('TAB oculta engranaje y hotbar',hidden.gear==='hidden'&&hidden.hot==='hidden',hidden);
  await page.screenshot({path:path.join(OUT,'tab_sin_interfaz.png')});
  await page.keyboard.press('Tab');await page.waitForTimeout(400);
  const back=await vis();console.log('tras TAB de vuelta',JSON.stringify(back));
  chk('TAB de vuelta reaparece minimapa',back.mm===before.mm,back);
  await page.screenshot({path:path.join(OUT,'tab_interfaz_vuelta.png')});
  // Icono ALL en inventario DIOS, zoom
  await ev(()=>{openGodInv()});
  await page.waitForTimeout(700);
  const box=await page.evaluate(()=>{const cv=document.querySelector('#godCats [data-caticon="catAll"]');const r=cv.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}});
  await page.screenshot({path:path.join(OUT,'godinv_all.png')});
  await page.screenshot({path:path.join(OUT,'godinv_all_zoom.png'),clip:{x:Math.max(0,box.x-10),y:Math.max(0,box.y-10),width:box.width+20,height:box.height+20}});
  const lightPx=await ev(()=>{const cv=document.querySelector('#godCats [data-caticon="catAll"]');const c=cv.getContext('2d');const d=c.getImageData(0,0,cv.width,cv.height).data;let light=0;for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],a=d[i+3];if(a>128&&Math.min(r,g,b)>180&&Math.max(r,g,b)-Math.min(r,g,b)<30)light++}return light});
  chk('icono ALL sin pixelitos blancos',lightPx===0,{lightPx});
 }
 chk('cero errores',errs.length===0,errs.slice(0,5));
 console.log('RESULTADO '+pass+' PASS '+fail+' FAIL');
 await ctx.close();
 // renombrar video
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 if(vids.length)fs.renameSync(path.join(OUT,vids[0]),path.join(OUT,'terreno_hierba.webm'));
})();
