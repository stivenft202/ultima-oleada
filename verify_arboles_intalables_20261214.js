// Verificación bug árboles intalables (2026-12-14):
// 1) talar desde norte/sur/este/oeste clicando la copa, varias especies
// 2) tumbar, guardar, cargar: no reaparece intalable (queda suelo)
// 3) partida vieja inconsistente (dead + árbol visible): se puede talar
// 4) rebrote tras cargar y tala del árbol rebrotado
// Escena forzada declarada: teletransporte junto a cada árbol, hacha puesta a mano.
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const OUT='/home/hatch/workspace/your_files/arboles_intalables_2026-12-14';
fs.mkdirSync(OUT,{recursive:true});
const results=[];const check=(name,ok,extra)=>{results.push({name,ok,extra});console.log(ok?'OK  ':'FAIL',name,extra?JSON.stringify(extra):'')};
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/pw_arboles_verify_profile',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await page.goto('file://'+path.join(__dirname,'publish/index.html'));
 await page.waitForFunction(()=>typeof newGame==='function',{timeout:60000});
 await page.waitForTimeout(700);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd();newGame(20261214,'playa','supervivencia');godMode=true;
   inv[0]={id:'hachaPiedra',n:1};syncInv();equipToHand('hachaPiedra',0);
   window.__snd=[];const _p=playAU;playAU=n=>{window.__snd.push(n);return _p(n)}});
 await page.waitForTimeout(900);
 const species=await page.evaluate(()=>{
   const want=['roble','alamo','pino','palmera','platano','cipres','sauce','bambu','ceiba','abedul'];
   const found={};
   for(let ty=2;ty<MH-2;ty++)for(let tx=2;tx<MW-2;tx++){
     const t=M[ty][tx];if(![21,22,23,30,31,42].includes(t))continue;
     const sp=t===30?'platano':treeSpecies(t,tx,ty);
     if(!want.includes(sp)||found[sp])continue;
     if(!WALK_T.includes(M[ty+1][tx])||!WALK_T.includes(M[ty-1][tx])||!WALK_T.includes(M[ty][tx+1])||!WALK_T.includes(M[ty][tx-1]))continue;
     found[sp]={tx,ty,tile:t,sp};
   }
   return Object.values(found);
 });
 console.log('ESPECIES',JSON.stringify(species.map(s=>s.sp)));
 async function clickAt(tx,ty,dx,dy,times){
   for(let i=0;i<times;i++){
     const p=await page.evaluate(([tx,ty,dx,dy])=>{
       P.x=tx*T+16+dx;P.y=ty*T+30+dy;P.cd=0;camX=P.x-VW/2;camY=P.y-VH/2;
       const cv=document.querySelector('canvas'),r=cv.getBoundingClientRect();
       const wx=tx*T+16,wy=ty*T+30-55; // copa
       return{sx:r.left+(wx-camX)*r.width/VW,sy:r.top+(wy-camY)*r.height/VH};
     },[tx,ty,dx,dy]);
     await page.mouse.move(p.sx,p.sy);await page.waitForTimeout(110);
     await page.mouse.down();await page.waitForTimeout(70);await page.mouse.up();
     await page.waitForTimeout(720);
   }
   return page.evaluate(([tx,ty])=>{const st=treeState[tx+','+ty];
     return{tile:M[ty][tx],hits:st?st.hits:null,dead:st?!!st.dead:null,falling:st?!!st.falling:null,
       snd:window.__snd.filter(n=>String(n).startsWith('talar')).length}},[tx,ty]);
 }
 const sides=[['norte',0,-38],['sur',0,38],['este',38,0],['oeste',-38,0]];
 for(let i=0;i<species.length;i++){
   const tr=species[i],[side,dx,dy]=sides[i%4];
   const before=await page.evaluate(()=>window.__snd.filter(n=>String(n).startsWith('talar')).length);
   const s=await clickAt(tr.tx,tr.ty,dx,dy,2);
   check(`talar ${tr.sp} desde ${side} clicando copa`,s.hits>=2&&s.snd-before>=2,s);
   if(i===0){await page.screenshot({path:OUT+'/01_talando_desde_norte.png'})}
 }
 // tumbar el primero del todo, guardar, cargar
 const A=species[0];
 for(let i=0;i<12;i++){const s=await clickAt(A.tx,A.ty,0,38,1);if(s.dead||s.falling)break}
 await page.waitForTimeout(3600);
 const felled=await page.evaluate(([tx,ty])=>({tile:M[ty][tx],dead:treeState[tx+','+ty].dead,logs:logPiles.length}),[A.tx,A.ty]);
 check('árbol tumbado queda suelo',felled.dead&&![21,22,23,30,31,42].includes(felled.tile),felled);
 await page.evaluate(()=>saveSurvSlot(9));
 await page.evaluate(()=>loadSurvSlot(9,'supervivencia'));
 await page.waitForTimeout(900);
 await page.evaluate(()=>{godMode=true;equipToHand('hachaPiedra',0);
   window.__snd=[];const _p=playAU;playAU=n=>{window.__snd.push(n);return _p(n)}});
 const loaded=await page.evaluate(([tx,ty])=>({tile:M[ty][tx],st:treeState[tx+','+ty]}),[A.tx,A.ty]);
 check('tras cargar NO reaparece intalable (sigue suelo)',loaded.st.dead&&![21,22,23,30,31,42].includes(loaded.tile),{tile:loaded.tile,regrowAt:loaded.st.regrowAt});
 await clickAt(A.tx,A.ty,0,38,1);await page.waitForTimeout(300);
 await page.screenshot({path:OUT+'/02_tras_cargar_sigue_tumbado.png'});
 // rebrote: forzar reloj y alejarse (declarado), luego talar el rebrotado
 await page.evaluate(([tx,ty])=>{playT=treeState[tx+','+ty].regrowAt+1;P.x=tx*T+16+1200;P.y=ty*T+16},[A.tx,A.ty]);
 await page.waitForTimeout(700);
 const regrown=await page.evaluate(([tx,ty])=>({tile:M[ty][tx],st:treeState[tx+','+ty]||null}),[A.tx,A.ty]);
 check('rebrota tras cargar',regrown.tile===A.tile&&regrown.st===null,regrown);
 const sReg=await clickAt(A.tx,A.ty,0,-38,2);
 check('árbol rebrotado se tala desde el norte',sReg.hits>=2,sReg);
 await page.screenshot({path:OUT+'/03_rebrotado_talando.png'});
 // partida vieja inconsistente: dead pero árbol visible -> talar funciona
 const B=species[1];
 await page.evaluate(([tx,ty])=>{treeState[tx+','+ty]={hits:9,need:9,shake:0,falling:false,ang:1.45,dir:1,dead:true,regrowAt:99999,tile:M[ty][tx]}},[B.tx,B.ty]);
 const sOld=await clickAt(B.tx,B.ty,0,38,2);
 check('árbol visible con estado dead viejo se tala',sOld.hits>=2&&!sOld.dead,sOld);
 // partida nueva no hereda estados
 await page.evaluate(()=>{newGame(777,'playa','supervivencia')});
 await page.waitForTimeout(700);
 const fresh=await page.evaluate(()=>({trees:Object.keys(treeState).length,logs:logPiles.length}));
 check('partida nueva sin estados heredados',fresh.trees===0&&fresh.logs===0,fresh);
 check('cero errores',errs.length===0,errs);
 const ok=results.every(r=>r.ok);
 console.log(ok?'PASS':'FAIL',results.filter(r=>r.ok).length+'/'+results.length);
 await ctx.close();
 process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1)});
