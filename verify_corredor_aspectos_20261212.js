// Verificación aspectos zombi corredor 2026-12-12: 3 variantes en juego,
// postura de correr, estadísticas intactas, distribución al azar. Sin video.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_corredor_aspectos_20261212');
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_corredor1212',{args:['--no-sandbox'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(PILOT,'publish/index.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const res=await page.evaluate(()=>{
   newGame(20261212,'playa','supervivencia',{});
   let best=null;
   for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
     if(BM[y][x]===1&&WALK_T.includes(M[y][x])){
       const d=Math.hypot(x*T-P.x,y*T-P.y);
       if(!best||d<best.d)best={x,y,d};
     }
   }
   if(best){P.x=best.x*T+16;P.y=best.y*T+16}
   gameMin=10*60;weather='sunny';calmMode=true;setCamZoom(4);
   Z.length=0;
   const antes=[];
   for(let v=1;v<=3;v++){
     spawnZAt(P.x+(v-2)*56,P.y-72,1);
     const z=Z[Z.length-1];z.variante=v;z.sp=0;z.dir=2;z.ph=v*1.3;z.atkAnim=0;z.f=0;
     antes.push({v,hp:z.hp,spBase:ZT[1].sp,dmg:ZT[1].dmg});
   }
   camX=P.x-VW/2;camY=P.y-VH/2;
   const c={1:0,2:0,3:0};const keep=Z.slice();
   for(let i=0;i<600;i++){Z.length=0;spawnZAt(P.x,P.y-300,1);c[Z[0].variante]++}
   Z.length=0;for(const z of keep)Z.push(z);
   return {antes,dist:c,zt:ZT[1],variantes:Z.map(z=>z.variante)};
 });
 await page.evaluate(()=>{window.__fz=setInterval(()=>{for(const z of Z){z.dir=2;z.atkAnim=0;z.sp=0;z.ph+=0.06}camX=P.x-VW/2;camY=P.y-VH/2},30);
   const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 await page.waitForTimeout(600);
 await page.screenshot({path:OUT+'/corredor_3_variantes.png'});
 await page.evaluate(()=>clearInterval(window.__fz));
 console.log('RES',JSON.stringify(res));
 console.log('ERRORES',JSON.stringify(errs));
 await ctx.close();
 if(errs.length)process.exit(2);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
