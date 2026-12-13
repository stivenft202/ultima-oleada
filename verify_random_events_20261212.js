// Verificación: js/random_events.js + reglas nuevas del meteorito (2026-12-12)
const {chromium}=require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const path=require('path'),fs=require('fs');
const PILOT=__dirname,OUT=path.join(PILOT,'verify_random_events_20261212');
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const ctx=await chromium.launchPersistentContext('/tmp/test_profile_random_events',{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required'],viewport:{width:1280,height:720},recordVideo:{dir:OUT,size:{width:1280,height:720}}});
 const page=ctx.pages()[0]||await ctx.newPage();
 const errs=[];page.on('pageerror',e=>errs.push('pageerror: '+e.message));
 page.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await page.goto('file://'+path.join(PILOT,'dist/ultima-oleada.html'));
 await page.waitForTimeout(1800);
 await page.evaluate(()=>{window.__introEnd&&window.__introEnd()});
 await sleep(300);
 const ev=f=>page.evaluate(f);
 const R=await ev(()=>{
  const out=[];const CHK=(n,ok,extra)=>out.push({n,ok:!!ok,extra:extra||''});
  newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();
  weather='sunny';wxManual=true;Wx=[];
  // claro de pradera lejos de base/exteriores
  let spot=null;
  for(let ty=30;ty<MH-30&&!spot;ty+=2)for(let tx=30;tx<MW-30;tx+=2){
   if(biomeAt(tx,ty)!==0||!meteorSpotFree(tx+.5,ty+.5,8)||!meteorSpotNatural(tx+.5,ty+.5,8))continue;
   spot={tx,ty};break;
  }
  P.x=spot.tx*T+16;P.y=spot.ty*T+16;camX=P.x-VW/2;camY=P.y-VH/2;
  CHK('registro RANDOM_EVENTS con ficha meteorito',Array.isArray(RANDOM_EVENTS)&&RANDOM_EVENTS.length===1&&RANDOM_EVENTS[0].id==='meteorito'&&typeof RANDOM_EVENTS[0].condiciones==='function'&&typeof RANDOM_EVENTS[0].sorteo==='function'&&typeof RANDOM_EVENTS[0].ejecutar==='function');
  const est=()=>randomEventState('meteorito');
  const tick=(day,min)=>{survDay=day;gameMin=min;wxManualDay=day;for(let i=0;i<90&&!meteorFx;i++)randomEventsTick(0)};
  // 1) Primera obligatoria 5-9 de día
  resetRandomEvents();meteorFx=null;
  for(let d=1;d<=4;d++)tick(d,720);
  CHK('días 1-4: no cae ni queda pendiente',!meteorFx&&!est().pending,'firstDay='+est().firstDay);
  CHK('primera programada entre día 5 y 9',est().firstDay>=5&&est().firstDay<=9,'día '+est().firstDay+' min '+est().firstMin);
  tick(est().firstDay,Math.max(720,est().firstMin));
  CHK('primera cae en su día, de día, en pradera/jungla',!!meteorFx&&est().count===1&&[0,3].includes(biomeAt(Math.floor(meteorFx.x/T),Math.floor(meteorFx.y/T))),'count='+est().count+' pending='+est().pending+' st='+st+' ctx='+JSON.stringify(randomEventsCtx())+' cond='+RANDOM_EVENTS[0].condiciones(randomEventsCtx()));
  meteorFx=null;
  // 2) De noche no; queda pendiente y cae de día
  resetRandomEvents();est().firstDay=5;est().firstMin=600;
  tick(6,1380);CHK('de noche no cae',!meteorFx&&est().pending);
  tick(7,720);CHK('pendiente cae al día siguiente de día',!!meteorFx&&est().count===1);meteorFx=null;
  // 3) En cueva no; en superficie sí. Cerca de base no.
  resetRandomEvents();est().firstDay=5;est().firstMin=600;inCave=true;
  tick(6,720);CHK('en cueva no cae',!meteorFx&&est().pending);
  inCave=false;tick(6,730);CHK('al salir a superficie cae',!!meteorFx);meteorFx=null;
  resetRandomEvents();est().firstDay=5;est().firstMin=600;
  placedCampfires.push({tx:spot.tx+2,ty:spot.ty});tick(6,720);
  CHK('cerca de la base no cae',!meteorFx&&est().pending);
  placedCampfires.length=0;tick(6,740);CHK('lejos de la base cae',!!meteorFx);meteorFx=null;
  // 4) Segunda: no antes del 30; desde el 30, 3% diario
  const realRandom=Math.random;const stubOnce=v=>{let n=0;Math.random=()=>n++===0?v:realRandom()};
  resetRandomEvents();est().count=1;Math.random=()=>0;
  for(let d=10;d<=29;d++)tick(d,720);
  CHK('segunda: imposible antes del día 30',!meteorFx&&!est().pending&&est().count===1);
  Math.random=()=>0.99;tick(30,720);
  CHK('segunda: sorteo 3% puede fallar (0,99)',!meteorFx&&!est().pending);
  stubOnce(0.01);tick(31,720);
  CHK('segunda: cae desde el día 30 si sale el 3%',!!meteorFx&&est().count===2);meteorFx=null;
  // 5) Tercera: no antes del 40; 0,5%; tras la tercera nunca
  resetRandomEvents();est().count=2;Math.random=()=>0;
  for(let d=32;d<=39;d++)tick(d,720);
  CHK('tercera: imposible antes del día 40',!meteorFx&&!est().pending&&est().count===2);
  stubOnce(0.004);tick(40,720);
  CHK('tercera: cae desde el día 40 si sale el 0,5%',!!meteorFx&&est().count===3);meteorFx=null;
  Math.random=()=>0;for(let d=41;d<=120;d++)tick(d,720);
  CHK('tras la tercera: nunca más (días 41-120)',!meteorFx&&!est().pending&&est().count===3);
  Math.random=realRandom;
  // 6) DIOS 15 no gasta conteo
  resetRandomEvents();est().count=1;survDay=12;gameMin=720;
  godBarAction(15);
  CHK('DIOS 15 fuerza sin gastar conteo',!!meteorFx&&est().count===1&&meteorFx.forced===true);
  meteorFx=null;
  // 7) Guardado conserva conteo/estado; partida nueva reinicia
  est().count=2;est().firstDay=7;est().pending=false;est().lastDay=31;
  saveSurvSlot(0,false);
  const raw=JSON.parse(storageGet(survSlotKey(gameMode,0))||'{}');
  CHK('guardado lleva eventosAleatorios con conteo',raw.eventosAleatorios&&raw.eventosAleatorios.meteorito&&raw.eventosAleatorios.meteorito.count===2,JSON.stringify(raw.eventosAleatorios||null));
  resetRandomEvents();
  loadSurvSlot(0,'supervivencia');
  CHK('carga restaura conteo 2',randomEventState('meteorito').count===2);
  newGame(20261212,'playa','supervivencia');
  CHK('partida nueva reinicia conteo',randomEventState('meteorito').count===0&&placedMeteors.length===0);
  return out;
 });
 for(const r of R)console.log((r.ok?'PASS':'FAIL'),r.n,r.extra);
 // Video: forzado en jungla de día, como antes
 const accepted=await ev(()=>{
  newGame(20261212,'playa','supervivencia');godMode=true;calmMode=true;Z.length=0;syncGodBadge();
  gameMin=720;weather='sunny';wxManual=true;wxManualDay=wxDayIndex();Wx=[];
  const treeT=new Set([3,21,22,23,30,31,33]);const cands=[];
  for(let ty=20;ty<MH-20;ty+=2)for(let tx=20;tx<MW-20;tx+=2){
   if(biomeAt(tx,ty)!==3||!meteorSpotFree(tx+.5,ty+.5,8))continue;
   let trees=0,jung=0;
   for(let y=ty-11;y<=ty+11;y++)for(let x=tx-16;x<=tx+16;x++){if(treeT.has(M[y]&&M[y][x]))trees++;if(biomeAt(x,y)===3)jung++}
   if(jung>650)cands.push({tx,ty,trees});
  }
  cands.sort((a,b)=>b.trees-a.trees);
  for(let i=0;i<600;i++){
   const c=cands[i%cands.length];
   P.x=(c.tx-8)*T+16;P.y=(c.ty+3)*T+16;Z.length=0;godBarAction(15);
   if(!meteorFx)continue;
   const ix=Math.floor(meteorFx.x/T),iy=Math.floor(meteorFx.y/T);
   let trees=0;for(let y=iy-11;y<=iy+11;y++)for(let x=ix-16;x<=ix+16;x++){if(treeT.has(M[y]&&M[y][x]))trees++}
   if(biomeAt(ix,iy)===3&&trees>=18&&meteorFx.d>=6&&meteorFx.d<=8){
    P.x=meteorFx.x-70;P.y=meteorFx.y-55;camX=P.x-VW/2;camY=P.y-VH/2;
    return{ix,iy,d:meteorFx.d,trees,count:randomEventState('meteorito').count};
   }
   meteorFx=null;
  }
  return null;
 });
 console.log('JUNGLA',JSON.stringify(accepted));
 await page.keyboard.press('Tab');
 for(let i=0;i<8;i++){await sleep(700);await page.screenshot({path:path.join(OUT,'caida_'+i+'.png')});
  const n=await ev(()=>placedMeteors.length);if(n>=1)break}
 for(let i=0;i<40;i++){const n=await ev(()=>placedMeteors.length);if(n>=1)break;await sleep(300)}
 await sleep(2500);
 await page.screenshot({path:path.join(OUT,'selva_crater.png')});
 const st=await ev(()=>({rocas:placedMeteors.map(m=>m.d),count:randomEventState('meteorito').count}));
 console.log('ESTADO',JSON.stringify(st),'ERRORES',JSON.stringify(errs.slice(0,5)));
 fs.writeFileSync(path.join(OUT,'meta.json'),JSON.stringify({R,accepted,st,errs},null,2));
 await ctx.close();
 const vids=fs.readdirSync(OUT).filter(f=>f.endsWith('.webm'));
 console.log('VIDEOS',vids);
 const fails=R.filter(r=>!r.ok).length;
 console.log('RESUMEN',R.length-fails+'/'+R.length,'PASS, errores',errs.length);
 process.exit(fails||errs.length||!accepted?1:0);
})();
