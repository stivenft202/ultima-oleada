// 3 arreglos v2 (2026-12-12): recorrido DIOS jugando por TODAS las parejas
// naturales presentes + playa + fogata escenario exacto. Video de evidencia.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_3arreglos2_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_3arreglos2',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'),{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261212,'playa','supervivencia');if(!godMode)toggleGodMode();calmMode=true;godNoclip=true;Z.length=0;weather='sunny';gameMin=13*60;setCamZoom(2);document.getElementById('wrap').focus();const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 await sleep(700);
 const fps=await ev(()=>new Promise(res=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<3000)requestAnimationFrame(f);else res(Math.round(n/((performance.now()-t0)/1000)))};requestAnimationFrame(f)}));
 console.log('FPS_ENTORNO_HEADLESS',fps);
 async function walk(keys,ms){
  await page.keyboard.down('Space');
  for(const k of keys)await page.keyboard.down(k);
  await sleep(ms);
  for(const k of keys)await page.keyboard.up(k);
  await page.keyboard.up('Space');
 }
 // PLAYA jugando: spawn en arena -> norte a pradera despacio (sin correr
 // para que se vea la transición), diagonal por la costa, vuelta a arena
 await ev(()=>{P.x=spawnTX*T+16;P.y=spawnTY*T+16;camX=P.x-VW/2;camY=P.y-VH/2;Z.length=0;document.getElementById('wrap').focus()});
 await sleep(600);
 await page.screenshot({path:path.join(OUT,'01_playa_arena.png')});
 await page.keyboard.down('KeyW');await sleep(2600);await page.keyboard.up('KeyW');
 await page.screenshot({path:path.join(OUT,'02_playa_transicion.png')});
 await walk(['KeyD','KeyW'],2200);
 await page.screenshot({path:path.join(OUT,'03_playa_costa_diagonal.png')});
 await page.keyboard.down('KeyS');await sleep(2600);await page.keyboard.up('KeyS');
 await page.screenshot({path:path.join(OUT,'04_playa_vuelta_arena.png')});
 await walk(['KeyA','KeyS'],1800);
 await page.screenshot({path:path.join(OUT,'05_playa_costa_oeste.png')});
 console.log('PLAYA_OK',JSON.stringify(await ev(()=>({tx:Math.floor(P.x/T),ty:Math.floor(P.y/T)}))));
 // TODAS las parejas naturales presentes en la semilla: corredor y cruce caminando
 const plan=await ev(()=>{
  const clear=(x,y)=>{const t=M[y]&&M[y][x];return [0,1,6,7,13,20,32,41].includes(t)};
  const fam=(x,y)=>{const f=_groundFam(x,y);return f?f.key:null};
  const pairs={};
  for(let y=10;y<MH-10;y++)for(let x=10;x<MW-10;x++){
   const a=fam(x,y);if(!a||!_isNaturalFam(a)||!clear(x,y))continue;
   for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){
    const b=fam(x+dx,y+dy);if(!b||!_isNaturalFam(b)||b===a||!clear(x+dx,y+dy))continue;
    const k=[a,b].sort().join('<->');
    if(pairs[k])continue;
    let ok=true;
    for(let s=-6;s<=6;s++)if(!clear(x+dx*s,y+dy*s)){ok=false;break}
    if(ok)pairs[k]={x,y,dx,dy};
   }
  }
  return pairs;
 });
 console.log('PAREJAS_CON_CORREDOR',JSON.stringify(plan));
 const names={'grass0<->sand':'pradera-desierto/playa','grass4<->sand':'bosque-arena','grass3<->sand':'jungla-arena','grass0<->swamp':'pradera-pantano','grass4<->swamp':'bosque-pantano','grass0<->grass3':'pradera-jungla','grass0<->grass4':'pradera-bosque','grass3<->grass4':'jungla-bosque','dirt<->grass0':'tierra-pradera','dirt<->grass4':'tierra-bosque','dirt<->grass3':'tierra-jungla'};
 const keyFor=(dx,dy)=>dx>0?'KeyD':dx<0?'KeyA':dy>0?'KeyS':'KeyW';
 let idx=6;
 for(const k of Object.keys(plan)){
  const c=plan[k],label=names[k]||k;
  await ev(([x,y])=>{P.x=x*T+16;P.y=y*T+16;camX=P.x-VW/2;camY=P.y-VH/2;Z.length=0;document.getElementById('wrap').focus()},[c.x-c.dx*6,c.y-c.dy*6]);
  await sleep(450);
  await page.keyboard.down('Space');await page.keyboard.down(keyFor(c.dx,c.dy));
  await sleep(1500); // sobre el borde
  await page.screenshot({path:path.join(OUT,String(idx).padStart(2,'0')+'_'+label.replace(/[^a-z-]/gi,'_')+'_borde.png')});
  await sleep(1300);await page.keyboard.up(keyFor(c.dx,c.dy));await page.keyboard.up('Space');
  const pos=await ev(()=>({tx:Math.floor(P.x/T),ty:Math.floor(P.y/T)}));
  console.log('CRUCE',label,JSON.stringify({borde:[c.x,c.y],pos}));
  idx++;
 }
 // FOGATA escenario exacto: pistola equipada, antorcha SOLO en inventario,
 // varias fogatas prefabricadas (el modo sigue activo tras colocar)
 const setup=await ev(()=>{
  let spot=null;
  outer:for(let y=spawnTY-14;y<spawnTY-4;y++)for(let x=spawnTX-8;x<spawnTX+8;x++){
   let ok=true;
   for(let j=-1;j<=2;j++)for(let i=-1;i<=7;i++){const t=M[y+j]&&M[y+j][x+i];if(t!==0&&t!==6&&t!==7){ok=false;break}}
   if(ok){spot=[x,y];break outer}
  }
  if(!spot)spot=[spawnTX,spawnTY-8];
  P.x=spot[0]*T+16;P.y=spot[1]*T+16;camX=P.x-VW/2;camY=P.y-VH/2;Z.length=0;godNoclip=false;
  invAdd('pistol',1);invAdd('balasPistola',60);invAdd('fogata',3);invAdd('log',12);invAdd('antorcha',1);
  equipToHand('pistol',1);activeHand=1;sel=1;syncInv();syncWeapon();
  P.mag[0]=12;P.ammo=12;P.res[0]=48;P.cd=0;Bu.length=0;
  document.getElementById('wrap').focus();
  return{spot,ammo:P.ammo,hotbar:hotbar.map(s=>s?s.id:null),invAnt:invCount('antorcha'),hasFire:campfireHasFire()};
 });
 console.log('FOGATA_SETUP',JSON.stringify(setup));
 chk('antorcha solo en inventario',setup.invAnt>=1&&!setup.hotbar.includes('antorcha'),setup.hotbar);
 const screenOf=async(wx,wy)=>await ev(([wx,wy])=>{
  const r=document.getElementById('c').getBoundingClientRect();
  return{x:r.left+(wx-camX)/VW*r.width,y:r.top+(wy-camY)/VH*r.height};
 },[wx,wy]);
 async function placeCampfire(dxTiles){
  const before=await ev(()=>({n:placedCampfires.length,ammo:P.ammo}));
  await ev(()=>{useItem('fogata')});await sleep(250);
  const target=await ev(dx=>({tx:Math.floor(P.x/T)+dx,ty:Math.floor(P.y/T)}),dxTiles);
  const pt=await screenOf(target.tx*32+16,target.ty*32+16);
  await page.mouse.move(pt.x,pt.y);await sleep(200);
  await page.mouse.down();await sleep(600);
  const during=await ev(()=>({n:placedCampfires.length,ammo:P.ammo,bu:Bu.length,mode:fogataMode}));
  await page.mouse.up();await sleep(300);
  console.log('COLOCAR',JSON.stringify({target,before,during}));
  chk('fogata colocada sin disparar',during.n===before.n+1&&during.ammo===before.ammo&&during.bu===0,during);
  return target;
 }
 async function feedLogs(){for(let i=0;i<3;i++){await page.keyboard.press('KeyE');await sleep(350)}}
 const cf1=await placeCampfire(2);
 await feedLogs();
 chk('3 troncos con E',await ev(()=>placedCampfires[placedCampfires.length-1].logs)===3);
 const iconPt=await screenOf(cf1.tx*32+16,cf1.ty*32-10);
 await page.mouse.move(iconPt.x,iconPt.y);await sleep(300);
 await page.screenshot({path:path.join(OUT,'fogata_icono_encender.png')});
 await page.mouse.down();await sleep(600);
 let lit1=await ev(()=>({lit:placedCampfires[placedCampfires.length-1].lit,ammo:P.ammo,bu:Bu.length}));
 await page.mouse.up();await sleep(400);
 console.log('CF1_CLIC_ICONO',JSON.stringify(lit1));
 chk('enciende clic icono, antorcha en inventario, sin disparar',lit1.lit===true&&lit1.ammo===12&&lit1.bu===0,lit1);
 await page.screenshot({path:path.join(OUT,'fogata_encendida.png')});
 await ev(()=>{fogataMode=false;P.y-=5*T;camX=P.x-VW/2;camY=P.y-VH/2});await sleep(400);
 const cf2=await placeCampfire(2);
 await feedLogs();
 await page.keyboard.press('KeyE');await sleep(500);
 let lit2=await ev(()=>({lit:placedCampfires[placedCampfires.length-1].lit,ammo:P.ammo,bu:Bu.length}));
 console.log('CF2_E',JSON.stringify(lit2));
 chk('enciende con E sin disparar',lit2.lit===true&&lit2.ammo===12&&lit2.bu===0,lit2);
 await ev(()=>{fogataMode=false;P.y-=5*T;camX=P.x-VW/2;camY=P.y-VH/2;invRemove('antorcha',invCount('antorcha'));invRemove('mechero',invCount('mechero'))});await sleep(400);
 const cf3=await placeCampfire(2);
 await feedLogs();
 const icon3=await screenOf(cf3.tx*32+16,cf3.ty*32-10);
 await page.mouse.move(icon3.x,icon3.y);await sleep(200);
 await page.mouse.down();await sleep(500);
 let noFire=await ev(()=>({lit:placedCampfires[placedCampfires.length-1].lit,ammo:P.ammo,bu:Bu.length}));
 await page.mouse.up();await sleep(300);
 chk('sin fuego no enciende ni dispara',noFire.lit===false&&noFire.ammo===12&&noFire.bu===0,noFire);
 await ev(()=>{invAdd('antorcha',1)});
 const icon3b=await screenOf(cf3.tx*32+16,cf3.ty*32-10);
 await page.mouse.move(icon3b.x,icon3b.y);await sleep(200);
 await page.mouse.down();await sleep(500);
 let lit3=await ev(()=>({lit:placedCampfires[placedCampfires.length-1].lit,ammo:P.ammo,bu:Bu.length}));
 await page.mouse.up();await sleep(400);
 chk('con antorcha en inventario enciende sin disparar',lit3.lit===true&&lit3.ammo===12&&lit3.bu===0,lit3);
 await page.screenshot({path:path.join(OUT,'fogata3_encendida.png')});
 console.log('ERRORES',JSON.stringify(errs));
 chk('cero errores consola/página',errs.length===0,errs);
 console.log('RESULTADO pass='+pass+' fail='+fail+' fps_entorno='+fps);
 await ctx.close();
 console.log('VIDEOS',JSON.stringify(fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'))));
 if(fail)process.exitCode=1;
})().catch(e=>{console.error('FATAL',e);process.exitCode=1});
