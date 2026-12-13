const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_cuchillos_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';gameMin=600;weather='sunny';
 invAdd('piedra',2);invAdd('paloMadera',2);invAdd('barraHierro',2);});
await page.waitForTimeout(700);
let r=await page.evaluate(()=>{const orden=RECIPES.map(x=>x.out);return{orden,
 piedra:RECIPES.find(x=>x.out==='cuchilloPiedra'),caza:RECIPES.find(x=>x.out==='cuchilloCaza'),
 dmgP:MELEE_DMG.cuchilloPiedra,dmgC:MELEE_DMG.cuchilloCaza,god:GOD_ITEMS.includes('cuchilloPiedra')&&GOD_ITEMS.includes('cuchilloCaza'),
 manos:[handsOf('cuchilloPiedra'),handsOf('cuchilloCaza')]}});
console.log(JSON.stringify(r));
ck('receta piedra 2 piedras + 1 palo',r.piedra.req.piedra===2&&r.piedra.req.paloMadera===1);
ck('receta caza 2 barras hierro + 1 palo',r.caza.req.barraHierro===2&&r.caza.req.paloMadera===1);
ck('orden piedra junto hacha piedra',r.orden.indexOf('cuchilloPiedra')===r.orden.indexOf('hachaPiedra')+1);
ck('orden caza con armas hierro',r.orden.indexOf('cuchilloCaza')===r.orden.indexOf('hachaHierro')+1);
ck('daños 14 y 26, bajo machete/katana',r.dmgP===14&&r.dmgC===26&&r.dmgC<30&&r.dmgC<34);
ck('DIOS y una mano',r.god&&r.manos[0]===1&&r.manos[1]===1);
// captura fabricación con materiales (antes de fabricar)
await page.evaluate(()=>{invOpen=true;$('inventory').hidden=false;setInvTab('crafting')});
await page.waitForTimeout(500);await page.screenshot({path:OUT+'/01_recetas_cuchillos.png'});await page.evaluate(()=>{const row=[...document.querySelectorAll('.craft-row')].find(e=>e.textContent.includes('CUCHILLO DE CAZA'));if(row)row.scrollIntoView({block:'center'})});await page.waitForTimeout(400);await page.screenshot({path:OUT+'/02_receta_cuchillo_caza.png'});
r=await page.evaluate(()=>{doCraft(RECIPES.findIndex(x=>x.out==='cuchilloPiedra'));doCraft(RECIPES.findIndex(x=>x.out==='cuchilloCaza'));
 return{piedra:invCount('cuchilloPiedra'),caza:invCount('cuchilloCaza'),piedras:invCount('piedra'),palos:invCount('paloMadera'),barras:invCount('barraHierro')}});
console.log('fabricados',JSON.stringify(r));ck('fabricar ambos consume exacto',r.piedra===1&&r.caza===1&&r.piedras===0&&r.palos===0&&r.barras===0);
await page.evaluate(()=>{invOpen=false;$('inventory').hidden=true});
for(const[id,esperado]of[['cuchilloPiedra',14],['cuchilloCaza',26]]){
 const hit=await page.evaluate((id)=>{hotbar[0]={id,n:1};activeHand=0;P.cd=0;aim=0;Z=[];
  spawnZAt(P.x+36,P.y,0);const z=Z[Z.length-1];z.dm={arm:1,leg:1,head:1};
  const antes=z.hp;meleeSwing();return{antes,despues:z.hp,activo:activeMeleeId()}},id);
 console.log(id,JSON.stringify(hit));ck(id+' golpe real '+esperado,hit.activo===id&&hit.antes-hit.despues===esperado);
 await page.waitForTimeout(350);await page.screenshot({path:OUT+'/'+id+'_en_mano.png'});}
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(pass+' PASS / '+fail+' FAIL');await browser.close();process.exit(fail?1:0)})();
