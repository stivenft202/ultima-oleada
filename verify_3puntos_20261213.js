// Verificación 3 puntos (2026-12-13): tanques/zombis caminando,
// meteorito orden de dibujo + colisión, transición playa->césped.
// Ensambla src/ en /tmp (NO dist, NO publish, NO sync) y juega con Playwright.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname;
const OUT_PLAYA=path.join(PILOT,'verify_playa_cesped_20261213');
const OUT_OTROS=path.join(PILOT,'verify_tanques_meteorito_20261213');
fs.mkdirSync(OUT_PLAYA,{recursive:true});fs.mkdirSync(OUT_OTROS,{recursive:true});
const PREFIX=process.argv[2]||'base_';
// --- ensamblado temporal (misma receta que build.js, salida en /tmp) ---
const SRC=path.join(PILOT,'src');
const CSS_ORDER=['fonts.css','tokens.css','layout.css','hud.css','inventory.css','components.css','menus.css','shop.css','design-system.css'];
const JS_ORDER=['core.js','platform.js','sprites_pilot.js','world.js','audio.js','data.js','sfx.js','save.js','game.js','random_events.js','gore.js','entities.js','input.js','characters.js','clock.js','ui/item-art.js','ui/ui-components.js','ui/shop-ui.js','ui/inventory-ui.js','ui/menu-ui.js','combat.js','update.js','renderer.js','design-system.js','main.js'];
const manifest=JSON.parse(fs.readFileSync(path.join(SRC,'assets','manifest.json'),'utf8'));
const embed=t=>t.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g,(m,p)=>{const e=manifest[p];if(!e)throw new Error('asset '+p);return 'data:'+e.mime+';base64,'+fs.readFileSync(path.join(SRC,'assets',p)).toString('base64')});
const css=embed(CSS_ORDER.map(n=>fs.readFileSync(path.join(SRC,'css',n),'utf8')).join('\n'));
const js=embed(JS_ORDER.map(n=>fs.readFileSync(path.join(SRC,'js',n),'utf8')).join('\n;\n'));
let tpl=fs.readFileSync(path.join(SRC,'index.html'),'utf8');
const html=tpl.replace('/*__CSS__*/',()=>css).replace('/*__JS__*/',()=>js);
const HTML='/tmp/uo_verify/juego_verify.html';
fs.writeFileSync(HTML,html);
console.log('html temporal',HTML,html.length,'bytes');
// ---
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_3puntos',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT_OTROS,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+HTML,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await sleep(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261213,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();weather='sunny';gameMin=13*60;if(typeof setToneSat==='function')setToneSat(true)});
 await sleep(700);
 const shot=async(dir,name)=>{await page.screenshot({path:path.join(dir,PREFIX+name+'.png')});console.log('shot',PREFIX+name)};
 // ---------- PLAYA: varias zonas de la costa ----------
 const zonas=[['sur',Math.PI/2],['sureste',Math.PI/4],['este',0.15],['noreste',-Math.PI/4],['norte',-Math.PI/2],['oeste',Math.PI-0.2],['suroeste',Math.PI*0.78]];
 for(const [nombre,a] of zonas){
  const info=await ev((a)=>{
   const rB=islandR(a)-sandW(a);
   const bx=islandCX+Math.cos(a)*rB,by=islandCY+Math.sin(a)*rB;
   // jugador en el borde hierba/arena, mirando a la costa
   P.x=bx-Math.cos(a)*30;P.y=by-Math.sin(a)*30;
   camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
   return{bx:Math.round(bx),by:Math.round(by),sandW:Math.round(sandW(a)),px:Math.round(P.x),py:Math.round(P.y)};
  },a);
  await sleep(1000);
  await shot(OUT_PLAYA,'playa_'+nombre);
  console.log(' zona',nombre,JSON.stringify(info));
 }
 // paseo jugando por la transición sur (teclas reales)
 await ev(()=>{const a=Math.PI/2,rB=islandR(a)-sandW(a);P.x=islandCX+Math.cos(a)*rB-260;P.y=islandCY+Math.sin(a)*rB-24;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear()});
 await sleep(700);
 await page.keyboard.down('d');await sleep(2600);await page.keyboard.up('d');
 await shot(OUT_PLAYA,'playa_paseo_sur');
 if(process.env.ONLY==='playa'){chk('cero errores',errs.length===0,errs.slice(0,5));console.log('RESULTADO',pass,'PASS',fail,'FAIL');await ctx.close();return}
 // ---------- ZOMBIS: fila de tipos caminando hacia el jugador ----------
 await ev(()=>{
  // zona llana de pradera lejos de la costa
  P.x=islandCX;P.y=islandCY+300;camX=P.x-VW/2;camY=P.y-VH/2;chunkCache.clear();Z.length=0;
  const tipos=[3,3,3,2,6,4,0,1,5];
  tipos.forEach((t,i)=>{spawnZAt(P.x-240+i*60,P.y-120,t);const z=Z[Z.length-1];z.variante=(i%3)+1;z.ph=i*0.9;z.hp=99999});
 });
 await sleep(400);
 for(let k=0;k<4;k++){await shot(OUT_OTROS,'zombis_caminando_'+k);await sleep(450)}
 const zinfo=await ev(()=>Z.map(z=>({t:z.t,x:Math.round(z.x),y:Math.round(z.y),ph:+z.ph.toFixed(2),sp:Math.round(z.sp)})));
 console.log('zombis',JSON.stringify(zinfo));
 // tanques de cerca, 3 variantes, secuencia
 await ev(()=>{Z.length=0;[1,2,3].forEach((v,i)=>{spawnZAt(P.x-90+i*90,P.y-95,3);const z=Z[Z.length-1];z.variante=v;z.ph=i*2.1;z.hp=99999})});
 await sleep(300);
 for(let k=0;k<4;k++){await shot(OUT_OTROS,'tanques_cerca_'+k);await sleep(500)}
 // ---------- METEORITO ----------
 const minfo=await ev(()=>{
  Z.length=0;placedMeteors.length=0;
  const m={x:P.x,y:P.y-40,d:8,seed:1234567};placedMeteors.push(m);
  return{x:m.x,y:m.y,d:m.d,baseY:m.y+(m.d*T/2)*.55};
 });
 console.log('meteorito',JSON.stringify(minfo));
 const lados=[['sur',0,1],['norte',0,-1],['este',1,0],['oeste',-1,0],['sureste',0.7,0.7],['suroeste',-0.7,0.7]];
 for(const [nombre,dx,dy] of lados){
  const st=await ev(([dx,dy])=>{
   const m=placedMeteors[0],r=m.d*T/2;
   // colocarse lejos y caminar hacia la roca con mv() hasta chocar
   P.x=m.x+dx*(r+170);P.y=m.y+dy*(r+170);
   let pasos=0;
   for(let i=0;i<400;i++){const ox=P.x,oy=P.y;mv(P,-dx*2,0);mv(P,0,-dy*2);pasos++;if(Math.abs(P.x-ox)<.01&&Math.abs(P.y-oy)<.01)break}
   camX=P.x-VW/2;camY=P.y-VH/2;
   return{px:Math.round(P.x),py:Math.round(P.y),mx:m.x,my:m.y,baseY:Math.round(m.y+r*.55),pasos,
     distCentro:Math.round(Math.hypot(P.x-m.x,P.y-m.y)),r};
  },[dx,dy]);
  await sleep(800);
  await shot(OUT_OTROS,'meteorito_'+nombre);
  console.log(' lado',nombre,JSON.stringify(st));
  if(nombre==='sur')chk('meteorito sur: pies al sur de la base de la roca',st.py>st.baseY,st);
  if(nombre==='norte')chk('meteorito norte: pies al norte de la base',st.py<st.baseY,st);
 }
 // zombi al sur de la roca con jugador al norte (orden por entidad)
 await ev(()=>{const m=placedMeteors[0];P.x=m.x;P.y=m.y-230;Z.length=0;spawnZAt(m.x-30,m.y+150,3);const z=Z[0];z.hp=99999;z.sp=0;window.__camLock=setInterval(()=>{camX=m.x-VW/2;camY=m.y-VH/2},16)});
 await sleep(500);await ev(()=>{const m=placedMeteors[0];camX=m.x-VW/2;camY=m.y-VH/2});await sleep(60);await shot(OUT_OTROS,'meteorito_zombi_sur_jugador_norte');
 await ev(()=>{clearInterval(window.__camLock);placedMeteors.length=0;Z.length=0});
 chk('cero errores',errs.length===0,errs.slice(0,5));
 console.log('RESULTADO',pass,'PASS',fail,'FAIL');
 await ctx.close();
})().catch(e=>{console.error('FALLO SCRIPT',e);process.exit(1)});
