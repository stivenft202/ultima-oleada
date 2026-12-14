const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/caja_cofre_correcciones_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_cajafix_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/pw_cajafix_video',size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof INV_N!=='undefined'&&typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();newGame(12345,'playa','supervivencia')});
 await page.waitForTimeout(900);
 const R={};
 await page.evaluate(()=>{invAdd('caja',1);invAdd('cofre',1);invAdd('piedra',7);invAdd('manzana',3);invAdd('barraHierro',2);invAdd('pistol',1);invAdd('martillo',1);
  hotbar[2]={id:'caja',n:1};hotbar[3]={id:'cofre',n:1};syncInv()});
 const tilePt=async(dx,dy)=>page.evaluate(([dx,dy])=>{
  const r=document.querySelector('#c').getBoundingClientRect();
  const tx=Math.floor(P.x/T)+dx,ty=Math.floor(P.y/T)+dy;
  return{x:r.left+(tx*T+16-camX)/VW*r.width,y:r.top+(ty*T+16-camY)/VH*r.height}},[dx,dy]);
 await page.evaluate(()=>hbSelect(2,true));
 let pt=await tilePt(1,0);await page.mouse.move(pt.x,pt.y);await page.waitForTimeout(300);
 await page.mouse.down();await page.waitForTimeout(150);await page.mouse.up();await page.waitForTimeout(400);
 await page.evaluate(()=>hbSelect(3,true));
 pt=await tilePt(1,-1);await page.mouse.move(pt.x,pt.y);await page.waitForTimeout(300);
 await page.mouse.down();await page.waitForTimeout(150);await page.mouse.up();await page.waitForTimeout(500);
 R.placed=await page.evaluate(()=>placedStorage.map(s=>s.kind));
 // 4: E abre: primero animación, ventana después
 await page.keyboard.press('KeyE');await page.waitForTimeout(180);
 R.winDuringAnim=await page.evaluate(()=>document.querySelector('#storageWin').hidden);
 await page.screenshot({path:OUT+'/01_apertura_animacion_antes_ventana.png'});
 await page.waitForTimeout(700);
 R.winAfterAnim=await page.evaluate(()=>!document.querySelector('#storageWin').hidden);
 // 1: tooltip junto al ítem dentro del panel
 const piedra=page.locator('#storageInvGrid .storage-slot').filter({has:page.locator('canvas')}).first();
 let bb=await piedra.boundingBox();
 await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(400);
 R.tip=await page.evaluate(()=>{const t=document.querySelector('#storageTip');const p=document.querySelector('.storage-panel').getBoundingClientRect();const r=t.getBoundingClientRect();
  return{hidden:t.hidden,inside:r.left>=p.left-1&&r.right<=p.right+1,w:r.width,text:t.textContent.slice(0,60)}});
 await page.screenshot({path:OUT+'/02_tooltip_junto_item.png'});
 // 2: arrastrar con fantasma visible sobre la ventana
 const target=await page.locator('#storageGrid .storage-slot').first().boundingBox();
 await page.mouse.down();await page.waitForTimeout(200);
 await page.mouse.move((bb.x+target.x)/2,(bb.y+target.y)/2,{steps:14});await page.waitForTimeout(300);
 R.ghost=await page.evaluate(()=>{const g=document.querySelector('#hbGhost');return{hidden:g.hidden,z:getComputedStyle(g).zIndex}});
 await page.screenshot({path:OUT+'/03_arrastrando_pegado_cursor.png'});
 await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:10});await page.waitForTimeout(300);
 await page.mouse.up();await page.waitForTimeout(500);
 R.afterDrag=await page.evaluate(()=>storageCur.items[0]);
 // 3: filtro comida: solo comida visible, sin cremita
 await page.locator('#storageTabs .storage-tab[data-cat="comida"]').click();await page.waitForTimeout(400);
 R.filter=await page.evaluate(()=>{const vis=[...document.querySelectorAll('#storageInvGrid .storage-slot')].filter(el=>el.querySelector('canvas'));
  const dim=document.querySelectorAll('#storageInvGrid .storage-slot.dim').length;
  return{visibleItems:vis.length,dim}});
 await page.screenshot({path:OUT+'/04_filtro_solo_comida.png'});
 await page.locator('#storageTabs .storage-tab[data-cat="all"]').click();await page.waitForTimeout(300);
 // 6: DIVIDIR en caja (piedra x7 -> 3 + 4)
 const boxSlot=page.locator('#storageGrid .storage-slot').first();
 bb=await boxSlot.boundingBox();
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(400);
 R.splitMenu=await page.evaluate(()=>!document.querySelector('#splitMenu').hidden);
 await page.screenshot({path:OUT+'/05_dividir_menu_caja.png'});
 await page.locator('#splitBtn').click();await page.waitForTimeout(300);
 await page.screenshot({path:OUT+'/06_dividir_selector.png'});
 await page.locator('#splitOk').click();await page.waitForTimeout(400);
 R.afterSplit=await page.evaluate(()=>storageCur.items.filter(Boolean).map(i=>i.id+'x'+i.n));
 // 5: arrastrar ventana por label, marco construcción no se mueve
 await page.evaluate(()=>{enterConstructMode()});
 await page.waitForTimeout(300);
 const frameBefore=await page.evaluate(()=>{const f=document.querySelector('#constructFrame');const r=f.getBoundingClientRect();return{x:r.x,y:r.y,display:f.style.display}});
 const title=await page.locator('#storageTitle').boundingBox();
 await page.mouse.move(title.x+title.width/2,title.y+title.height/2);
 await page.mouse.down();await page.mouse.move(title.x+title.width/2-120,title.y+title.height/2+40,{steps:12});
 await page.waitForTimeout(300);
 const frameDuring=await page.evaluate(()=>{const f=document.querySelector('#constructFrame');const r=f.getBoundingClientRect();return{x:r.x,y:r.y}});
 R.frameMoved=frameBefore.x!==frameDuring.x||frameBefore.y!==frameDuring.y;
 await page.screenshot({path:OUT+'/07_ventana_arrastrada_sin_marco.png'});
 await page.mouse.up();await page.waitForTimeout(300);
 await page.keyboard.press('Escape');await page.waitForTimeout(600);
 // cofre: apertura animada + dividir en inventario normal
 await page.evaluate(()=>{const s=placedStorage.find(x=>x.kind==='cofre');P.x=s.tx*T+16;P.y=(s.ty+1)*T+16});
 await page.keyboard.press('KeyE');await page.waitForTimeout(180);
 R.chestWinDuringAnim=await page.evaluate(()=>document.querySelector('#storageWin').hidden);
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/08_cofre_ventana.png'});
 await page.keyboard.press('Escape');await page.waitForTimeout(600);
 await page.evaluate(()=>openInventory());await page.waitForTimeout(600);
 const manzanaIdx=await page.evaluate(()=>inv.findIndex(i=>i&&i.id==='manzana'));
 const slot=page.locator('.inv-slot[data-inv="'+manzanaIdx+'"]');
 bb=await slot.boundingBox();
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(400);
 R.invSplitVisible=await page.evaluate(()=>document.querySelector('#invCtxSplit').style.display!=='none');
 await page.screenshot({path:OUT+'/09_dividir_inventario.png'});
 await page.locator('#invCtxSplit').click();await page.waitForTimeout(300);
 await page.locator('#splitOk').click();await page.waitForTimeout(400);
 R.invAfterSplit=await page.evaluate(()=>inv.filter(i=>i&&i.id==='manzana').map(i=>i.n));
 R.errs=errs;
 console.log(JSON.stringify(R,null,1));
 const vid=page.video();
 await ctx.close();
 if(vid){const vp=await vid.path();fs.copyFileSync(vp,OUT+'/video_arrastrar_apertura.webm');console.log('video',OUT+'/video_arrastrar_apertura.webm')}
})().catch(e=>{console.error(e);process.exit(1)});
