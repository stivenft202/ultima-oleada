// Quitar aviso «corre» al encender dinamita (2026-12-12). Rama llama-pixelbolt, sin Drive.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_dinamita_sin_corre_20261212');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0;const chk=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);c?pass++:fail++};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_dinamita_sin_corre',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=f=>page.evaluate(f);
 await ev(()=>{newGame(20261212,'aleatorio','supervivencia',{});godMode=true;weather='sunny';gameMin=12*60;setCamZoom(1);
   hotbar[0]=null;hotbar[1]=null;godTransfer('dinamita',5);godTransfer('antorcha',1);equipToHand('dinamita',0);activeHand=0;
   window.__keep=setInterval(()=>{camX=P.x-VW/2;camY=P.y-VH/2;P.hp=100},100);});
 await sleep(700);
 // Colocar dinamita en tile adyacente con dynamiteClick (cursor a la derecha)
 const colocada=await ev(()=>{const tx=Math.floor(P.x/T)+1,ty=Math.floor(P.y/T);
   mx=(tx*T+16)-camX;my=(ty*T+16)-camY;dynLatch=false;dynamiteClick();
   return {n:dyns.length,lit:dyns[0]&&dyns[0].lit,sign:document.getElementById('sign').textContent,show:document.getElementById('sign').classList.contains('show')}});
 console.log('COLOCADA',JSON.stringify(colocada));
 chk('dinamita colocada sin encender',colocada.n===1&&!colocada.lit);
 // Limpiar cartel de colocada para aislar el encendido
 await ev(()=>{const el=document.getElementById('sign');el.classList.remove('show');el.textContent='';dynLatch=false;
   mx=dyns[0].x-camX;my=dyns[0].y-camY;});
 await sleep(200);
 // Encender con clic sobre ella (antorcha en inventario)
 const enc=await ev(()=>{const ok=tryDynamiteClickLight();
   const el=document.getElementById('sign');
   return {ok,lit:dyns[0]&&dyns[0].lit,t:dyns[0]&&dyns[0].t,sign:el.textContent,show:el.classList.contains('show')}});
 console.log('ENCENDIDA',JSON.stringify(enc));
 chk('dinamita encendida con clic',enc.ok&&enc.lit&&enc.t>4);
 chk('SIN aviso al encender (sign vacío y oculto)',enc.sign===''&&!enc.show);
 await sleep(600);
 const despues=await ev(()=>{const el=document.getElementById('sign');return {lit:dyns[0]&&dyns[0].lit,t:dyns[0]&&dyns[0].t,sign:el.textContent,show:el.classList.contains('show')}});
 console.log('DESPUES',JSON.stringify(despues));
 chk('sigue sin aviso con mecha ardiendo',despues.lit&&despues.sign===''&&!despues.show);
 await page.screenshot({path:path.join(OUT,'dinamita_encendida_sin_aviso.png')});
 // Alejar jugador y esperar explosión real (mecha 5 s)
 await ev(()=>{P.x-=260;camX=P.x-VW/2;camY=P.y-VH/2});
 for(let i=0;i<30;i++){await sleep(500);const n=await ev(()=>dyns.length);if(n===0)break}
 const fin=await ev(()=>({dyns:dyns.length,fx:grenadeFx.length}));
 console.log('FIN',JSON.stringify(fin));
 chk('explotó tras la mecha',fin.dyns===0);
 await page.screenshot({path:path.join(OUT,'dinamita_exploto.png')});
 chk('cero errores consola/página',errs.length===0);
 if(errs.length)console.log('ERRORES',errs.join(' | '));
 console.log(`RESULTADO ${pass} PASS ${fail} FAIL`);
 await ctx.close();
 process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
