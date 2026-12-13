const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/capturas_correcciones_bandera_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
let pass=0,fail=0;const ck=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';gameMin=600;weather='sunny';mmZoom=1;_mmLast=0;drawMinimap();});
await page.waitForTimeout(700);
// 6 comida: hambre 100 + salud baja SÍ; ambas al máximo NO
let r=await page.evaluate(()=>{invAdd('manzana',3);P.hunger=100;P.hp=50;const antes=invCount('manzana');useItem('manzana');
 return{antes,despues:invCount('manzana'),hp:P.hp,hunger:P.hunger}});
console.log(JSON.stringify(r));ck('comida hambre100 salud baja sí come y cura',r.despues===r.antes-1&&r.hp>50);
r=await page.evaluate(()=>{P.hunger=100;P.hp=100;const antes=invCount('manzana');useItem('manzana');
 return{antes,despues:invCount('manzana'),sign:document.getElementById('sign').textContent,show:document.getElementById('sign').classList.contains('show')}});
console.log(JSON.stringify(r));ck('salud+hambre máximo no consume',r.antes===r.despues);
ck('tooltip exacto SALUD Y HAMBRE AL MÁXIMO',r.sign==='SALUD Y HAMBRE AL MÁXIMO'&&r.show);
await page.waitForTimeout(300);await page.screenshot({path:OUT+'/01_salud_hambre_maximo.png'});
// 2 hacha piedra daño 6 real
r=await page.evaluate(()=>{invAdd('hachaPiedra',1);hotbar[0]={id:'hachaPiedra',n:1};activeHand=0;P.cd=0;aim=0;
 spawnZAt(P.x+40,P.y,0);const z=Z[Z.length-1];z.dm={arm:1,leg:1,head:1};
 const antes=z.hp;meleeSwing();const out={antes,despues:z.hp,dmg:MELEE_DMG.hachaPiedra};Z=[];return out});
console.log(JSON.stringify(r));ck('hacha piedra daño 6',r.dmg===6&&r.antes-r.despues===6);
// bandera colocada cerca + base establecida
r=await page.evaluate(()=>{const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);
 placedFlags.length=0;placedFlags.push({tx:ptx+3,ty:pty-2,color:0,base:true});
 P.x=(ptx)*T+16;P.y=(pty+2)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;_mmLast=0;drawMinimap();
 return{ptx,pty,flag:placedFlags[0]}});
console.log(JSON.stringify(r));
// 3 iconos pequeños + sin texto color
r=await page.evaluate(()=>{const f=placedFlags[0];P.x=f.tx*T+16;P.y=f.ty*T+44;camX=P.x-VW/2;camY=P.y-VH/2;tryFlagInteract();
 const el=document.getElementById('flagMenu');const cv=el.querySelector('canvas');
 return{visible:el.style.display!=='none',cvW:cv.width,btnH:el.querySelector('button').getBoundingClientRect().height,
  botones:[...el.querySelectorAll('button')].map(b=>b.textContent)}});
console.log(JSON.stringify(r));ck('iconos bandera pequeños (canvas 26)',r.visible&&r.cvW===26&&r.btnH<58);
await page.waitForTimeout(400);await page.screenshot({path:OUT+'/02_iconos_bandera_pequenos.png'});
r=await page.evaluate(()=>{document.querySelector('[data-flag-action="CAMBIAR COLOR"]').click();
 return{color:placedFlags[0].color,toast:document.getElementById('toast').textContent}});
console.log(JSON.stringify(r));ck('cambiar color sin texto del color',r.color===1&&!/Color de bandera/.test(r.toast));
await page.evaluate(()=>{placedFlags[0].color=0;hideFlagMenu();const ptx=placedFlags[0].tx-3,pty=placedFlags[0].ty+2;
 P.x=ptx*T+16;P.y=(pty+2)*T+16;camX=P.x-VW/2;camY=P.y-VH/2;_mmLast=0;drawMinimap();});
