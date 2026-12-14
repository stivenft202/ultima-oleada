const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/caja_cofre_dividir_dobleclic_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_dividir_dobleclic_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof INV_N!=='undefined'&&typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();newGame(12345,'playa','supervivencia')});
 await page.waitForTimeout(900);
 const R={};
 await page.evaluate(()=>{
  inv.fill(null);inv[0]={id:'piedra',n:7};inv[1]={id:'menaHierro',n:3};inv[2]={id:'carbon',n:5};syncInv();
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);window.__tx=tx;window.__ty=ty;
  placedStorage.length=0;
  const caja=storageNew('caja',tx+1,ty);caja.items[0]={id:'piedra',n:2};caja.items[1]={id:'menaHierro',n:3};
  const cofre=storageNew('cofre',tx+1,ty-1);cofre.items[0]={id:'barraHierro',n:2};
  placedStorage.push(caja,cofre);
 });
 await page.waitForTimeout(400);
 await page.mouse.move(760,480);await page.keyboard.press('KeyE');await page.waitForTimeout(850);
 R.openKind=await page.evaluate(()=>storageCur&&storageCur.kind);
 // Cartel Dividir mas pequeno en caja
 let slot=page.locator('#storageGrid .storage-slot').filter({has:page.locator('canvas')}).first();
 let bb=await slot.boundingBox();
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(250);
 await page.locator('#splitMenu button',{hasText:'Dividir'}).click();await page.waitForTimeout(350);
 R.splitBox=await page.evaluate(()=>{const p=document.querySelector('#splitPop'),r=p.getBoundingClientRect();return{hidden:p.hidden,w:Math.round(r.width),h:Math.round(r.height),text:p.textContent.trim()}});
 await page.screenshot({path:OUT+'/01_cartel_dividir_pequeno_caja.png'});
 // Cerrar ventana sin tocar botones: cartel desaparece
 await page.keyboard.press('Escape');await page.waitForTimeout(350);
 R.splitTrasCerrarCaja=await page.evaluate(()=>({pop:document.querySelector('#splitPop').hidden,menu:document.querySelector('#splitMenu').hidden,win:document.querySelector('#storageWin').hidden}));
 // Doble clic inventario -> caja (fusiona piedra 7+2=9)
 await page.keyboard.press('KeyE');await page.waitForTimeout(850);
 slot=page.locator('#storageInvGrid .storage-slot').filter({has:page.locator('canvas')}).first();
 bb=await slot.boundingBox();
 await page.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(500);
 R.invACaja=await page.evaluate(()=>({invPiedra:invCount('piedra'),cajaPiedra:storageCur.items.filter(x=>x&&x.id==='piedra').reduce((a,x)=>a+x.n,0)}));
 await page.screenshot({path:OUT+'/02_dobleclic_inventario_a_caja.png'});
 // Doble clic caja -> inventario (mena 3 fusiona con 3 = 6)
 slot=page.locator('#storageGrid .storage-slot').filter({has:page.locator('canvas')}).nth(1);
 bb=await slot.boundingBox();
 await page.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(500);
 R.cajaAInv=await page.evaluate(()=>({invMena:invCount('menaHierro'),cajaMena:storageCur.items.filter(x=>x&&x.id==='menaHierro').length}));
 await page.screenshot({path:OUT+'/03_dobleclic_caja_a_inventario.png'});
 // Sin espacio: caja llena de piedra, carbon no cabe ni fusiona
 await page.evaluate(()=>{storageCur.items=storageCur.items.map(()=>({id:'piedra',n:1}));renderStorage()});
 await page.waitForTimeout(300);
 slot=page.locator('#storageInvGrid .storage-slot').filter({has:page.locator('canvas')}).nth(1); // carbon (mena queda primera visible tras piedra salir)
 bb=await slot.boundingBox();
 await page.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(500);
 R.sinEspacio=await page.evaluate(()=>({carbon:invCount('carbon'),toast:document.querySelector('#toast')?document.querySelector('#toast').textContent:''}));
 await page.screenshot({path:OUT+'/04_dobleclic_sin_espacio.png'});
 await page.keyboard.press('Escape');await page.waitForTimeout(300);
 // Cofre: doble clic cofre -> inventario y de vuelta
 await page.evaluate(()=>{const tx=window.__tx,ty=window.__ty;P.x=tx*T+16;P.y=(ty-1)*T+16;inv[3]={id:'barraCobre',n:4};syncInv()});
 await page.mouse.move(760,240);await page.waitForTimeout(200);
 await page.keyboard.press('KeyE');await page.waitForTimeout(850);
 R.openCofre=await page.evaluate(()=>storageCur&&storageCur.kind);
 slot=page.locator('#storageGrid .storage-slot').filter({has:page.locator('canvas')}).first();
 bb=await slot.boundingBox();
 await page.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(500);
 R.cofreAInv=await page.evaluate(()=>({invBarra:invCount('barraHierro'),cofreBarra:storageCur.items.filter(x=>x&&x.id==='barraHierro').length}));
 slot=page.locator('#storageInvGrid .storage-slot').filter({has:page.locator('canvas')}).filter({hasText:'4'}).first();
 bb=await slot.boundingBox();
 await page.mouse.dblclick(bb.x+bb.width/2,bb.y+bb.height/2);await page.waitForTimeout(500);
 R.invACofre=await page.evaluate(()=>({invCobre:invCount('barraCobre'),cofreCobre:storageCur.items.filter(x=>x&&x.id==='barraCobre').reduce((a,x)=>a+x.n,0)}));
 await page.screenshot({path:OUT+'/05_dobleclic_cofre_ambos_sentidos.png'});
 await page.keyboard.press('Escape');await page.waitForTimeout(300);
 // Inventario: cartel pequeno y desaparece al cerrar sin botones
 await page.evaluate(()=>{openInventory();renderInventory()});await page.waitForTimeout(500);
 slot=page.locator('#invGrid .inv-slot').filter({has:page.locator('canvas')}).first();
 bb=await slot.boundingBox();
 await page.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2,{button:'right'});await page.waitForTimeout(300);
 await page.locator('#invCtxSplit').click();await page.waitForTimeout(350);
 R.splitInv=await page.evaluate(()=>{const p=document.querySelector('#splitPop'),r=p.getBoundingClientRect();return{hidden:p.hidden,w:Math.round(r.width),h:Math.round(r.height)}});
 await page.screenshot({path:OUT+'/06_cartel_dividir_pequeno_inventario.png'});
 await page.keyboard.press('Escape');await page.waitForTimeout(350);
 R.splitTrasCerrarInv=await page.evaluate(()=>({pop:document.querySelector('#splitPop').hidden,menu:document.querySelector('#splitMenu').hidden,inv:document.querySelector('#inventory').hidden}));
 R.errs=errs;
 console.log(JSON.stringify(R,null,1));
 const ok=R.openKind==='caja'&&R.splitBox.w<=280&&R.splitBox.h<=140&&!R.splitBox.hidden
  &&R.splitTrasCerrarCaja.pop&&R.splitTrasCerrarCaja.menu&&R.splitTrasCerrarCaja.win
  &&R.invACaja.invPiedra===0&&R.invACaja.cajaPiedra===9
  &&R.cajaAInv.invMena===6&&R.cajaAInv.cajaMena===0
  &&R.sinEspacio.carbon===5
  &&R.openCofre==='cofre'&&R.cofreAInv.invBarra===2&&R.cofreAInv.cofreBarra===0
  &&R.invACofre.invCobre===0&&R.invACofre.cofreCobre===4
  &&R.splitInv.w<=280&&R.splitInv.h<=140&&R.splitTrasCerrarInv.pop&&R.splitTrasCerrarInv.inv
  &&errs.length===0;
 console.log(ok?'PASS':'FAIL');
 await page.waitForTimeout(400);
 const video=page.video();
 await ctx.close();
 if(video){const vp=await video.path();fs.renameSync(vp,OUT+'/video_dobleclic_ambos_sentidos.webm');console.log('VIDEO '+OUT+'/video_dobleclic_ambos_sentidos.webm')}
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(2)});
