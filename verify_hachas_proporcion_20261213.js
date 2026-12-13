const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_hachas_proporcion_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';gameMin=600;weather='sunny';});
await page.waitForTimeout(700);
for(const[id,esperado]of[['hachaPiedra',11],['hachaHierro',22],['hachaAcero',37]]){
 const r=await page.evaluate((id)=>{invAdd(id,1);hotbar[0]={id,n:1};activeHand=0;P.cd=0;aim=0;Z=[];
  spawnZAt(P.x+40,P.y,0);const z=Z[Z.length-1];z.dm={arm:1,leg:1,head:1};
  const antes=z.hp;meleeSwing();return{antes,despues:z.hp,dmg:MELEE_DMG[id]}},id);
 console.log(id,JSON.stringify(r));ck(id+' daño '+esperado,r.dmg===esperado&&r.antes-r.despues===esperado);
 await page.waitForTimeout(300);await page.screenshot({path:OUT+'/'+id+'.png'});}
const r=await page.evaluate(()=>({p:MELEE_DMG.hachaPiedra,h:MELEE_DMG.hachaHierro,a:MELEE_DMG.hachaAcero}));
ck('orden piedra<hierro<acero',r.p<r.h&&r.h<r.a);
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(pass+' PASS / '+fail+' FAIL');await browser.close();process.exit(fail?1:0)})();
