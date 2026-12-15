// Ventana horno: mini inventario derecha, requisito pequeño, botón Fundir.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/horno_mini_derecha_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(n,ok,x)=>{results.push({n,ok});console.log(ok?'OK  ':'FAIL',n,x?JSON.stringify(x):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_horno_mini_'+Date.now(),{
  args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();const errs=[];
 page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof openFurnaceWin==='function',{timeout:60000});
 await page.waitForTimeout(1200);await page.keyboard.press('Enter');await page.waitForTimeout(400);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);
  newGame(20261214,'playa','supervivencia');godMode=true;gameMin=10*60;
  const bx=Math.floor(P.x/T),by=Math.floor(P.y/T)-3;
  placedFurnaces.length=0;placedFurnaces.push({tx:bx,ty:by,input:null,output:null,prog:0,smelting:false});
  invAdd('menaCobre',6);invAdd('menaHierro',3);invAdd('carbon',2);
  openFurnaceWin(placedFurnaces[0]);});
 await page.waitForTimeout(1100);
 let s=await page.evaluate(()=>{
  const panel=document.querySelector('.furnace-panel').getBoundingClientRect();
  const main=document.querySelector('.furnace-main').getBoundingClientRect();
  const mini=document.querySelector('.furnace-mini').getBoundingClientRect();
  const slots=document.querySelector('.furnace-slots').getBoundingClientRect();
  return{panel:{w:panel.width,h:panel.height},miniRight:mini.left>=main.right-1,miniTop:Math.abs(mini.top-main.top),
   oresAbove:mini.bottom<=slots.top,items:[...document.querySelectorAll('#furnaceOres .furnace-slot[data-item]')].map(e=>e.dataset.item),
   reqHidden:document.getElementById('furnaceReq').hidden,
   infoHidden:document.getElementById('furnaceInfo').hidden,
   long:document.querySelector('.furnace-panel').textContent.includes('Pasa una mena'),
   btn:document.getElementById('furnaceSmelt').textContent,
   btnDisabled:document.getElementById('furnaceSmelt').disabled};});
 check('mini inventario pegado a la derecha, no arriba',s.miniRight&&!s.oresAbove,s);
 check('mini inventario trae minerales y carbón',JSON.stringify(s.items)===JSON.stringify(['menaCobre','menaHierro','carbon']),s.items);
 check('sin mena puesta: sin texto largo ni requisito',!s.long&&s.reqHidden&&s.infoHidden,s);
 check('botón Fundir desactivado sin mena',s.btn==='Fundir'&&s.btnDisabled,s);
 await page.screenshot({path:OUT+'/01_horno_mini_derecha_sin_mena.png'});
 // Clic real en cobre del mini inventario: pasa, requisito pequeño, falta carbón (2 de 4)
 await page.click('#furnaceOres .furnace-slot[data-item="menaCobre"]');await page.waitForTimeout(300);
 s=await page.evaluate(()=>{
  const req=document.getElementById('furnaceReq'),slots=document.querySelector('.furnace-slots').getBoundingClientRect();
  const r=req.getBoundingClientRect();
  return{input:placedFurnaces[0].input,reqHidden:req.hidden,reqText:req.textContent.trim(),
   reqBelow:r.top>=slots.bottom-1,reqFont:parseFloat(getComputedStyle(req).fontSize),
   coalIcon:!!req.querySelector('canvas'),btnDisabled:document.getElementById('furnaceSmelt').disabled,
   carbon:invCount('carbon')};});
 check('requisito solo al poner mena, debajo y letra pequeña con icono carbón',
  !s.reqHidden&&s.reqBelow&&s.coalIcon&&s.reqFont<=13,s);
 check('requisito dice carbón x4, tienes 2, faltan 2',/Carbón x4/.test(s.reqText)&&/tienes 2/.test(s.reqText)&&/faltan 2/.test(s.reqText),s.reqText);
 check('Fundir sigue desactivado sin carbón suficiente',s.btnDisabled,s);
 await page.screenshot({path:OUT+'/02_horno_requisito_falta_carbon.png'});
 // Dar carbón: botón se activa; pulsar funde de verdad
 await page.evaluate(()=>{invAdd('carbon',2);renderFurnace()});await page.waitForTimeout(200);
 s=await page.evaluate(()=>({btnDisabled:document.getElementById('furnaceSmelt').disabled,
  reqText:document.getElementById('furnaceReq').textContent.trim(),
  items:[...document.querySelectorAll('#furnaceOres .furnace-slot[data-item]')].map(e=>e.dataset.item+':'+e.textContent.trim())}));
 check('con todo requerido Fundir se activa',!s.btnDisabled&&!/faltan/.test(s.reqText),s);
 await page.screenshot({path:OUT+'/03_horno_listo_para_fundir.png'});
 await page.click('#furnaceSmelt');await page.waitForTimeout(600);
 s=await page.evaluate(()=>({smelting:placedFurnaces[0].smelting,prog:placedFurnaces[0].prog,
  btn:document.getElementById('furnaceSmelt').textContent,
  info:document.getElementById('furnaceInfo').textContent}));
 check('pulsar Fundir empieza a fundir',s.smelting&&s.prog>0&&/Fundiendo/.test(s.btn),s);
 await page.screenshot({path:OUT+'/04_horno_fundiendo.png'});
 // Cancelar devuelve la mena puesta
 await page.click('#furnaceCancel');await page.waitForTimeout(200);
 s=await page.evaluate(()=>({input:placedFurnaces[0].input,cobre:invCount('menaCobre'),
  reqHidden:document.getElementById('furnaceReq').hidden}));
 check('cancelar devuelve la mena y oculta el requisito',!s.input&&s.cobre===6&&s.reqHidden,s);
 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
