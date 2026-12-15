// Barra rápida de 8 + E general enfrente/más cercano + ventana del
// horno cuadrada ajustada (2026-12-14).
// Escena forzada declarada: objetos colocados a mano en fila, jugador
// teletransportado frente a cada uno, menas a mano para la ventana.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/barra8_E_horno_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(n,ok,x)=>{results.push({n,ok});console.log(ok?'OK  ':'FAIL',n,x?JSON.stringify(x):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_barra8_'+Date.now(),{
  args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],
  viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof placedInteractTarget==='function',{timeout:60000});
 await page.waitForTimeout(1500);await page.keyboard.press('Enter');await page.waitForTimeout(500);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);
  newGame(20261214,'playa','supervivencia');godMode=true;gameMin=10*60;
  hotbar=Array(HB_N).fill(null);activeHand=0;sel=0;renderHotbar();});
 await page.waitForTimeout(700);

 // --- Barra de 8 vacía: ruedita 1->8 y 8->1 ---
 await page.mouse.move(640,300);
 const fwd=[await page.evaluate(()=>sel+1)];
 for(let i=0;i<8;i++){await page.mouse.wheel(0,120);await page.waitForTimeout(90);
  fwd.push(await page.evaluate(()=>sel+1));}
 check('ruedita en un sentido recorre 1→8 vacías y vuelve a 1',
  JSON.stringify(fwd)===JSON.stringify([1,2,3,4,5,6,7,8,1]),fwd);
 const back=[await page.evaluate(()=>sel+1)];
 for(let i=0;i<8;i++){await page.mouse.wheel(0,-120);await page.waitForTimeout(90);
  back.push(await page.evaluate(()=>sel+1));}
 check('ruedita al revés recorre 1→8→1 vacías',
  JSON.stringify(back)===JSON.stringify([1,8,7,6,5,4,3,2,1]),back);
 const dom=await page.evaluate(()=>[...document.querySelectorAll('#hotbar .slot')].map(s=>({
  num:s.querySelector('.slot-num').textContent,cls:s.className,
  shadow:getComputedStyle(s).boxShadow,
  arrow:getComputedStyle(s.querySelector('.sel-arrow')).display})));
 check('barra con 8 ranuras numeradas 1-8',
  dom.length===8&&dom.map(d=>d.num).join('')==='12345678',dom.map(d=>d.num));
 // Brillo solo en la elegida, también fuera de las manos (ranura 8)
 await page.keyboard.press('Digit8');await page.waitForTimeout(200);
 const dom8=await page.evaluate(()=>({sel,activeHand,
  slots:[...document.querySelectorAll('#hotbar .slot')].map(s=>({
   shadow:getComputedStyle(s).boxShadow,
   arrow:getComputedStyle(s.querySelector('.sel-arrow')).display}))}));
 check('tecla 8 elige la ranura 8 y solo ella brilla con flecha',
  dom8.sel===7&&dom8.slots[7].shadow!=='none'&&dom8.slots[7].arrow==='block'&&
  dom8.slots.slice(0,7).every(s=>s.shadow==='none'&&s.arrow==='none'),dom8);
 await page.screenshot({path:OUT+'/01_barra8_ranura8_brillante.png'});
 await page.keyboard.press('Digit7');await page.waitForTimeout(150);
 const sel7=await page.evaluate(()=>({sel,activeHand}));
 check('tecla 7 elige la ranura 7; la mano activa sigue siendo la última mano (1)',
  sel7.sel===6&&sel7.activeHand===0,sel7);
 await page.keyboard.press('Digit2');await page.waitForTimeout(150);
 const sel2=await page.evaluate(()=>({sel,activeHand}));
 check('al volver a la ranura 2, esa mano queda activa',
  sel2.sel===1&&sel2.activeHand===1,sel2);
 await page.screenshot({path:OUT+'/02_barra8_ranura2_mano.png'});

 // --- E general: horno + caja + cofre pegados, luego mesa + horno + caja ---
 const base=await page.evaluate(()=>{
  const bx=Math.floor(P.x/T),by=Math.floor(P.y/T)-3;
  placedFurnaces.length=0;placedStorage.length=0;placedWorkbenches.length=0;
  placedLavabos.length=0;placedBeds.length=0;placedFlags.length=0;placedCampfires.length=0;
  if(typeof dyns!=='undefined')dyns.length=0;logPiles.length=0;
  placedFurnaces.push({tx:bx,ty:by,input:null,output:null,prog:0,smelting:false});
  placedStorage.push(storageNew('caja',bx+2,by));
  placedStorage.push(storageNew('cofre',bx+3,by));
  placedWorkbenches.push({tx:bx,ty:by+4});
  placedFurnaces.push({tx:bx+2,ty:by+4,input:null,output:null,prog:0,smelting:false});
  placedStorage.push(storageNew('caja',bx+4,by+4));
  window.__bx=bx;window.__by=by;return{bx,by}});
 const put=async(tx,ty,dir)=>{await page.evaluate(([tx,ty,dir])=>{
   P.x=tx*T+16;P.y=ty*T+16;P.dir=dir;P.dir8=dir;camX=P.x-VW/2;camY=P.y-VH/2;
  },[tx,ty,dir]);await page.waitForTimeout(250);};
 const target=()=>page.evaluate(()=>{const t=placedInteractTarget();return t?t.kind:null});
 const {bx,by}=base;
 // Frente al horno (mitad derecha), caja pegada a la derecha: manda horno
 await put(bx+1,by+1,0);
 check('frente al horno con caja pegada: objetivo horno',await target()==='horno');
 await page.screenshot({path:OUT+'/03_frente_horno_caja_al_lado.png'});
 await page.keyboard.press('KeyE');await page.waitForTimeout(1000);
 let w=await page.evaluate(()=>({furnace:furnaceWinOpen&&!document.getElementById('furnaceWin').hidden,
  storage:storageWinOpen}));
 check('E frente al horno abre el horno, no la caja',w.furnace&&!w.storage,w);
 await page.evaluate(()=>closeFurnaceWin());await page.waitForTimeout(200);
 // Frente a la caja
 await put(bx+2,by+1,0);
 check('frente a la caja: objetivo caja',await target()==='caja');
 await page.keyboard.press('KeyE');await page.waitForTimeout(800);
 w=await page.evaluate(()=>({storage:storageWinOpen&&storageCur&&storageCur.kind,
  furnace:furnaceWinOpen}));
 check('E frente a la caja abre la caja',w.storage==='caja'&&!w.furnace,w);
 await page.evaluate(()=>closeStorageWin());await page.waitForTimeout(200);
 // Frente al cofre
 await put(bx+3,by+1,0);
 await page.keyboard.press('KeyE');await page.waitForTimeout(800);
 w=await page.evaluate(()=>({storage:storageWinOpen&&storageCur&&storageCur.kind}));
 check('E frente al cofre abre el cofre',w.storage==='cofre',w);
 await page.evaluate(()=>closeStorageWin());await page.waitForTimeout(200);
 // Mesa / horno / caja en fila
 await put(bx+1,by+5,0);
 check('frente a la mesa con horno al lado: objetivo mesa',await target()==='mesa');
 await page.keyboard.press('KeyE');await page.waitForTimeout(1000);
 w=await page.evaluate(()=>({mesa:workbenchWinOpen&&!document.getElementById('workbenchWin').hidden,
  furnace:furnaceWinOpen,storage:storageWinOpen}));
 check('E frente a la mesa abre la mesa',w.mesa&&!w.furnace&&!w.storage,w);
 await page.evaluate(()=>closeWorkbenchWin());await page.waitForTimeout(200);
 await put(bx+3,by+5,0);
 check('frente al segundo horno con caja pegada: objetivo horno',await target()==='horno');
 await put(bx+4,by+5,0);
 check('frente a la segunda caja: objetivo caja',await target()==='caja');
 // Desde la izquierda mirando al horno, y desde arriba mirando a la caja
 await put(bx-1,by,1);
 check('a la izquierda del horno mirándolo: objetivo horno',await target()==='horno');
 await put(bx+2,by-1,2);
 check('arriba de la caja mirándola: objetivo caja',await target()==='caja');
 await page.screenshot({path:OUT+'/04_mesa_horno_caja_pegados.png'});

 // --- Ventana del horno cuadrada ajustada, con las 7 menas ---
 await page.evaluate(()=>{for(const id of Object.keys(SMELT))invAdd(id,6);invAdd('carbon',9);
  openFurnaceWin(placedFurnaces[0]);});
 await page.waitForTimeout(1100);
 const fw=await page.evaluate(()=>{
  const panel=document.querySelector('.furnace-panel');
  const r=panel.getBoundingClientRect(),cs=getComputedStyle(panel);
  const kids=[...panel.querySelectorAll('.furnace-body,.furnace-left,.furnace-right,#furnaceOres,.furnace-slots,#furnaceBar,#furnaceInfo,#furnaceSmelt,#furnaceCancel,.furnace-hint')]
   .map(el=>{const k=el.getBoundingClientRect();
    return{cls:el.className||el.id,inside:k.left>=r.left-1&&k.right<=r.right+1&&k.top>=r.top-1&&k.bottom<=r.bottom+1}});
  return{w:r.width,h:r.height,ratio:r.width/r.height,bg:cs.backgroundImage,
   border:cs.borderTopWidth+' '+cs.borderTopStyle+' '+cs.borderTopColor,
   ores:document.querySelectorAll('#furnaceOres .furnace-slot').length,kids}});
 check('ventana horno cuadrada ajustada (ancho/alto entre 0,8 y 1,25)',
  fw.ratio>=0.8&&fw.ratio<=1.25,fw);
 check('ventana horno con fondo pergamino y borde, sin grandota ancha',
  /gradient/.test(fw.bg)&&parseFloat(fw.border)>=2&&fw.w<620,fw);
 check('todo el interior del horno queda dentro del panel, nada flotando',
  fw.kids.every(k=>k.inside)&&fw.ores===7,fw.kids);
 await page.screenshot({path:OUT+'/05_ventana_horno_cuadrada.png'});
 await page.evaluate(()=>closeFurnaceWin());

 // Partida vieja con barra de 6: carga a 8 sin perder selección
 const old=await page.evaluate(()=>{
  saveSurvSlot(0);
  const key=survSlotKey(gameMode,0),d=JSON.parse(storageGet(key));
  d.hotbar=d.hotbar.slice(0,6);d.sel=5;storageSet(key,JSON.stringify(d));
  const ok=loadSurvSlot(0,gameMode);
  return{ok,len:hotbar.length,sel,activeHand};});
 check('partida vieja de 6 ranuras carga con barra de 8 y selección conservada',
  old.ok&&old.len===8&&old.sel===5,old);

 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);
 console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
