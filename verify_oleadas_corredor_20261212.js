// Capturas OLEADAS plena oleada con corredores nuevos 2026-12-12. Sin video.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_corredor_aspectos_20261212');
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_oleadas1212',{args:['--no-sandbox'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(PILOT,'publish/index.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const res=await page.evaluate(()=>{
   newGame(20261212,'pradera','oleadas',{});
   gameMin=10*60;weather='sunny';wxManual=true;godMode=true;
   if(typeof setCamZoom==='function')setCamZoom(3);
   Z.length=0;
   // plena oleada: mezcla real por spawnZAt, corredores forzados a las 3 variantes
   const defs=[];
   for(let i=0;i<9;i++)defs.push([1,(i%3)+1]);
   for(let i=0;i<7;i++)defs.push([0,(i%6)+1]);
   defs.push([2,1],[2,2]);
   defs.forEach(([t,v],i)=>{
     const a=i/defs.length*Math.PI*2,r=150+(i%3)*45;
     spawnZAt(P.x+Math.cos(a)*r,P.y+Math.sin(a)*r*0.62-40,t);
     const z=Z[Z.length-1];z.variante=v;z.ph=i*0.9;
   });
   camX=P.x-VW/2;camY=P.y-VH/2;
   return {mode:gameMode,n:Z.length,corredores:Z.filter(z=>z.t===1).map(z=>z.variante)};
 });
 await page.waitForTimeout(1400);
 await page.screenshot({path:OUT+'/oleadas_plena_oleada_1.png'});
 await page.waitForTimeout(1100);
 await page.screenshot({path:OUT+'/oleadas_plena_oleada_2.png'});
 console.log('RES',JSON.stringify(res));
 console.log('ERRORES',JSON.stringify(errs));
 await ctx.close();
 if(errs.length)process.exit(2);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