await page.waitForTimeout(400);
// 4 cuadrado sin cruz + parpadeo: pixel central = color bandera, varía con el tiempo
const sample=()=>page.evaluate(()=>{const cv=document.getElementById('mmCv'),g=cv.getContext('2d');
 const R=MM_RADII[mmZoom],cell=cv.width/(2*R+1),px=Math.floor(P.x/T),py=Math.floor(P.y/T),f=placedFlags[0];
 const sx=Math.round((f.tx-px+R+.5)*cell),sy=Math.round((f.ty-py+R+.5)*cell);
 const d=g.getImageData(sx,sy,1,1).data;return[sx,sy,d[0],d[1],d[2]]});
let s1=await sample();await page.waitForTimeout(1400);let s2=await sample();
console.log('pixel cuadrado',JSON.stringify(s1),JSON.stringify(s2));
ck('cuadrado sin cruz (centro azul, no crema)',s1[4]>s1[2]+30&&s1[2]<120);
ck('cuadrado parpadea (pixel cambia)',Math.abs(s1[2]-s2[2])+Math.abs(s1[3]-s2[3])+Math.abs(s1[4]-s2[4])>4);
// 5 TU BASE al pasar el cursor
const mmBox=await page.evaluate(()=>{const r=document.getElementById('mmCv').getBoundingClientRect();
 const R=MM_RADII[mmZoom],cell=r.width/(2*R+1),px=Math.floor(P.x/T),py=Math.floor(P.y/T),f=placedFlags[0];
 return{x:r.left+(f.tx-px+R+.5)*cell,y:r.top+(f.ty-py+R+.5)*cell,left:r.left,top:r.top,width:r.width,height:r.height}});
await page.mouse.move(mmBox.x,mmBox.y);await page.waitForTimeout(500);
r=await page.evaluate(()=>{const t=document.getElementById('mmBaseTip');
 return{text:t&&t.textContent,display:t&&t.style.display}});
console.log(JSON.stringify(r));ck('TU BASE al pasar el cursor',r.text==='TU BASE'&&r.display==='block');
await page.screenshot({path:OUT+'/03_cuadrado_base_tu_base.png',
 clip:{x:Math.max(0,mmBox.left-30),y:Math.max(0,mmBox.top-60),width:mmBox.width+90,height:mmBox.height+90}});
await page.mouse.move(640,300);await page.waitForTimeout(200);
// 1 banderita en varias partes: esquinas, bordes y marco
const pts=[['esquina sup izq',3,3],['esquina sup der',-3,3],['esquina inf izq',3,-3],['esquina inf der',-3,-3],
 ['borde derecho centro (donde tapaba el zoom)',-2,0.5],['borde superior centro',0.5,2],['centro',0.5,0.5]];
for(const[name,dx,dy]of pts){
 const x=mmBox.left+(dx<0?mmBox.width+dx:dx===0.5?mmBox.width/2:dx);
 const y=mmBox.top+(dy<0?mmBox.height+dy:dy===0.5?mmBox.height/2:dy);
 await page.mouse.click(x,y);await page.waitForTimeout(250);
 r=await page.evaluate(()=>({ref:mmRef,toast:document.getElementById('toast').textContent,
  ptx:Math.floor(P.x/T),pty:Math.floor(P.y/T)}));
 console.log(name,JSON.stringify(r));
 ck('banderita en '+name,!!r.ref&&r.ref.tx>=0&&r.ref.ty>=0);
 if(name.startsWith('esquina sup izq'))
  await page.screenshot({path:OUT+'/04_banderita_lejos_aviso.png'});
}
// cerca del jugador: visible
await page.mouse.click(mmBox.left+mmBox.width*0.62,mmBox.top+mmBox.height*0.38);await page.waitForTimeout(400);
r=await page.evaluate(()=>({ref:mmRef}));console.log('cerca',JSON.stringify(r));
ck('banderita cerca visible (seen)',r.ref&&r.ref.seen===true);
await page.screenshot({path:OUT+'/05_banderita_varias_partes.png',
 clip:{x:Math.max(0,mmBox.left-30),y:Math.max(0,mmBox.top-60),width:mmBox.width+90,height:mmBox.height+90}});
await page.screenshot({path:OUT+'/06_vista_general.png'});
console.log('errores',JSON.stringify(errors));ck('cero errores',errors.length===0);
console.log(`RESULTADO ${pass} PASS / ${fail} FAIL`);
await browser.close();process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(2)});
