const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/cajas_cofres_pestanas_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_pestanas_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:'/tmp/pw_pestanas_video',size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof INV_N!=='undefined'&&typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();newGame(12345,'playa','supervivencia')});
 await page.waitForTimeout(900);
 const R={};
 await page.evaluate(()=>{invAdd('caja',1);invAdd('cofre',1);invAdd('piedra',7);invAdd('manzana',3);invAdd('barraHierro',2);invAdd('pistol',1);
  hotbar[2]={id:'caja',n:1};hotbar[3]={id:'cofre',n:1};syncInv()});
 // captura inventario (pestañas) para comparativa
 await page.evaluate(()=>openInventory());await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/inv_full.png'});
 R.invTabs=await page.evaluate(()=>{const b=document.querySelector('#invCats .inv-cat');const cs=getComputedStyle(b);const cv=b.querySelector('canvas');const r=b.getBoundingClientRect();
  return{w:r.width,h:r.height,radius:cs.borderRadius,bg:cs.backgroundImage,border:cs.borderTopWidth+' '+cs.borderTopColor,cw:cv.getBoundingClientRect().width}});
 await page.evaluate(()=>closeInventory());await page.waitForTimeout(400);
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
 const drag=async(fromSel,toSel)=>{
  const a=await page.locator(fromSel).first().boundingBox();
  const b=await page.locator(toSel).first().boundingBox();
  await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.waitForTimeout(350);
  await page.mouse.down();await page.waitForTimeout(250);
  await page.mouse.move((a.x+b.x)/2,(a.y+b.y)/2,{steps:14});await page.waitForTimeout(250);
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:14});await page.waitForTimeout(400);
  await page.mouse.up();await page.waitForTimeout(600)};
 // CAJA: abrir, transferir piedra inventario->caja y de vuelta
 await page.evaluate(()=>{P.dir=1});
 await page.keyboard.press('KeyE');await page.waitForTimeout(900);
 R.cajaKind=await page.evaluate(()=>storageCur&&storageCur.kind);
 R.storageTabs=await page.evaluate(()=>{const b=document.querySelector('#storageTabs .storage-tab');const cs=getComputedStyle(b);const cv=b.querySelector('canvas');const r=b.getBoundingClientRect();
  return{w:r.width,h:r.height,radius:cs.borderRadius,bg:cs.backgroundImage,border:cs.borderTopWidth+' '+cs.borderTopColor,cw:cv.getBoundingClientRect().width}});
 await page.screenshot({path:OUT+'/caja_full.png'});
 const piedraIdx=await page.evaluate(()=>inv.findIndex(s=>s&&s.id==='piedra'));
 await drag(`#storageInvGrid .storage-slot[data-idx="${piedraIdx}"]`,'#storageGrid .storage-slot[data-idx="0"]');
 R.cajaTrasIda=await page.evaluate(()=>({box:storageCur.items[0],invPiedra:invCount('piedra')}));
 await page.screenshot({path:OUT+'/caja_con_piedra.png'});
 const emptyIdx=await page.evaluate(()=>inv.findIndex(s=>!s));
 await drag('#storageGrid .storage-slot[data-idx="0"]',`#storageInvGrid .storage-slot[data-idx="${emptyIdx}"]`);
 R.cajaTrasVuelta=await page.evaluate(()=>({box:storageCur.items[0],invPiedra:invCount('piedra')}));
 await page.keyboard.press('Escape');await page.waitForTimeout(700);
 // COFRE: junto a él (teletransporte declarado), abrir, barra inventario->cofre y de vuelta
 await page.evaluate(()=>{const s=placedStorage.find(s=>s.kind==='cofre');
  P.x=s.tx*T+16;P.y=(s.ty-1)*T+16;camX=P.x-VW/2;camY=P.y-VH/2});
 await page.waitForTimeout(400);
 await page.keyboard.press('KeyE');await page.waitForTimeout(900);
 R.cofreKind=await page.evaluate(()=>storageCur&&storageCur.kind);
 await page.screenshot({path:OUT+'/cofre_full.png'});
 const barraIdx=await page.evaluate(()=>inv.findIndex(s=>s&&s.id==='barraHierro'));
 await drag(`#storageInvGrid .storage-slot[data-idx="${barraIdx}"]`,'#storageGrid .storage-slot[data-idx="5"]');
 R.cofreTrasIda=await page.evaluate(()=>({box:storageCur.items[5],invBarra:invCount('barraHierro')}));
 await page.screenshot({path:OUT+'/cofre_con_barras.png'});
 const empty2=await page.evaluate(()=>inv.findIndex(s=>!s));
 await drag('#storageGrid .storage-slot[data-idx="5"]',`#storageInvGrid .storage-slot[data-idx="${empty2}"]`);
 R.cofreTrasVuelta=await page.evaluate(()=>({box:storageCur.items[5],invBarra:invCount('barraHierro')}));
 await page.keyboard.press('Escape');await page.waitForTimeout(600);
 R.errs=errs;
 console.log(JSON.stringify(R,null,1));
 const ok=R.cajaKind==='caja'&&R.cofreKind==='cofre'
  &&R.cajaTrasIda.box&&R.cajaTrasIda.box.id==='piedra'&&R.cajaTrasIda.invPiedra===0
  &&!R.cajaTrasVuelta.box&&R.cajaTrasVuelta.invPiedra===7
  &&R.cofreTrasIda.box&&R.cofreTrasIda.box.id==='barraHierro'&&R.cofreTrasIda.invBarra===0
  &&!R.cofreTrasVuelta.box&&R.cofreTrasVuelta.invBarra===2
  &&Math.abs(R.invTabs.w-R.storageTabs.w)<0.6&&Math.abs(R.invTabs.h-R.storageTabs.h)<0.6
  &&R.storageTabs.radius===R.invTabs.radius&&errs.length===0;
 console.log(ok?'PASS':'FAIL');
 await ctx.close();
 const vids=fs.readdirSync('/tmp/pw_pestanas_video').filter(f=>f.endsWith('.webm'));
 if(vids.length){const src='/tmp/pw_pestanas_video/'+vids.sort().pop();
  fs.copyFileSync(src,OUT+'/transferencia_caja_cofre.webm');console.log('video',src)}
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(2)});
