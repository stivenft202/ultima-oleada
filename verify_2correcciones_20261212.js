// 2 correcciones 2026-12-12 (tarde): borde recto de niebla + arma de
// dos manos sostenida con ambas manos sin balanceo de brazos.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_2correcciones_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c,x)=>{console.log((c?'PASS':'FAIL')+' '+n+(x!==undefined?' :: '+JSON.stringify(x):''));c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_2corr',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);

 /* ---- 1 NIEBLA: alfa cero en los 4 bordes de los 16 frames ---- */
 const fog=await ev(async()=>{
   for(let i=0;i<60&&!fogMaskedSheet();i++)await new Promise(r=>setTimeout(r,100));
   const sh=fogMaskedSheet();if(!sh)return{err:'sin hoja'};
   const g=sh.getContext('2d');const d=g.getImageData(0,0,512,256).data;
   let mL=0,mR=0,mT=0,mB=0,mAll=0;
   for(let f=0;f<16;f++){const ox=(f%4)*128,oy=Math.floor(f/4)*64;
     for(let y=0;y<64;y++){mL=Math.max(mL,d[((oy+y)*512+ox)*4+3]);mR=Math.max(mR,d[((oy+y)*512+ox+127)*4+3])}
     for(let x=0;x<128;x++){mT=Math.max(mT,d[(oy*512+ox+x)*4+3]);mB=Math.max(mB,d[((oy+63)*512+ox+x)*4+3])}
     for(let y=0;y<64;y++)for(let x=0;x<128;x++)mAll=Math.max(mAll,d[((oy+y)*512+ox+x)*4+3]);}
   return{mL,mR,mT,mB,mAll};
 });
 chk('niebla: alfa 0 en los cuatro bordes de los 16 frames',fog.mL===0&&fog.mR===0&&fog.mT===0&&fog.mB===0,fog);
 chk('niebla: el centro sigue teniendo velo (alfa>40)',fog.mAll>40,fog.mAll);

 // Banco aislado sobre fondo contrastado, zoom: dibujar hoja enmascarada
 // estirada como en el juego sobre fondo oscuro y capturar la página.
 await ev(()=>{
   newGame(20261212,'aleatorio','supervivencia');
   godMode=true;calmMode=true;godNoclip=true;syncGodBadge();
   const t=document.getElementById('toast');if(t)t.style.opacity='0';
   const cv=document.createElement('canvas');cv.id='fogZoom';cv.width=1100;cv.height=560;
   cv.style.cssText='position:fixed;inset:60px auto auto 90px;z-index:9999;background:#1d3320';
   document.body.appendChild(cv);
   const g=cv.getContext('2d');
   g.fillStyle='#1d3320';g.fillRect(0,0,1100,560);
   g.fillStyle='#2c4a2e';for(let i=0;i<40;i++)g.fillRect((i*137)%1100,(i*89)%560,60,26);
   const sh=fogMaskedSheet();
   g.imageSmoothingEnabled=true;
   // banco grande como en el juego (780x300) y otro menor, frames distintos
   g.globalAlpha=.95;g.drawImage(sh,0,0,128,64,150,90,800,310);
   g.globalAlpha=.9;g.drawImage(sh,2*128,1*64,128,64,330,330,520,200);
   g.globalAlpha=1;g.strokeStyle='#e33';g.setLineDash([8,6]);
   g.strokeRect(150,90,800,310); /* rectángulo del sprite: el velo muere antes */
 });
 await sleep(400);
 await page.screenshot({path:path.join(OUT,'1_niebla_banco_aislado_zoom.png')});
 await ev(()=>{const c=document.getElementById('fogZoom');if(c)c.remove()});

 // En el juego desplazándose con niebla forzada (sin popping, sin borde)
 await ev(()=>{godBarAction(14);gameMin=6*60+30;});
 await sleep(3500);
 await page.keyboard.down('d');await sleep(2600);await page.keyboard.up('d');
 await page.screenshot({path:path.join(OUT,'2_niebla_en_juego_desplazandose.png')});
 const fogState=await ev(()=>({banks:fogBanks.length,intensity:+fogEv.intensity.toFixed(2)}));
 chk('niebla activa en juego con bancos',fogState.banks>0&&fogState.intensity>0.5,fogState);

 /* ---- 2 ARMAS DOS MANOS ---- */
 const setupW=await ev(()=>{
   fogEv.forced=false;fogBanks.length=0;fogEv.intensity=0;gameMin=12*60;
   return WP.map((w,i)=>({i,n:w.n,hands:w.hands})).filter(w=>w.hands===2);
 });
 console.log('DOS MANOS FUEGO',JSON.stringify(setupW.map(w=>w.n)));
 const equip=id=>ev((id)=>{inv=Array(INV_N).fill(null);hotbar[0]=null;hotbar[1]=null;godTransfer(id,1);equipToHand(id,1);syncInv();return{hb0:hotbar[0]&&hotbar[0].id,hb1:hotbar[1]&&hotbar[1].id,wi:P.wi}},id);

 // Video: rifle quieto/caminando/corriendo en varias direcciones
 let st=await equip('rif');console.log('rifle',JSON.stringify(st));
 await page.mouse.move(1050,360);await sleep(1600);           // quieto, derecha
 await page.screenshot({path:path.join(OUT,'3_rifle_quieto_derecha.png')});
 await page.keyboard.down('d');await sleep(1800);             // caminando
 await page.screenshot({path:path.join(OUT,'4_rifle_caminando.png')});
 await page.keyboard.down(' ');await sleep(2000);             // corriendo
 await page.screenshot({path:path.join(OUT,'5_rifle_corriendo.png')});
 await page.mouse.move(640,90);await sleep(1400);             // corriendo, arriba
 await page.screenshot({path:path.join(OUT,'6_rifle_corriendo_arriba.png')});
 await page.mouse.move(230,360);await sleep(1400);            // corriendo, izquierda
 await page.keyboard.up(' ');await page.keyboard.up('d');
 await page.mouse.move(640,640);await sleep(1200);            // quieto, abajo
 await page.screenshot({path:path.join(OUT,'7_rifle_quieto_abajo.png')});

 // Lanzallamas igual (quieto/caminando/corriendo, 2 direcciones)
 st=await equip('lanzallamas');console.log('lanzallamas',JSON.stringify(st));
 await page.mouse.move(1050,360);await sleep(1400);
 await page.screenshot({path:path.join(OUT,'8_lanzallamas_quieto.png')});
 await page.keyboard.down('a');await page.keyboard.down(' ');await sleep(2000);
 await page.screenshot({path:path.join(OUT,'9_lanzallamas_corriendo.png')});
 await page.mouse.move(640,90);await sleep(1400);
 await page.keyboard.up(' ');await page.keyboard.up('a');

 // Rejilla zoom: todas las de dos manos (fuego + bate + hacha combate)
 const ids=['esc','smg','rif','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta','bate','hachaCombate'];
 await ev(()=>{setCamZoom(4)});await sleep(600);
 for(const id of ids){
   const r=await equip(id);
   await page.mouse.move(1050,300);await sleep(450);
   await page.screenshot({path:path.join(OUT,'arma_'+id+'.png'),clip:{x:440,y:160,width:400,height:400}});
   chk('equipada dos manos en ambas ranuras: '+id,r.hb0===id&&r.hb1===id,r);
 }
 // Katana una mano: solo una ranura
 const kat=await ev(()=>{inv=Array(INV_N).fill(null);hotbar[0]=null;hotbar[1]=null;godTransfer('katana',1);equipToHand('katana',1);syncInv();return{hb0:hotbar[0]&&hotbar[0].id,hb1:hotbar[1]&&hotbar[1].id}});
 chk('katana sigue de una mano',kat.hb1==='katana'&&!kat.hb0,kat);
 await page.mouse.move(1050,300);await sleep(450);
 await page.screenshot({path:path.join(OUT,'arma_katana_unamano.png'),clip:{x:440,y:160,width:400,height:400}});

 chk('cero errores de consola/página',errs.length===0,errs.slice(0,5));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({pass,fail,errs,fog,fogState},null,1));
 console.log('RESULTADO pass='+pass+' fail='+fail);
 await ctx.close();
 // renombrar video
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 if(vids.length)fs.renameSync(path.join(OUT,vids[0]),path.join(OUT,'2correcciones.webm'));
})().catch(e=>{console.error(e);process.exit(1)});
