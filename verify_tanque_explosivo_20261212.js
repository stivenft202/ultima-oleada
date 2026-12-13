// Verificación aspectos tanque y explosivo 2026-12-12: 3 variantes de
// cada uno en juego, variante al azar conservada, estadísticas y
// comportamiento intactos (explosivo explota al acercarse y nunca arde),
// y capturas en OLEADAS con la mezcla completa. Sin video.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_tanque_explosivo_20261212');
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_tanq_expl1212',{args:['--no-sandbox'],viewport:{width:1280,height:720}});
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
   gameMin=10*60;weather='sunny';calmMode=true;setCamZoom(3);
   Z.length=0;
   const antes=[];
   for(const t of [3,6])for(let v=1;v<=3;v++){
     spawnZAt(P.x+(v-2)*72,P.y-(t===3?104:44),t);
     const z=Z[Z.length-1];z.variante=v;z.sp=0;z.dir=2;z.ph=v*1.3;z.atkAnim=0;z.f=0;z.sc=99;
     antes.push({t,v,hp:z.hp});
   }
   camX=P.x-VW/2;camY=P.y-VH/2;
   const dist={3:{1:0,2:0,3:0},6:{1:0,2:0,3:0}};const keep=Z.slice();
   for(const t of [3,6])for(let i=0;i<600;i++){Z.length=0;spawnZAt(P.x,P.y-300,t);dist[t][Z[0].variante]++}
   Z.length=0;for(const z of keep)Z.push(z);
   return {antes,dist,zt3:ZT[3],zt6:ZT[6],variantes:Z.map(z=>z.t+':'+z.variante)};
 });
 await page.evaluate(()=>{window.__fz=setInterval(()=>{for(const z of Z){z.dir=2;z.atkAnim=0;z.sp=0;z.sc=99;z.ph+=0.06}camX=P.x-VW/2;camY=P.y-VH/2-50},30);
   const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/tanque_explosivo_3_variantes.png'});
 await page.evaluate(()=>clearInterval(window.__fz));
 // Comportamiento: explosivo nunca arde y explota al acercarse (<24)
 const beh=await page.evaluate(async()=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   calmMode=false;godMode=true;
   Z.length=0;
   spawnZAt(P.x+120,P.y,6);const ex=Z[Z.length-1];
   const encendio=igniteZombie(ex,22);
   const arde=!!(ex.burnT>0);
   ex.x=P.x+16;ex.y=P.y; // pegado: debe explotar
   await wait(900);
   return {encendio,arde,exploto:!Z.includes(ex)||!!ex.exploded||!!ex.dead};
 });
 // OLEADAS mezcla completa: normal, corredor, hinchado, tanque, escupidor, explosivo
 await page.evaluate(()=>{
   newGame(20261212,'pradera','oleadas',{});
   gameMin=10*60;weather='sunny';godMode=true;setCamZoom(3);
   if(typeof startWave==='function')startWave(6);
 });
 await page.waitForTimeout(2500);
 await page.evaluate(()=>{
   const tipos=[0,1,2,3,4,6,0,1,3,6,2,4,3,6];
   tipos.forEach((t,i)=>{const a=i/tipos.length*Math.PI*2;
     spawnZAt(P.x+Math.cos(a)*165,P.y+Math.sin(a)*120,t);
     const z=Z[Z.length-1];z.variante=1+(i%3);});
   camX=P.x-VW/2;camY=P.y-VH/2;
   const t=document.getElementById('toast');if(t)t.style.opacity='0';
 });
 await page.waitForTimeout(1200);
 await page.screenshot({path:OUT+'/oleadas_mezcla_completa_1.png'});
 await page.waitForTimeout(1500);
 await page.screenshot({path:OUT+'/oleadas_mezcla_completa_2.png'});
 const ole=await page.evaluate(()=>({zombis:Z.length,tipos:Z.reduce((a,z)=>(a[z.t]=(a[z.t]||0)+1,a),{}),wave}));
 console.log('RES',JSON.stringify(res));
 console.log('BEH',JSON.stringify(beh));
 console.log('OLEADAS',JSON.stringify(ole));
 console.log('ERRORES',JSON.stringify(errs));
 await ctx.close();
 if(errs.length)process.exit(2);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
