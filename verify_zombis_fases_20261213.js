// Tira controlada de caminata: 7 tipos en fila, fases opuestas de e.ph.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_tanques_meteorito_20261213');
const SRC=path.join(PILOT,'src');
const CSS_ORDER=['fonts.css','tokens.css','layout.css','hud.css','inventory.css','components.css','menus.css','shop.css','design-system.css'];
const JS_ORDER=['core.js','platform.js','sprites_pilot.js','world.js','audio.js','data.js','sfx.js','save.js','game.js','random_events.js','gore.js','entities.js','input.js','characters.js','clock.js','ui/item-art.js','ui/ui-components.js','ui/shop-ui.js','ui/inventory-ui.js','ui/menu-ui.js','combat.js','update.js','renderer.js','design-system.js','main.js'];
const manifest=JSON.parse(fs.readFileSync(path.join(SRC,'assets','manifest.json'),'utf8'));
const embed=t=>t.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g,(m,p)=>{const e=manifest[p];return 'data:'+e.mime+';base64,'+fs.readFileSync(path.join(SRC,'assets',p)).toString('base64')});
const css=embed(CSS_ORDER.map(n=>fs.readFileSync(path.join(SRC,'css',n),'utf8')).join('\n'));
const js=embed(JS_ORDER.map(n=>fs.readFileSync(path.join(SRC,'js',n),'utf8')).join('\n;\n'));
const html=fs.readFileSync(path.join(SRC,'index.html'),'utf8').replace('/*__CSS__*/',()=>css).replace('/*__JS__*/',()=>js);
fs.writeFileSync('/tmp/uo_verify/juego_verify.html',html);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_3puntos',{args:['--no-sandbox'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 await page.goto('file:///tmp/uo_verify/juego_verify.html',{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await sleep(300);
 await page.evaluate(()=>{
  newGame(20261213,'playa','supervivencia');godMode=true;calmMode=true;syncGodBadge();weather='sunny';gameMin=13*60;
  // fila sobre la arena del sur, lejos de árboles; jugador al norte de cámara
  const a=Math.PI/2,rB=islandR(a)-sandW(a)+55;
  const cx=islandCX+Math.cos(a)*rB,cy=islandCY+Math.sin(a)*rB;
  window.__fila={cx,cy};
  P.x=cx;P.y=cy-40;P.hp=P.maxhp;
  Z.length=0;
  for(let t=0;t<7;t++){spawnZAt(cx+(t-3)*92,cy,t);const z=Z[Z.length-1];z.hp=99999;
   z.x=cx+(t-3)*92;z.y=cy;z.sp=0;z.dir=2;z.faceA=Math.PI/2;z.atkAnim=0;z.f=0;}
 });
 await sleep(900);
 console.log('Z tras spawn',await page.evaluate(()=>({n:Z.length,fila:window.__fila,P:[P.x,P.y],zs:Z.map(z=>[z.t,Math.round(z.x),Math.round(z.y),z.sp])})));
 for(const [name,ph] of [['faseA',0.9],['faseB',0.9+Math.PI],['faseC',0.9+Math.PI/2]]){
  await page.evaluate((ph)=>{for(const z of Z){z.ph=ph;z.x=z.x;z.atkAnim=0}
   P.x=window.__fila.cx;P.y=window.__fila.cy-40;camX=P.x-VW/2;camY=P.y-VH/2;},ph);
  await sleep(120);
  await page.screenshot({path:path.join(OUT,'fix_zombis_'+name+'.png')});
  console.log('shot',name);
 }
 // caminando de verdad hacia el este, dos instantes
 await page.evaluate(()=>{for(const z of Z){z.sp=ZT[z.t].sp[0];z.dir=1;z.faceA=0}
  P.x=window.__fila.cx+1500;P.y=window.__fila.cy;});
 await sleep(500);
 await page.evaluate(()=>{P.x=window.__fila.cx;P.y=window.__fila.cy-40;camX=P.x-VW/2;camY=P.y-VH/2;});
 await page.screenshot({path:path.join(OUT,'fix_zombis_este_0.png')});
 await sleep(420);
 await page.screenshot({path:path.join(OUT,'fix_zombis_este_1.png')});
 console.log('errores',JSON.stringify(errs));
 await ctx.close();
})();
