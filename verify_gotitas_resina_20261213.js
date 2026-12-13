const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs=require('fs');const OUT=process.env.HOME+'/workspace/your_files/arboles_resina_menos_gotitas_20261213';fs.mkdirSync(OUT,{recursive:true});
const URL='file://'+process.env.HOME+'/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
const SPECIES=[['pino','01_pino_resina.png'],['cipres','02_cipres_resina.png'],['mezquite','03_mezquite_resina.png'],['alamo','04_alamo_resina.png'],['abedul','05_abedul_resina.png']];
(async()=>{const browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('pageerror',e=>errors.push(String(e)));
await page.goto(URL);await page.waitForFunction(()=>window.__bootPct>=100&&!document.getElementById('bootLoading'),null,{timeout:60000});
await page.evaluate(()=>{diff='NORMAL';newGame(20261213,'playa','supervivencia');calmMode=true;Z=[];st='play';gameMin=600;weather='sunny';setCamZoom(2);});
await page.waitForTimeout(700);
for(const [sp,file] of SPECIES){
 const r=await page.evaluate((sp)=>{
  // buscar ejemplar con resina lista y despejado al sur (personaje sin tapar tronco)
  let best=null,bestScore=-1;
  for(let y=3;y<MH-4;y++)for(let x=3;x<MW-4;x++){
   if(treeSpecies(M[y][x],x,y)!==sp||!resinReady(x,y))continue;
   let score=0;
   for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const t=M[y+dy][x+dx];if(!TREE_TILES.includes(t))score++;}
   // sitio libre para el personaje: sureste cercano
   if(TREE_TILES.includes(M[y+2][x+1]))continue;
   if(score>bestScore){bestScore=score;best=[x,y];}
  }
  if(!best)return null;
  const [tx,ty]=best;
  P.x=(tx+1)*T+16;P.y=(ty+2)*T+16;P.dir8=0;
  camX=tx*T+16-VW/2;camY=(ty-1)*T+16-VH/2;
  return {sp,at:best,n:resinOf(tx,ty),ready:resinReady(tx,ty),score:bestScore};
 },sp);
 console.log(JSON.stringify(r));
 if(!r){console.error('NO ENCONTRADO',sp);process.exitCode=1;continue;}
 await page.waitForTimeout(600);
 await page.screenshot({path:OUT+'/'+file});
}
console.log('errores:',errors.length,errors.join(' | '));
await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
