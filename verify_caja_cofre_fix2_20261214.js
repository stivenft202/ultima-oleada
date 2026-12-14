const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/caja_cofre_correcciones2_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_cajafix2_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof INV_N!=='undefined'&&typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();newGame(12345,'playa','supervivencia')});
 await page.waitForTimeout(900);
 const R={};
 // Escena forzada declarada: caja y cofre pegados (vecinos verticales)
 await page.evaluate(()=>{
  invAdd('menaHierro',3);invAdd('piedra',7);syncInv();
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
  window.__tx=tx;window.__ty=ty;
  placedStorage.length=0;
  const caja=storageNew('caja',tx+1,ty);caja.items[0]={id:'menaHierro',n:3};caja.items[1]={id:'piedra',n:7};
  const cofre=storageNew('cofre',tx+1,ty-1);cofre.items[0]={id:'barraHierro',n:2};
  placedStorage.push(caja,cofre); // caja primero en la lista a proposito
 });
 await page.waitForTimeout(500);
 await page.screenshot({path:OUT+'/01_sprites_mas_pequenos.png'});
 // 5: E con vecinos en varias posiciones
 const pressE=async(px,py,mouseDy)=>{
  await page.evaluate(([px,py])=>{P.x=px;P.y=py},[px,py]);
  await page.mouse.move(640,360+mouseDy);await page.waitForTimeout(250);
  await page.keyboard.press('KeyE');await page.waitForTimeout(800);
  const kind=await page.evaluate(()=>storageCur?storageCur.kind:null);
  await page.keyboard.press('Escape');await page.waitForTimeout(300);
  return kind};
 const base=await page.evaluate(()=>({tx:window.__tx,ty:window.__ty,T}));
 const cx=base.tx*base.T+16, cy=base.ty*base.T+16;
 R.eCercaCaja=await pressE(cx,cy,120);            // junto a la caja
 R.eCercaCofre=await pressE(cx,cy-base.T,-120);  // junto al cofre
 R.eEmpateArriba=await pressE(cx,base.ty*base.T,-160); // empate, mirando arriba
 R.eEmpateAbajo=await pressE(cx,base.ty*base.T,160);   // empate, mirando abajo
 await page.evaluate(([x,y])=>{P.x=x;P.y=y},[cx,cy]);
 await page.mouse.move(760,480);await page.waitForTimeout(200);
 await page.keyboard.press('KeyE');await page.waitForTimeout(800);
 R.openKind=await page.evaluate(()=>storageCur&&storageCur.kind);
 // 1: tooltip caja (mena x3) fuentes
 const boxSlot=page.locator('#storageGrid .storage-slot').first();
 let bb=await boxSlot.boundingBox();
 await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(450);
 R.tipCaja=await page.evaluate(()=>{const t=document.querySelector('#storageTip');
  const ti=t.querySelector('.hb-tip-title'),de=t.querySelector('.hb-tip-desc');
  return{text:t.textContent.trim(),titleFont:getComputedStyle(ti).fontFamily,descFont:getComputedStyle(de).fontFamily}});
 await page.screenshot({path:OUT+'/02_tooltip_caja.png'});
 // 3: menu Descargar/Dividir en caja
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(400);
 R.menuCaja=await page.evaluate(()=>[...document.querySelectorAll('#splitMenu button')].map(b=>b.textContent));
 await page.screenshot({path:OUT+'/03_menu_descargar_dividir.png'});
 // Descargar mena x3 -> fusiona con la pila del inventario (3+3=6)
 await page.locator('#splitMenu button',{hasText:'Descargar'}).click();await page.waitForTimeout(400);
 R.trasDescargar=await page.evaluate(()=>({menaInv:invCount('menaHierro'),caja0:storageCur.items[0]}));
 // Dividir piedra x7 en caja
 const piedraSlot=page.locator('#storageGrid .storage-slot').filter({has:page.locator('canvas')}).first();
 bb=await piedraSlot.boundingBox();
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(300);
 await page.locator('#splitMenu button',{hasText:'Dividir'}).click();await page.waitForTimeout(300);
 await page.locator('#splitOk').click();await page.waitForTimeout(400);
 R.trasDividir=await page.evaluate(()=>storageCur.items.filter(Boolean));
 await page.keyboard.press('Escape');await page.waitForTimeout(300);
 // 1+2: inventario tooltip + texto Dividir
 await page.evaluate(()=>{openInventory();renderInventory()});
 await page.waitForTimeout(500);
 const invSlot=page.locator('#invGrid .inv-slot').filter({has:page.locator('canvas')}).first();
 bb=await invSlot.boundingBox();
 await page.mouse.move(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(450);
 R.tipInv=await page.evaluate(()=>{const t=document.querySelector('#invTip');
  const ti=t.querySelector('.hb-tip-title'),de=t.querySelector('.hb-tip-desc');
  return{text:t.textContent.trim(),titleFont:getComputedStyle(ti).fontFamily,descFont:getComputedStyle(de).fontFamily}});
 await page.screenshot({path:OUT+'/04_tooltip_inventario.png'});
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(400);
 R.menuInv=await page.evaluate(()=>[...document.querySelectorAll('#invCtx button')].filter(b=>b.style.display!=='none').map(b=>b.textContent));
 await page.screenshot({path:OUT+'/05_menu_inventario_dividir.png'});
 // comparativa tooltip: recortes lado a lado via canvas en pagina nueva no; se entregan 02 y 04
 R.errs=errs;
 console.log(JSON.stringify(R,null,1));
 const ok=R.eCercaCaja==='caja'&&R.eCercaCofre==='cofre'&&R.eEmpateArriba==='cofre'&&R.eEmpateAbajo==='caja'
  &&R.tipCaja.titleFont===R.tipInv.titleFont&&R.tipCaja.descFont===R.tipInv.descFont
  &&R.tipCaja.titleFont!==R.tipCaja.descFont
  &&JSON.stringify(R.menuCaja)===JSON.stringify(['Descargar','Dividir'])
  &&R.trasDescargar.menaInv===6&&R.trasDescargar.caja0===null
  &&R.menuInv.includes('Dividir')&&!R.menuInv.includes('DIVIDIR')
  &&errs.length===0;
 console.log(ok?'PASS':'FAIL');
 await ctx.close();process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(2)});
