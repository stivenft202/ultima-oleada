const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_martillo_resina_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
const log=[];function ok(n,c,x){log.push((c?'OK  ':'FALLO ')+n+(x?' · '+x:''));if(!c)process.exitCode=1}
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
let r=await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';
 inv=Array(INV_N).fill(null);hotbar=Array(HB_N).fill(null);invAdd('tablon',2);invAdd('piedra',3);syncInv();
 const i=RECIPES.findIndex(r=>r.out==='martilloPiedra');const can=canCraft(RECIPES[i]);doCraft(i);
 return{can,got:invCount('martilloPiedra'),name:hbItem('martillo').n,stoneName:hbItem('martilloPiedra').n,god:GOD_ITEMS.includes('martilloPiedra')&&GOD_ITEMS.includes('resina'),
 mesaCan:(()=>{invAdd('tablon',6);const m=RECIPES.find(r=>r.out==='mesaTrabajo');return canCraft(m)})()}});
ok('fabricar martillo piedra tablón2+piedra3',r.can&&r.got===1,JSON.stringify(r));
ok('renombre martillo de hierro',r.name==='MARTILLO DE HIERRO'&&r.stoneName==='MARTILLO DE PIEDRA');
ok('DIOS martillo piedra y resina',r.god);ok('mesa con cualquier martillo (piedra)',r.mesaCan);
// sin nivel en interfaz
r=await page.evaluate(()=>{openInventory();setInvTab('crafting');renderCrafting();return{txt:document.body.innerText.includes('NIVEL'),rows:document.querySelectorAll('.craft-row').length}});
ok('sin texto de nivel fabricación',!r.txt,JSON.stringify(r));
await page.waitForTimeout(400);await page.screenshot({path:OUT+'/01_recetas_martillo_resina.png'});
await page.evaluate(()=>{closeInventory()});
// modo construir con piedra + muros
r=await page.evaluate(()=>{enterConstructMode();const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 const put=(dx,mat,hp)=>{const tx=ptx+dx,ty=pty-2;M[ty][tx]=90;wallMat[tx+','+ty]=mat;wallMax[tx+','+ty]=WALL_MAT[mat].hp;wallHp[tx+','+ty]=hp;paintTile(tx,ty);return[tx,ty]};
 window._w={madera:put(-2,'madera',60),piedra:put(0,'piedra',150),ladrillo:put(2,'ladrillo',200)};
 camX=P.x-VW/2;camY=P.y-VH/2;return{construct:constructMode,has:hasHammer(),best:bestHammerId()}});
ok('modo construir con martillo piedra',r.construct&&r.has&&r.best==='martilloPiedra',JSON.stringify(r));
await page.waitForTimeout(500);await page.screenshot({path:OUT+'/02_muros_martillo_piedra.png'});
// reparar madera con piedra
r=await page.evaluate(()=>{invAdd('tablon',3);const[tx,ty]=window._w.madera;startWallRepair(tx,ty);
 const started=!!wallRepairProc;if(wallRepairProc)wallRepairProc.t0=performance.now()-wallRepairProc.total*1000-100;return{started}});
await page.waitForTimeout(600);
r=await page.evaluate(()=>{const[tx,ty]=window._w.madera;return{hp:wallHp[tx+','+ty],max:wallMax[tx+','+ty],proc:!!wallRepairProc,hand:hotbar.map(s=>s&&s.id)}});
ok('reparar madera con martillo piedra',r.hp===r.max&&!r.proc,JSON.stringify(r));
// desmontar piedra con piedra
await page.evaluate(()=>{const[tx,ty]=window._w.piedra;showDismantle(tx,ty,'wall');document.getElementById('dismantleBtn').click()});
await page.waitForTimeout(400);
r=await page.evaluate(()=>{const[tx,ty]=window._w.piedra;return{tile:M[ty][tx],got:invCount('muroPiedra')}});
ok('desmontar piedra con martillo piedra',r.tile!==90&&r.got>=1,JSON.stringify(r));
// ladrillo: reparar y desmontar -> aviso
r=await page.evaluate(()=>{invAdd('ladrillo',3);invAdd('cemento',2);const[tx,ty]=window._w.ladrillo;startWallRepair(tx,ty);
 const el=document.getElementById('sign');return{proc:!!wallRepairProc,sign:el?el.textContent:''}});
