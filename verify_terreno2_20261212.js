// Correcciones terreno 2 (2026-12-12): interior suave, mina sin marco,
// playa sin franja, piedritas sin x1, flores contenidas por zonas
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_terreno2_20261212');
fs.mkdirSync(OUT,{recursive:true});
const HTML=path.join(PILOT,'dist','ultima-oleada.html');
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_terreno2',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+HTML,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();weather='sunny';gameMin=13*60});
 await page.waitForTimeout(600);
 const info=await ev(()=>{
  const z=miniMineZones[0]||null;
  // familia de suelo de un tile de tierra de la zona de mina y de su vecino hierba
  let famDirt=null,famGrass=null;
  if(z)for(let y=z.cy-6;y<=z.cy+6&&!famDirt;y++)for(let x=z.cx-6;x<=z.cx+6;x++)
   if(M[y]&&M[y][x]===13){famDirt=_groundFam(x,y);break}
  // costa: tile de hierba junto a la banda de arena
  let coast=null;
  outer:for(let y=5;y<MH-5;y++)for(let x=5;x<MW-5;x++){
   if(M[y][x]!==0)continue;
   const dx=x*T+16-islandCX,dy=y*T+16-islandCY,a=Math.atan2(dy,dx);
   const d=Math.hypot(dx,dy)-(islandR(a)-sandW(a));
   if(d>-70&&d<-20){coast=[x,y];break outer}
  }
  const famCoastNb=coast?[[1,0],[-1,0],[0,1],[0,-1]].map(dd=>{const f=_groundFam(coast[0]+dd[0],coast[1]+dd[1]);return f?f.key:null}):[];
  // tono base continuo: diferencia máxima entre tiles vecinos de pradera
  let maxDiff=0;const rgb=c=>c.match(/\d+/g).map(Number);
  for(let y=20;y<120;y++)for(let x=20;x<200;x++){
   if(M[y][x]!==0||M[y][x+1]!==0)continue;
   const a=rgb(grassBaseCol(x,y)),b=rgb(grassBaseCol(x+1,y));
   maxDiff=Math.max(maxDiff,Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]));
  }
  return{z:z?{cx:z.cx,cy:z.cy}:null,famDirt,famCoastNb,coast,maxDiff,spawn:[spawnTX,spawnTY]};
 });
 console.log('info',JSON.stringify(info));
 chk('zona de mina existe',!!info.z,info.z);
 chk('tierra de mina = dirt marrón, no arena',info.famDirt&&info.famDirt.key==='dirt'&&info.famDirt.col==='#6b5a42',info.famDirt);
 chk('vecinos de costa sin familia arena (sin dientes amarillos)',!info.famCoastNb.includes('sand'),info.famCoastNb);
 chk('tono hierba continuo entre vecinos (dif. pequeña)',info.maxDiff<=14,info.maxDiff);
 const shot=async(name,x,y,wait=900)=>{await ev(([x,y])=>{P.x=x*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0},[x,y]);await page.waitForTimeout(wait);await page.screenshot({path:path.join(OUT,name+'.png')})};
 if(info.z)await shot('mina_sin_marco',info.z.cx,info.z.cy);
 if(info.coast)await shot('playa_sin_franja',info.coast[0],info.coast[1]);
 await shot('pradera_flores',info.spawn[0]+14,info.spawn[1]-6);
 // piedritas sin x1: recogibles de mineral junto al jugador, zoom de cámara
 await ev(([x,y])=>{P.x=x*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();
  Pk.push({kind:'res',id:'stone',n:1,x:P.x-46,y:P.y+26});
  Pk.push({kind:'res',id:'menaCobre',n:1,x:P.x+46,y:P.y+26});
  Pk.push({kind:'res',id:'log',n:3,x:P.x,y:P.y+52});
 },info.spawn);
 await page.waitForTimeout(700);
 await page.screenshot({path:path.join(OUT,'piedritas_sin_x1.png')});
 // flores: contar matas flor y colores por zona en un área de pradera
 const flores=await ev(()=>{
  let tuftFlower=0,tuftTotal=0;const cols=new Set();
  for(let y=spawnTY-40;y<spawnTY+10;y++)for(let x=spawnTX-40;x<spawnTX+40;x++){
   if(x<1||y<1||x>=MW-1||y>=MH-1)continue;
   for(const f of _tuftFixed(x,y)){tuftTotal++;if(f.form==='flower'){tuftFlower++;cols.add(f.fcol)}}
  }
  return{tuftFlower,tuftTotal,cols:[...cols]};
 });
 console.log('flores',JSON.stringify(flores));
 chk('flores de mata escasas (<10% de matas)',flores.tuftTotal===0||flores.tuftFlower/flores.tuftTotal<.1,flores);
 chk('máximo 3 colores de flor',flores.cols.length<=3,flores.cols);
 // video: caminar mina -> pradera
 if(info.z){await shot('video_ini',info.z.cx-8,info.z.cy,600);
  await page.keyboard.down('KeyD');await page.waitForTimeout(3000);await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS');await page.waitForTimeout(1800);await page.keyboard.up('KeyS');}
 const perf=await ev(async()=>{
  const frames=await new Promise(res=>{let c=0;const s=performance.now();const f=()=>{c++;if(performance.now()-s<2000)requestAnimationFrame(f);else res(c)};requestAnimationFrame(f)});
  return{fps:frames/2}});
 console.log('perf',JSON.stringify(perf));
 chk('sin errores',errs.length===0,errs.slice(0,5));
 console.log('RESULTADO '+pass+' PASS / '+fail+' FAIL');
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 for(const v of vids)fs.renameSync(path.join(OUT,v),path.join(OUT,'terreno2.webm'));
 process.exit(fail?1:0);
})();
