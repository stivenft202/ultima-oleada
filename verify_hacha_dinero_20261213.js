const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_hacha_dinero_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';gameMin=600;weather='sunny';});
await page.waitForTimeout(700);
// hacha piedra daño 11 real
let r=await page.evaluate(()=>{invAdd('hachaPiedra',1);hotbar[0]={id:'hachaPiedra',n:1};activeHand=0;P.cd=0;aim=0;
 spawnZAt(P.x+40,P.y,0);const z=Z[Z.length-1];z.dm={arm:1,leg:1,head:1};
 const antes=z.hp;meleeSwing();const out={antes,despues:z.hp,dmg:MELEE_DMG.hachaPiedra};return out});
console.log(JSON.stringify(r));ck('hacha piedra daño 11',r.dmg===11&&r.antes-r.despues===11);
await page.waitForTimeout(250);await page.screenshot({path:OUT+'/01_hacha_piedra_dano11.png'});
// matar en supervivencia: sin dinero ni racha
r=await page.evaluate(()=>{money=50;streak=0;streakT=0;const k0=kills;
 for(let i=0;i<12;i++){spawnZAt(P.x+60+i*8,P.y+40,0);const z=Z[Z.length-1];z.dm={arm:0,leg:0,head:0};kill(z,{vx:1,vy:0})}
 Z=[];return{money,streak,kills,k0,toast:document.getElementById('toast').textContent}});
console.log(JSON.stringify(r));ck('supervivencia matar no da dinero',r.money===50);
ck('supervivencia sin racha',r.streak===0&&!/RACHA/.test(r.toast));
await page.waitForTimeout(600);
r=await page.evaluate(()=>({streakHidden:document.getElementById('streak').hidden,moneyHidden:document.getElementById('mn').hidden}));
console.log(JSON.stringify(r));ck('HUD racha y dinero ocultos en supervivencia',r.streakHidden&&r.moneyHidden);
await page.screenshot({path:OUT+'/02_supervivencia_sin_dinero_racha.png'});
// botín con dinero sigue sumando en supervivencia
r=await page.evaluate(()=>{const m0=money;ruinDirect(0,0,'dinero',25,'x');return{m0,money}});
console.log(JSON.stringify(r));ck('botín dinero sigue en supervivencia',r.money===r.m0+25);
// oleadas: dinero y racha siguen
r=await page.evaluate(()=>{gameMode='oleadas';money=0;streak=0;streakT=0;
 spawnZAt(P.x+60,P.y+40,0);const z=Z[Z.length-1];z.dm={arm:0,leg:0,head:0};kill(z,{vx:1,vy:0});Z=[];
 return{money,streak}});
console.log(JSON.stringify(r));ck('oleadas matar sí da dinero y racha',r.money>0&&r.streak===1);
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(pass+' PASS / '+fail+' FAIL');await browser.close();process.exit(fail?1:0)})();