ok('aviso reparar ladrillo sin hierro',!r.proc&&r.sign.includes('Debes tener un martillo de mejor material'),JSON.stringify(r));
await page.waitForTimeout(300);await page.screenshot({path:OUT+'/03_aviso_mejor_martillo.png'});
await page.evaluate(()=>{const[tx,ty]=window._w.ladrillo;showDismantle(tx,ty,'wall');document.getElementById('dismantleBtn').click()});
await page.waitForTimeout(300);
r=await page.evaluate(()=>{const[tx,ty]=window._w.ladrillo;const el=document.getElementById('sign');return{tile:M[ty][tx],sign:el?el.textContent:''}});
ok('aviso desmontar ladrillo sin hierro, muro intacto',r.tile===90&&r.sign.includes('Debes tener un martillo de mejor material'),JSON.stringify(r));
// con hierro sí repara ladrillo
r=await page.evaluate(()=>{invAdd('martillo',1);const[tx,ty]=window._w.ladrillo;startWallRepair(tx,ty);const started=!!wallRepairProc;
 if(wallRepairProc)wallRepairProc.t0=performance.now()-wallRepairProc.total*1000-100;return{started,best:bestHammerId()}});
await page.waitForTimeout(600);
r=await page.evaluate(()=>{const[tx,ty]=window._w.ladrillo;return{hp:wallHp[tx+','+ty],max:wallMax[tx+','+ty]}});
ok('reparar ladrillo con martillo hierro',r.hp===r.max,JSON.stringify(r));
// resina: pino
r=await page.evaluate(()=>{exitConstructMode();let found=null;
 for(let y=2;y<MH-2&&!found;y++)for(let x=2;x<MW-2;x++){if(resinOf(x,y)===2&&treeSpecies(M[y][x],x,y)==='pino'){found=[x,y];break}}
 if(!found)return null;window._pine=found;P.x=(found[0])*T+16;P.y=(found[1]+2)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
 return{at:found,ready:resinReady(found[0],found[1]),n:resinOf(found[0],found[1])}});
ok('pino con resina lista x2',!!r&&r.ready&&r.n===2,JSON.stringify(r));
await page.waitForTimeout(600);await page.screenshot({path:OUT+'/04_gotitas_resina_pino.png'});
r=await page.evaluate(()=>{const[tx,ty]=window._pine;for(let i=0;i<8;i++)shakeFruit(tx,ty);
 const pile=Pk.find(p=>p.id==='resina');return{pile:pile?pile.n:0,ready:resinReady(tx,ty)}});
ok('agitar pino cae montoncito x2, gotitas desaparecen',r.pile===2&&!r.ready,JSON.stringify(r));
await page.waitForTimeout(400);await page.screenshot({path:OUT+'/05_montoncito_resina.png'});
r=await page.evaluate(()=>{const before=invCount('resina');tryInteract();return{before,after:invCount('resina'),pile:Pk.some(p=>p.id==='resina')}});
ok('montoncito resina solo con E +2',r.after===r.before+2&&!r.pile,JSON.stringify(r));
// mezquite x1 (si hay)
r=await page.evaluate(()=>{let f=null;for(let y=2;y<MH-2&&!f;y++)for(let x=2;x<MW-2;x++)if(treeSpecies(M[y][x],x,y)==='mezquite'&&resinReady(x,y))f=[x,y];
 if(!f)return null;for(let i=0;i<8;i++)shakeFruit(f[0],f[1]);const pile=Pk.find(p=>p.id==='resina');return{n:pile?pile.n:0}});
ok('mezquite resina x1',!r||r.n===1,JSON.stringify(r));
// antorcha receta + encendido solo fogata
r=await page.evaluate(()=>{Pk=Pk.filter(p=>p.id!=='resina');invAdd('paloMadera',2);invAdd('yesca',1);invAdd('resina',2);
 const i=RECIPES.findIndex(r=>r.out==='antorcha');const can=canCraft(RECIPES[i]);doCraft(i);
 P.torchLit=0;const sinFuente=tryLightTorch();
 invAdd('mechero',1);const conMechero=tryLightTorch();
 return{can,got:invCount('antorcha'),sinFuente,conMechero,lit:torchIsLit()}});
ok('antorcha palo2+yesca1+resina2, mechero NO la enciende',r.can&&r.got>=1&&!r.sinFuente&&!r.conMechero&&!r.lit,JSON.stringify(r));
r=await page.evaluate(()=>{const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 placedCampfires.push({tx:ptx+1,ty:pty,logs:3,lit:true,fuel:1,rainT:0,dying:0});
 equipToHand('antorcha',0);const ok2=tryLightTorch();camX=P.x-VW/2;camY=P.y-VH/2;
 return{ok2,lit:torchIsLit(),desc:hbItem('antorcha').n}});
ok('antorcha se enciende en fogata encendida',r.ok2&&r.lit,JSON.stringify(r));
await page.waitForTimeout(500);await page.screenshot({path:OUT+'/06_antorcha_encendida_fogata.png'});
ok('cero errores consola',errors.length===0,errors.join(' | '));
console.log(log.join('\n'));await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
