// Verificación aspectos hinchado y escupidor 2026-12-12: 3 variantes de
// cada uno en juego, variante al azar conservada, estadísticas y
// comportamiento intactos (hinchado explota ácido al morir, escupidor
// escupe), y capturas en OLEADAS en plena oleada. Sin video.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_hinchado_escupidor_20261212');
fs.mkdirSync(OUT,{recursive:true});
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_hinch_esc1212',{args:['--no-sandbox'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(PILOT,'publish/index.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 // 1) Supervivencia: las 3 variantes de cada tipo, quietas mirando abajo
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
   for(const t of [2,4])for(let v=1;v<=3;v++){
     spawnZAt(P.x+(v-2)*64,P.y-(t===2?96:40),t);
     const z=Z[Z.length-1];z.variante=v;z.sp=0;z.dir=2;z.ph=v*1.3;z.atkAnim=0;z.f=0;z.sc=99;
     antes.push({t,v,hp:z.hp});
   }
   camX=P.x-VW/2;camY=P.y-VH/2;
   const dist={2:{1:0,2:0,3:0},4:{1:0,2:0,3:0}};const keep=Z.slice();
   for(const t of [2,4])for(let i=0;i<600;i++){Z.length=0;spawnZAt(P.x,P.y-300,t);dist[t][Z[0].variante]++}
   Z.length=0;for(const z of keep)Z.push(z);
   return {antes,dist,zt2:ZT[2],zt4:ZT[4],variantes:Z.map(z=>z.t+':'+z.variante)};
 });
 await page.evaluate(()=>{window.__fz=setInterval(()=>{for(const z of Z){z.dir=2;z.atkAnim=0;z.sp=0;z.sc=99;z.ph+=0.06}camX=P.x-VW/2;camY=P.y-VH/2-46},30);
   const t=document.getElementById('toast');if(t)t.style.opacity='0'});
 await page.waitForTimeout(700);
 await page.screenshot({path:OUT+'/hinchado_escupidor_3_variantes.png'});
 await page.evaluate(()=>clearInterval(window.__fz));
 // 2) Comportamiento: escupidor escupe a distancia; hinchado al morir
 //    deja ácido (Sp/Pa) y explota cerca del jugador
 const beh=await page.evaluate(async()=>{
   const wait=ms=>new Promise(r=>setTimeout(r,ms));
   calmMode=false;godMode=true;
   Z.length=0;Sp.length=0;
   spawnZAt(P.x+150,P.y,4);const sp=Z[Z.length-1];sp.sc=0.01;sp.sp=0;
   await wait(900);
   const escupio=Sp.length>0;
   Z.length=0;Sp.length=0;const pa0=Pa.length;
   spawnZAt(P.x+40,P.y,2);const bl=Z[Z.length-1];bl.hp=0;bl.dead=1;
   await wait(900);
   return {escupio,hinchadoFuera:!Z.includes(bl),particulas:Pa.length-pa0,acido:Sp.length};
 });
 // 3) OLEADAS en plena oleada con los zombis nuevos mezclados
 await page.evaluate(()=>{
   newGame(20261212,'pradera','oleadas',{});
   gameMin=10*60;weather='sunny';godMode=true;setCamZoom(3);
   if(typeof startWave==='function')startWave(6);
 });
 await page.waitForTimeout(2500);
 await page.evaluate(()=>{
   // asegurar mezcla visible: normales, corredores, hinchados y escupidores
   const tipos=[0,1,2,4,0,1,2,4,1,2,4,0];
   tipos.forEach((t,i)=>{const a=i/tipos.length*Math.PI*2;
     spawnZAt(P.x+Math.cos(a)*150,P.y+Math.sin(a)*110,t);
     const z=Z[Z.length-1];z.variante=1+(i%3);});
   camX=P.x-VW/2;camY=P.y-VH/2;
   const t=document.getElementById('toast');if(t)t.style.opacity='0';
 });
 await page.waitForTimeout(1200);
 await page.screenshot({path:OUT+'/oleadas_plena_oleada_1.png'});
 await page.waitForTimeout(1500);
 await page.screenshot({path:OUT+'/oleadas_plena_oleada_2.png'});
 const ole=await page.evaluate(()=>({zombis:Z.length,tipos:Z.reduce((a,z)=>(a[z.t]=(a[z.t]||0)+1,a),{}),wave}));
 console.log('RES',JSON.stringify(res));
 console.log('BEH',JSON.stringify(beh));
 console.log('OLEADAS',JSON.stringify(ole));
 console.log('ERRORES',JSON.stringify(errs));
 await ctx.close();
 if(errs.length)process.exit(2);
})().catch(e=>{console.error('FALLO',e);process.exit(1)});
