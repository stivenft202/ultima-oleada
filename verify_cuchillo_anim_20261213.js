const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_cuchillo_anim_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();
const ctx=await browser.newContext({viewport:{width:1280,height:800},recordVideo:{dir:OUT,size:{width:1280,height:800}}});
const page=await ctx.newPage();const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';godMode=false;gameMin=600;weather='sunny';invAdd('barraHierro',2);invAdd('paloMadera',1);openInventory();setInvTab('crafting')});
await page.waitForTimeout(600);
let r=await page.evaluate(()=>{const rows=[...document.querySelectorAll('.craft-row')];const names=rows.map(x=>x.textContent);
 const i=names.findIndex(t=>t.includes('CUCHILLO DE CAZA'));const row=rows[i];row.scrollIntoView({block:'center'});
 return{god:godMode,i,prev:names[i-1],row:names[i],next:names[i+1],can:canCraft(RECIPES.find(x=>x.out==='cuchilloCaza'))}});
console.log(JSON.stringify(r));
ck('cuchillo caza en fabricación normal sin DIOS junto hacha hierro',!r.god&&r.prev.includes('HACHA DE HIERRO')&&r.row.includes('CUCHILLO DE CAZA')&&r.can);
await page.waitForTimeout(400);
await page.evaluate(()=>{const row=[...document.querySelectorAll('.craft-row')].find(e=>e.textContent.includes('CUCHILLO DE CAZA'));row.dispatchEvent(new MouseEvent('mouseenter',{bubbles:true}))});
await page.waitForTimeout(400);await page.screenshot({path:OUT+'/01_fabricacion_normal_cuchillo_caza.png'});
r=await page.evaluate(()=>{doCraft(RECIPES.findIndex(x=>x.out==='cuchilloCaza'));return{n:invCount('cuchilloCaza'),barras:invCount('barraHierro'),palos:invCount('paloMadera')}});
ck('fabricado en normal consume 2 barras + 1 palo',r.n===1&&r.barras===0&&r.palos===0);
await page.evaluate(()=>{closeInventory();hotbar[0]={id:'cuchilloPiedra',n:1};hotbar[1]={id:'cuchilloCaza',n:1};activeHand=1;sel=1;aim=0;setCamZoom(4);P.cd=0});
await page.mouse.move(1000,400);await page.waitForTimeout(500);
await page.screenshot({path:OUT+'/02_guardia_cuchillo_caza.png'});
// caminar a la derecha con cuchillo en mano (modo ataque, sin balanceo de ese brazo)
await page.keyboard.down('d');await page.waitForTimeout(900);await page.screenshot({path:OUT+'/03_caminando_modo_ataque_1.png'});
await page.waitForTimeout(450);await page.screenshot({path:OUT+'/04_caminando_modo_ataque_2.png'});
await page.keyboard.up('d');
// puñalada hacia la derecha contra zombi
r=await page.evaluate(()=>{Z=[];aim=0;P.cd=0;spawnZAt(P.x+38,P.y,0);const z=Z[Z.length-1];const antes=z.hp;meleeSwing();return{antes,despues:z.hp,knifeId:P._knifeId,hand:P._knifeHand}});
await page.waitForTimeout(150);await page.screenshot({path:OUT+'/05_punalada_derecha.png'});
ck('puñalada caza quita 26',r.antes-r.despues===26&&r.knifeId==='cuchilloCaza');
await page.waitForTimeout(500);
// puñalada con piedra hacia abajo y caza hacia izquierda/arriba (direcciones)
for(const[hand,ang,name]of[[0,Math.PI/2,'abajo_piedra'],[1,Math.PI,'izquierda_caza'],[1,-Math.PI/2,'arriba_caza']]){
 await page.evaluate(([hand,ang])=>{activeHand=hand;aim=ang;P.cd=0;Z=[];spawnZAt(P.x+Math.cos(ang)*38,P.y+Math.sin(ang)*38,0);meleeSwing()},[hand,ang]);
 await page.waitForTimeout(150);await page.screenshot({path:OUT+'/06_punalada_'+name+'.png'});await page.waitForTimeout(500);}
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(pass+' PASS / '+fail+' FAIL');
await ctx.close();await browser.close();
const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
if(vids.length)fs.renameSync(OUT+'/'+vids[0],OUT+'/video_cuchillo_anim.webm');
console.log('video',vids);process.exit(fail?1:0)})();
