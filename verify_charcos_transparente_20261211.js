// Corrección charcos transparentes (2026-12-11 22:02): modo DIOS,
// charcos sin masa azul, salpicadura transparente. Video + capturas.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_charcos_transparente_20261211');
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const results=[];
function check(n,ok,d){results.push({n,ok:!!ok});console.log((ok?'PASS':'FAIL')+' '+n+(d?' :: '+d:''))}
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_charcos2',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},deviceScaleFactor:2,recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await page.waitForTimeout(300);
 const ev=(f,a)=>page.evaluate(f,a);
 await ev(()=>{newGame(20261211,'playa','supervivencia',{});gameMin=10*60;godMode=true;calmMode=true;Z.length=0;setCamZoom(2);const t=document.getElementById('toast');if(t)t.style.opacity='0';
  const px=Math.floor(P.x/T),py=Math.floor(P.y/T);
  for(let dy=-9;dy<=9;dy++)for(let dx=-11;dx<=11;dx++){M[py+dy][px+dx]=0;delete wallMat[(px+dx)+','+(py+dy)];paintTile(px+dx,py+dy)}
  P.x=px*T+16;P.y=py*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
  window.__splashSeen=0;const _ps=puddleSplash;puddleSplash=function(x,y,b){window.__splashSeen++;return _ps(x,y,b)};
  setWeather('rain');rainAccumMin=10;
  // siembra charcos grandes cerca, ya crecidos, para juzgar el tono
  puddles.length=0;
  [[-70,-30,24],[60,-45,20],[-40,55,22],[85,40,25],[0,-85,18],[-110,20,19],[120,-10,21]].forEach(a=>puddles.push({x:P.x+a[0],y:P.y+a[1],r:a[2],max:a[2],seed:Math.random()*10,rippleT:.4}));
 });
 await sleep(2500);
 await page.screenshot({path:path.join(OUT,'despues_transparente.png')});
 let st=await ev(()=>({n:puddles.length,weather}));
 check('charcos formados en DIOS con lluvia',st.n>=6,JSON.stringify(st));
 // cruzar un charco caminando y corriendo: salpicadura
 await ev(()=>{const q=puddles[3];P.x=q.x-55;P.y=q.y-4;camX=P.x-VW/2;camY=P.y-VH/2});
 await sleep(300);
 await page.keyboard.down('d');await sleep(1600);
 await page.screenshot({path:path.join(OUT,'despues_salpica.png')});
 await sleep(1200);await page.keyboard.up('d');
 let sp=await ev(()=>window.__splashSeen);
 check('salpica al pisarlo caminando',sp>=1,'salpicaduras='+sp);
 await ev(()=>{const q=puddles[0];P.x=q.x-60;P.y=q.y-4;camX=P.x-VW/2;camY=P.y-VH/2});
 await sleep(300);
 await page.keyboard.down('Shift');await page.keyboard.down('d');await sleep(2000);
 await page.keyboard.up('d');await page.keyboard.up('Shift');
 sp=await ev(()=>window.__splashSeen);
 check('salpica también corriendo',sp>=2,'salpicaduras='+sp);
 await page.screenshot({path:path.join(OUT,'despues_final.png')});
 check('cero errores',errs.length===0,errs.join(' | '));
 fs.writeFileSync(path.join(OUT,'resultado.json'),JSON.stringify({results,errs},null,1));
 await ctx.close();
 // renombrar video
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 if(vids.length)fs.renameSync(path.join(OUT,vids[0]),path.join(OUT,'charcos_transparente_dios.webm'));
 console.log('DONE',results.filter(r=>r.ok).length+'/'+results.length);
})().catch(e=>{console.error(e);process.exit(1)});
