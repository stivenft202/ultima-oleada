// Video muestra: meteorito CORREGIDO (un solo cuerpo) en plena selva, DIOS 15
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_meteor_selva_fix2_20261212');
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const t0=Date.now();
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_meteor_selva_fix2',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await sleep(300);
 const ev=(f,a)=>page.evaluate(f,a);
 // Buscar claro en jungla y disparar DIOS 15 hasta impacto válido, todo en un frame
 let accepted=await ev(()=>{
   newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();
   gameMin=720;weather='sunny';wxManual=true;wxManualDay=wxDayIndex();Wx=[];
   const treeT=new Set([3,21,22,23,30,31,33]);
   const cands=[];
   for(let ty=20;ty<MH-20;ty+=2)for(let tx=20;tx<MW-20;tx+=2){
     if(biomeAt(tx,ty)!==3||!meteorSpotFree(tx+.5,ty+.5,8))continue;
     let trees=0,jung=0;
     for(let y=ty-11;y<=ty+11;y++)for(let x=tx-16;x<=tx+16;x++){
       if(treeT.has(M[y]&&M[y][x]))trees++;
       if(biomeAt(x,y)===3)jung++;
     }
     if(jung>650)cands.push({tx,ty,trees});
   }
   cands.sort((a,b)=>b.trees-a.trees);
   for(let i=0;i<600;i++){
     const c=cands[i%cands.length];
     P.x=(c.tx-8)*T+16;P.y=(c.ty+3)*T+16;Z.length=0;
     godBarAction(15);
     if(!meteorFx)continue;
     const ix=Math.floor(meteorFx.x/T),iy=Math.floor(meteorFx.y/T);
     let trees=0;for(let y=iy-11;y<=iy+11;y++)for(let x=ix-16;x<=ix+16;x++){if(treeT.has(M[y]&&M[y][x]))trees++}
     if(biomeAt(ix,iy)===3&&trees>=18&&meteorFx.d>=6&&meteorFx.d<=8){
       // Encuadre: impacto a la derecha y abajo del centro, trayectoria visible desde arriba-izquierda
       P.x=meteorFx.x-70;P.y=meteorFx.y-55;camX=P.x-VW/2;camY=P.y-VH/2;
       weather='sunny';wxManual=true;wxManualDay=wxDayIndex();Wx=[];
       return{ix,iy,d:meteorFx.d,trees,mx:meteorFx.x,my:meteorFx.y,px:P.x,py:P.y};
     }
     meteorFx=null;
   }
   return null;
 });
 console.log('ACEPTADO',JSON.stringify(accepted),'ms',Date.now()-t0);
 if(!accepted){await ctx.close();process.exit(1)}
 await page.keyboard.press('Tab');
 // Capturas durante la caída
 for(let i=0;i<6;i++){
   await sleep(700);
   const s=await ev(()=>({fx:!!meteorFx,t:meteorFx?+meteorFx.t.toFixed(2):null,rocas:placedMeteors.length}));
   console.log('t+',Date.now()-t0,JSON.stringify(s));
   await page.screenshot({path:path.join(OUT,'caida_'+i+'.png')});
   if(s.rocas>=1)break;
 }
 for(let i=0;i<40;i++){const n=await ev(()=>placedMeteors.length);if(n>=1)break;await sleep(300)}
 console.log('IMPACTO aprox ms',Date.now()-t0);
 await sleep(3000);
 await page.screenshot({path:path.join(OUT,'selva_crater.png')});
 const st=await ev(()=>({rocas:placedMeteors.map(m=>m.d),hp:P.hp}));
 console.log('ESTADO',JSON.stringify(st),'ERRORES',JSON.stringify(errs.slice(0,5)));
 fs.writeFileSync(path.join(OUT,'meta.json'),JSON.stringify({accepted,st,errs},null,2));
 await ctx.close();
 console.log('VIDEOS',fs.readdirSync(OUT).filter(f=>f.endsWith('.webm')));
})();
