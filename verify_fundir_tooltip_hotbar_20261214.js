// Botón Fundir mineral + tooltip sin tapar + contraste hotbar (2026-12-14).
// Escena forzada declarada: objetos colocados a mano, materiales a mano,
// teletransporte junto a cada ventana.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/fundir_tooltip_hotbar_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(n,ok,x)=>{results.push({n,ok});console.log(ok?'OK  ':'FAIL',n,x?JSON.stringify(x):'')};
const overlap=(a,b)=>a&&b&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_fundir_'+Date.now(),{
  args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],
  viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function'&&typeof furnaceSmeltStart==='function',{timeout:60000});
 await page.waitForTimeout(1500);await page.keyboard.press('Enter');await page.waitForTimeout(500);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();setDiff('NORMAL',true);
  newGame(20261214,'playa','supervivencia');godMode=true;
  const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);
  placedFurnaces.length=0;placedFurnaces.push({tx:tx+2,ty:ty-2,input:null,output:null,prog:0,smelting:false});
  placedStorage.length=0;const c=storageNew('cofre',tx+4,ty-2);c.items[0]={id:'menaHierro',n:3};placedStorage.push(c);
  window.__c=c;
  invAdd('menaCobre',6);invAdd('carbon',3);invAdd('hachaPiedra',1);invAdd('pistol',1);invAdd('tablon',5);
  hotbar[0]={id:'hachaPiedra',n:1};hotbar[1]={id:'pistol',n:1};hotbar[2]={id:'tablon',n:5};
  activeHand=1;sel=1;renderHotbar();gameMin=10*60;});
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/01_hotbar_dia.png'});

 // Hotbar contraste medido
 const hb=await page.evaluate(()=>[...document.querySelectorAll('#hotbar .slot')].map(s=>{
  const cs=getComputedStyle(s);return{cls:s.className,bg:cs.backgroundColor,border:cs.borderTopWidth+' '+cs.borderTopColor,shadow:cs.boxShadow,opacity:cs.opacity}}));
 const alpha=s=>{const m=s.match(/rgba\([^)]*,\s*([\d.]+)\)/);return m?parseFloat(m[1]):1};
 check('hotbar: fondo oscuro 70-85% vacío y más opaco ocupado',
  alpha(hb[3].bg)>=.70&&alpha(hb[3].bg)<=.85&&alpha(hb[2].bg)>alpha(hb[3].bg),hb.slice(0,4));
 check('hotbar: borde sólido visible en cada ranura',
  hb.every(s=>parseFloat(s.border)>=1&&!/rgba\(0, 0, 0, 0\)/.test(s.border)),hb.map(s=>s.border));
 check('hotbar: solo mano actual brilla, otra mano sin sombra de selección',
  /rgb\(255, 209, 102\)/.test(hb[1].shadow)&&hb[0].shadow==='none',hb.slice(0,2));

 // Horno: pasar mena NO funde; botón bloqueado sin carbón; con carbón funde
 await page.evaluate(()=>{openFurnaceWin(placedFurnaces[0])});
 await page.waitForTimeout(900);
 const ore=await page.$('#furnaceOres .furnace-slot');
 await ore.hover();await page.waitForTimeout(300);
 const ftip=await page.evaluate(()=>{const t=document.getElementById('furnaceItemTip').getBoundingClientRect();
  const a=document.querySelector('#furnaceOres .furnace-slot').getBoundingClientRect();
  const d=document.querySelector('#furnaceItemTip .hb-tip-desc');
  return{tip:{left:t.left,right:t.right,top:t.top,bottom:t.bottom,width:t.width},
   slot:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},
   justify:d?getComputedStyle(d).textAlign:null}});
 check('horno: tooltip a la derecha sin tapar icono, angosto y justificado',
  !overlap(ftip.tip,ftip.slot)&&ftip.tip.left>=ftip.slot.right&&ftip.tip.width<=320&&ftip.justify==='justify',ftip);
 await page.screenshot({path:OUT+'/02_horno_tooltip.png'});
 await ore.click();await page.waitForTimeout(1600);
 let st1=await page.evaluate(()=>({input:placedFurnaces[0].input,prog:placedFurnaces[0].prog,
  smelting:!!placedFurnaces[0].smelting,btnDisabled:document.getElementById('furnaceSmelt').disabled,
  btnText:document.getElementById('furnaceSmelt').textContent,carbon:invCount('carbon')}));
 check('horno: pasar mena no funde solo y botón bloqueado sin carbón (3<4)',
  st1.input&&st1.input.n===6&&st1.prog===0&&!st1.smelting&&st1.btnDisabled&&st1.btnText==='Fundir mineral',st1);
 await page.screenshot({path:OUT+'/03_horno_boton_sin_carbon.png'});
 await page.evaluate(()=>{invAdd('carbon',1);renderFurnace()});
 await page.waitForTimeout(200);
 await page.click('#furnaceSmelt');await page.waitForTimeout(1200);
 let st2=await page.evaluate(()=>({prog:placedFurnaces[0].prog,smelting:placedFurnaces[0].smelting,
  btnText:document.getElementById('furnaceSmelt').textContent}));
 check('horno: al pulsar Fundir mineral empieza a fundir',st2.smelting&&st2.prog>0.5&&st2.btnText==='Fundiendo…',st2);
 await page.screenshot({path:OUT+'/04_horno_fundiendo.png'});
 await page.waitForFunction(()=>placedFurnaces[0].output&&placedFurnaces[0].output.n>=1,{timeout:9000});
 let st3=await page.evaluate(()=>({out:placedFurnaces[0].output,input:placedFurnaces[0].input,
  carbon:invCount('carbon'),smelting:placedFurnaces[0].smelting}));
 check('horno: barra producida, consume 3 menas + 4 carbón y para sin carbón para otra',
  st3.out&&st3.out.id==='barraCobre'&&st3.input&&st3.input.n===3&&st3.carbon===0&&!st3.smelting,st3);
 await page.evaluate(()=>closeFurnaceWin());

 // Inventario tooltip
 await page.evaluate(()=>{st='play';openInventory();renderInventory()});
 await page.waitForTimeout(500);
 const invSlot=await page.$('#invGrid .inv-slot:not(.empty)');
 await invSlot.hover();await page.waitForTimeout(300);
 const itip=await page.evaluate(()=>{const t=document.getElementById('invTip').getBoundingClientRect();
  const a=document.querySelector('#invGrid .inv-slot:not(.empty)').getBoundingClientRect();
  const d=document.querySelector('#invTip .hb-tip-desc');
  return{tip:{left:t.left,right:t.right,top:t.top,bottom:t.bottom,width:t.width},
   slot:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},justify:d?getComputedStyle(d).textAlign:null}});
 check('inventario: tooltip sin tapar icono, angosto y justificado',
  !overlap(itip.tip,itip.slot)&&itip.tip.width<=320&&itip.justify==='justify',itip);
 await page.screenshot({path:OUT+'/05_inventario_tooltip.png'});
 await page.evaluate(()=>closeInventory());

 // Cofre colocable tooltip
 await page.evaluate(()=>{openStorageWin(window.__c)});
 await page.waitForTimeout(900);
 const stSlot=await page.$('#storageGrid .storage-slot');
 await stSlot.hover();await page.waitForTimeout(300);
 const stip=await page.evaluate(()=>{const t=document.getElementById('storageTip').getBoundingClientRect();
  const a=document.querySelector('#storageGrid .storage-slot').getBoundingClientRect();
  const d=document.querySelector('#storageTip .hb-tip-desc');
  return{tip:{left:t.left,right:t.right,top:t.top,bottom:t.bottom,width:t.width},
   slot:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},justify:d?getComputedStyle(d).textAlign:null}});
 check('cofre: tooltip sin tapar icono, angosto y justificado',
  !overlap(stip.tip,stip.slot)&&stip.tip.width<=320&&stip.justify==='justify',stip);
 await page.screenshot({path:OUT+'/06_cofre_tooltip.png'});
 await page.evaluate(()=>closeStorageWin());

 // DIOS tooltip con descripción
 await page.evaluate(()=>{openGodInv()});
 await page.waitForTimeout(500);
 const godSlot=await page.$('#godInvGrid .god-slot');
 await godSlot.hover();await page.waitForTimeout(300);
 const gtip=await page.evaluate(()=>{const el=document.getElementById('godTip');const t=el.getBoundingClientRect();
  const a=document.querySelector('#godInvGrid .god-slot').getBoundingClientRect();
  const d=el.querySelector('.hb-tip-desc');
  return{tip:{left:t.left,right:t.right,top:t.top,bottom:t.bottom,width:t.width},
   slot:{left:a.left,right:a.right,top:a.top,bottom:a.bottom},
   desc:d?d.textContent:'',justify:d?getComputedStyle(d).textAlign:null}});
 check('DIOS: tooltip con descripción sin tapar icono, angosto y justificado',
  !overlap(gtip.tip,gtip.slot)&&gtip.tip.width<=320&&gtip.desc.length>0&&gtip.justify==='justify',gtip);
 await page.screenshot({path:OUT+'/07_dios_tooltip.png'});
 await page.evaluate(()=>closeGodInv());

 // Hotbar de noche
 await page.evaluate(()=>{gameMin=23*60;renderHotbar()});
 await page.waitForTimeout(900);
 await page.screenshot({path:OUT+'/08_hotbar_noche.png'});

 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);
 console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
