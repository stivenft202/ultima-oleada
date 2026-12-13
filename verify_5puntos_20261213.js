// Verificacion 5 puntos 2026-12-13 (sin build final: ensambla src/
// en /tmp solo para probar, no toca dist/ ni publish/).
// 1 hacha piedra fabricable teniendo una (general herramientas)
// 3 minar1/2/3 en superficie, cueva y zona de pruebas
// 5 cabello largo solo femenino + migracion guardado masculino
// 7 iniciales supervivencia: facil venda+hacha, mayores ninguno
// 8 descartar: 1 inmediato, 2+ segundo cartel de cantidad
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,SRC=path.join(PILOT,'src');
let pass=0,fail=0;const check=(n,ok,x)=>{console.log((ok?'PASS':'FAIL')+' '+n+(x?' :: '+x:''));ok?pass++:fail++};
// --- ensamblado temporal (misma logica que build.js, salida /tmp) ---
const CSS=['fonts.css','tokens.css','layout.css','hud.css','inventory.css','components.css','menus.css','shop.css','design-system.css'];
const JS=['core.js','platform.js','sprites_pilot.js','world.js','audio.js','data.js','sfx.js','save.js','game.js','random_events.js','gore.js','entities.js','input.js','characters.js','clock.js','ui/item-art.js','ui/ui-components.js','ui/shop-ui.js','ui/inventory-ui.js','ui/menu-ui.js','combat.js','update.js','renderer.js','design-system.js','main.js'];
const manifest=JSON.parse(fs.readFileSync(path.join(SRC,'assets','manifest.json'),'utf8'));
const embed=t=>t.replace(/__ASSET__([A-Za-z0-9_\/.\-]+)__/g,(m,p)=>{const e=manifest[p];if(!e)throw new Error('asset '+p);return 'data:'+e.mime+';base64,'+fs.readFileSync(path.join(SRC,'assets',p)).toString('base64')});
const css=embed(CSS.map(f=>fs.readFileSync(path.join(SRC,'css',f),'utf8')).join('\n'));
const js=embed(JS.map(f=>fs.readFileSync(path.join(SRC,'js',f),'utf8')).join('\n'));
const tpl=fs.readFileSync(path.join(SRC,'index.html'),'utf8');
const html=tpl.replace('/*__CSS__*/',()=>css).replace('/*__JS__*/',()=>js);
if(html.includes('__ASSET__'))throw new Error('placeholders sin sustituir');
const TMP='/tmp/verify_5puntos_20261213.html';fs.writeFileSync(TMP,html);
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_5puntos1213',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+TMP);
 await page.waitForTimeout(900);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(200);

 // ---------- 7 iniciales ----------
 const ini=await page.evaluate(()=>{
  const out={};
  for(const d of['FACIL','NORMAL','DIFICIL']){setDiff(d,true);newGame(20261213,'playa','supervivencia',{});out[d]=inv.filter(Boolean).map(s=>s.id+'x'+s.n)}
  setDiff('NORMAL',true);newGame(20261213,'aleatorio','oleadas',{});out.oleadas=inv.filter(Boolean).map(s=>s.id);
  return out});
 check('7 facil = venda+hacha piedra',JSON.stringify(ini.FACIL)==='["medx1","hachaPiedrax1"]',JSON.stringify(ini));
 check('7 normal = ninguno',ini.NORMAL.length===0);
 check('7 dificil = ninguno',ini.DIFICIL.length===0);
 check('7 oleadas intacto pistola',JSON.stringify(ini.oleadas)==='["pistol"]');

 // ---------- 1 fabricar duplicados ----------
 const craft=await page.evaluate(()=>{
  setDiff('FACIL',true);newGame(20261213,'playa','supervivencia',{});
  calmMode=true;gameMin=10*60;
  const idx=id=>RECIPES.findIndex(r=>r.out===id);
  invAdd('paloMadera',6);invAdd('piedra',6);
  const antes=invCount('hachaPiedra');
  const puede=canCraft(RECIPES[idx('hachaPiedra')]);
  const max=maxCraft(RECIPES[idx('hachaPiedra')]);
  doCraft(idx('hachaPiedra'));doCraft(idx('hachaPiedra'));
  const hachas=invCount('hachaPiedra'),slots=inv.filter(s=>s&&s.id==='hachaPiedra').length;
  // otras herramientas: pico y martillo duplicados
  invAdd('tablon',10);invAdd('menaHierro',20);
  doCraft(idx('picoHierro'));doCraft(idx('picoHierro'));
  doCraft(idx('martillo'));doCraft(idx('martillo'));const picos=invCount('picoHierro'),martillos=invCount('martillo');craftQty[idx('hachaPiedra')]=2;invAdd('paloMadera',4);invAdd('piedra',4);doCraft(idx('hachaPiedra'));const hachasCant=invCount('hachaPiedra'),slotsCant=inv.filter(s=>s&&s.id==='hachaPiedra').length;craftQty={};
  // unico de verdad sigue bloqueado
  invAdd('pistol',1);
  const pistolaBloqueada=!canCraft({out:'pistol',n:1,req:{}});
  const chalecoBloqueado=(()=>{invAdd('arm',1);return !canCraft({out:'arm',n:1,req:{}})})();
  // inventario lleno sin hueco: no fabrica ni consume
  inv=Array(INV_N).fill(null);inv[0]={id:'paloMadera',n:9};inv[1]={id:'piedra',n:9};
  for(let i=2;i<INV_N;i++)inv[i]={id:'log',n:1};
  const llenoPuede=canCraft(RECIPES[idx('hachaPiedra')]);
  doCraft(idx('hachaPiedra'));
  const llenoIntacto=invCount('paloMadera')===9&&invCount('hachaPiedra')===0;
  // lleno pero los ingredientes exactos liberan ranura: si fabrica
  inv[0]={id:'paloMadera',n:2};inv[1]={id:'piedra',n:2};
  const liberaPuede=canCraft(RECIPES[idx('hachaPiedra')]);
  doCraft(idx('hachaPiedra'));
  const liberaOk=invCount('hachaPiedra')===1&&invCount('paloMadera')===0;
  return{antes,puede,max,hachas,slots,picos,martillos,hachasCant,slotsCant,
   pistolaBloqueada,chalecoBloqueado,llenoPuede,llenoIntacto,liberaPuede,liberaOk,
   uniq:{hacha:isUniqueId('hachaPiedra'),pico:isUniqueId('picoCristal'),machete:isUniqueId('machete'),pistol:isUniqueId('pistol'),arm:isUniqueId('arm'),boots:isUniqueId('boots')}}});
 check('1 ya tenia 1 hacha y puede fabricar otra',craft.antes===1&&craft.puede===true,JSON.stringify(craft));
 check('1 maxCraft>=2 con materiales',craft.max>=2);
 check('1 dos hachas mas = 3 en ranuras separadas',craft.hachas===3&&craft.slots===3);
 check('1 pico/martillo duplicados',craft.picos===2&&craft.martillos===2);
 check('1 fabricar CANT.2 = 2 ranuras separadas',craft.hachasCant===5&&craft.slotsCant===5);
 check('1 unico real (pistola/chaleco) sigue bloqueado',craft.pistolaBloqueada&&craft.chalecoBloqueado);
 check('1 inv lleno sin hueco: no fabrica ni consume',craft.llenoPuede===false&&craft.llenoIntacto);
 check('1 inv lleno liberando ingredientes: fabrica',craft.liberaPuede&&craft.liberaOk);
 check('1 isUniqueId solo fuego/arm/boots',!craft.uniq.hacha&&!craft.uniq.pico&&!craft.uniq.machete&&craft.uniq.pistol&&craft.uniq.arm&&craft.uniq.boots);

 // ---------- 8 descartar ----------
 const disc=await page.evaluate(()=>{
  setDiff('FACIL',true);newGame(20261213,'playa','supervivencia',{});calmMode=true;
  invAdd('piedra',5);syncInv();
  const si=inv.findIndex(s=>s&&s.id==='piedra');
  openDiscardInv(si);
  const fase1={qtyVisible:document.getElementById('discardPopQtyRow').style.display,stage:discardStage};
  document.getElementById('discardPopOk').click(); // DESCARTAR -> segundo cartel
  const fase2={qtyVisible:document.getElementById('discardPopQtyRow').style.display,stage:discardStage,quedan:invCount('piedra'),nombre:document.getElementById('discardPopName').textContent};
  document.getElementById('discardPopPlus').click(); // cantidad 2
  document.getElementById('discardPopOk').click(); // confirmar
  const tras2={quedan:invCount('piedra'),popHidden:document.getElementById('discardPop').hidden};
  // cantidad 1: inmediato al pulsar DESCARTAR, sin segundo cartel
  const mi=inv.findIndex(s=>s&&s.id==='med');
  openDiscardInv(mi);
  document.getElementById('discardPopOk').click();
  const tras1={med:invCount('med'),popHidden:document.getElementById('discardPop').hidden,stage:discardStage};
  // cancelar en fase 2 no descarta
  const si2=inv.findIndex(s=>s&&s.id==='piedra');
  openDiscardInv(si2);document.getElementById('discardPopOk').click();
  document.getElementById('discardPopCancel').click();
  const trasCancel={quedan:invCount('piedra'),popHidden:document.getElementById('discardPop').hidden};
  return{fase1,fase2,tras2,tras1,trasCancel}});
 check('8 primer cartel sin cantidad',disc.fase1.qtyVisible==='none'&&disc.fase1.stage===1,JSON.stringify(disc));
 check('8 2+ abre segundo cartel cantidad sin descartar aun',disc.fase2.qtyVisible==='flex'&&disc.fase2.stage===2&&disc.fase2.quedan===5);
 check('8 confirma cantidad 2 de 5 quedan 3',disc.tras2.quedan===3&&disc.tras2.popHidden);
 check('8 cantidad 1 inmediato',disc.tras1.med===0&&disc.tras1.popHidden);
 check('8 cancelar fase2 no descarta',disc.trasCancel.quedan===3&&disc.trasCancel.popHidden);

 // ---------- 5 cabello ----------
 const hair=await page.evaluate(()=>{
  const m=HAIR_STYLES.M.map(h=>h.n),f=HAIR_STYLES.F.map(h=>h.n);
  const migM=charFromSave({name:'Viejo',sex:'M',hairStyle:1,skin:'#d9a878',hair:'#141414',shirt:'#5a6b4a',pants:'#2f3e56'});
  const migF=charFromSave({name:'Ella',sex:'F',hairStyle:1,skin:'#d9a878',hair:'#141414',shirt:'#5a6b4a',pants:'#2f3e56'});
  const migPuntas=charFromSave({name:'Leo',sex:'M',hairStyle:2,skin:'#d9a878',hair:'#141414',shirt:'#5a6b4a',pants:'#2f3e56'});
  myChar={...migM,hairStyle:1};openCharCreate(false);
  const draft=charDraft.hairStyle;
  const rows=document.getElementById('ccRows').textContent;
  closeCharCreate();
  return{m,f,migM:migM.hairStyle,migF:migF.hairStyle,migPuntas:migPuntas.hairStyle,draft,rowsHasLargo:rows.includes('Largo')}});
 check('5 masculino sin Largo',!hair.m.includes('Largo')&&hair.m.length===2,JSON.stringify(hair));
 check('5 femenino con Largo',hair.f.includes('Largo'));
 check('5 guardado masculino Largo -> Corto',hair.migM===0);
 check('5 guardado femenino Largo se queda',hair.migF===1);
 check('5 masculino Puntas intacto',hair.migPuntas===2);
 check('5 creador normaliza borrador masculino',hair.draft===0&&!hair.rowsHasLargo);

 // ---------- 3 minar ----------
 const mine=await page.evaluate(async()=>{
  setDiff('FACIL',true);newGame(20261213,'playa','supervivencia',{});
  calmMode=true;gameMin=10*60;st='play';
  invAdd('picoCristal',1);equipToHand('picoCristal',1);
  window.__au=[];const orig=playAU;playAU=(k,v)=>{window.__au.push(k);return orig(k,v)};
  const hit=m=>{P.x=m.x;P.y=m.y+10;camX=P.x-VW/2;camY=P.y-VH/2;md=1;_mouseOverUI=false;
   mining={mine:m,ph:0.65,cycles:0,hit:false};const n0=window.__au.length;miningTick(0.02);md=0;mining=null;P.mining=null;
   return window.__au.slice(n0).filter(k=>/^minar[123]$/.test(k))};
  // superficie: cada tipo presente
  const surfTypes=[...new Set(surfaceMines.map(m=>m.type))];
  const surf={};for(const t of surfTypes)surf[t]=hit(surfaceMines.find(m=>m.type===t)).length;
  // cueva: minas reales de una cueva construida, via curMines
  const built=buildCaveMap(CAVES[0]);
  inCave=true;curMines=built.mines||[];
  const caveTypes=[...new Set(curMines.map(m=>m.type))];
  const cave={};for(const t of caveTypes)cave[t]=hit(curMines.find(m=>m.type===t)).length;
  inCave=false;curMines=[];
  // zona de pruebas real: las 8 minas
  enterTestZone();st='play';
  const tz={};for(const m of curMines)tz[m.type]=hit(m).length;
  const tzList=curMines.map(m=>m.type);
  exitTestZone();st='play';
  await new Promise(r=>setTimeout(r,400));
  const pools=['minar1','minar2','minar3'].map(k=>({k,n:(AU[k]||[]).length,ready:Math.max(...(AU[k]||[{readyState:0}]).map(a=>a.readyState)),played:(AU[k]||[]).some(a=>!a.paused||a.currentTime>0)}));
  playAU=orig;
  return{surfTypes,surf,caveTypes,cave,tz,tzList,pools,total:window.__au.filter(k=>/^minar/.test(k)).length}});
 check('3 superficie suena en cada tipo',mine.surfTypes.length>0&&Object.values(mine.surf).every(n=>n===1),JSON.stringify(mine.surf));
 check('3 cueva suena en cada tipo',mine.caveTypes.length>0&&Object.values(mine.cave).every(n=>n===1),JSON.stringify(mine.cave));
 check('3 zona pruebas 8 minas suenan',mine.tzList.length===8&&Object.values(mine.tz).every(n=>n===1),JSON.stringify(mine.tz));
 check('3 pools minar1-3 creados/cargados',mine.pools.every(p=>p.n===4&&p.ready>=2),JSON.stringify(mine.pools));
 check('3 audio real reproducido',mine.pools.some(p=>p.played),JSON.stringify(mine.pools));

 check('cero errores pagina/consola',errs.length===0,errs.slice(0,5).join(' | '));
 console.log('RESULTADO '+pass+' PASS '+fail+' FAIL errores='+errs.length);
 await ctx.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error('FATAL',e);process.exit(2)});
