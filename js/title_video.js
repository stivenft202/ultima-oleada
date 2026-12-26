// Cuido mi video de pantalla principal: lo reproduzco solo mientras
// mi menú principal está visible y lo pauso al salir de él, para no
// gastar recursos detrás del juego. Mi bucle ya trae el fundido
// cruzado entre el final y el principio, así que aquí solo lo dejo
// en loop nativo sin tocar sus tiempos.
// Mi música island title screen en ogg suena en bucle por mis
// menús previos a jugar: principal, modo, controles, opciones y
// cargar. Al pasar a mi creador dentro de la islita la paro, porque
// ahí ya estoy en mi mundo; si regreso a mi menú, vuelve a sonar.
// Mi pop suave real suena una vez cada que cambio de opción con
// cursor, teclado o mando, sin repetirse por el mismo elemento.
// Lanzo cada pop en su propia copia para que un desplazamiento
// rápido no reinicie ni se coma el sonido anterior. En mi pausa
// reviso todo el tramo que recorrió mi cursor entre dos eventos,
// así ninguna opción que toque se queda sin sonar por pasar rápido.
(function(){
  const video=document.getElementById('titleVideo');
  const menu=document.getElementById('menu');
  if(!video||!menu)return;
  video.muted=true;
  const music=new Audio('assets/audio/music/island-title-screen.ogg');
  music.loop=true;
  music.preload='auto';music.load();
  try{menuMusic=music;}catch(e){}
  const pop=new Audio('assets/audio/sounds/pop_menu.ogg');
  pop.preload='auto';pop.load();
  /* Dejo copias del pop ya cargadas: clonar en el momento del
     hover obligaba a cargar el ogg otra vez y el bubble tardaba
     en sonar las primeras veces. */
  const popPool=Array.from({length:8},()=>{const a=new Audio('assets/audio/sounds/pop_menu.ogg');a.preload='auto';a.load();return a;});
  let popPoolI=0;
  let popCount=0,lastPopEl=null,started=false,lastPopVolume=0,lastPopId='';
  const syncVol=()=>{try{music.volume=Math.max(0,Math.min(1,(typeof volMusic==='number'?volMusic:.9)*.8));}catch(e){music.volume=.72;}};
  syncVol();
  const visibleEl=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none';
  const menuRoots=['menu','biome','controls','options','survSave','charCreate']
    .map(id=>document.getElementById(id)).filter(Boolean);
  const pauseRoot=document.getElementById('pause');
  const popRoots=pauseRoot?menuRoots.concat(pauseRoot):menuRoots;
  const inMenus=()=>menuRoots.some(visibleEl);
  const inPopMenus=()=>popRoots.some(visibleEl);
  const creator=document.getElementById('charCreate');
  const inIslandCreator=()=>visibleEl(creator)&&creator.classList.contains('in-game');
  const musicAllowed=()=>inMenus()&&!inIslandCreator();
  const playMusic=()=>{if(started||!musicAllowed()||document.hidden)return;syncVol();const p=music.play();if(p&&p.catch)p.catch(()=>{});};
  const sync=()=>{
    if(visibleEl(menu))started=false;
    if(typeof st!=='undefined'&&st==='play')started=true;
    if(visibleEl(menu)&&!document.hidden){const p=video.play();if(p&&p.catch)p.catch(()=>{});}
    else video.pause();
    if(started||!musicAllowed()||document.hidden)music.pause();
    else playMusic();
  };
  const observer=new MutationObserver(sync);
  menuRoots.forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['hidden','style','class']}));
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('pointerdown',playMusic);
  document.addEventListener('keydown',playMusic);
  const slider=document.getElementById('volMusicSlider');
  if(slider)slider.addEventListener('input',syncVol);
  video.addEventListener('canplay',sync);
  music.addEventListener('canplay',sync);
  music.addEventListener('canplaythrough',sync);
  setInterval(sync,250);

  const popFor=el=>{
    if(!el||el===lastPopEl||el.disabled||!inPopMenus())return;
    if(!popRoots.some(root=>root.contains(el)))return;
    lastPopEl=el;
    lastPopId=el.id||el.textContent.trim();
    try{
      if(typeof mute!=='undefined'&&mute)return;
      const copia=popPool[popPoolI++%popPool.length];copia.currentTime=0;
      copia.volume=Math.max(0,Math.min(1,(typeof vol==='number'?vol:.8)*.8));
      lastPopVolume=copia.volume;
      const p=copia.play();
      if(p&&p.catch)p.catch(()=>{});
      popCount++;
    }catch(e){}
  };
  const optionFromEvent=e=>{
    const t=e.target;
    return t&&t.closest?t.closest('button,.mode-opt,.surv-slot'):null;
  };
  document.addEventListener('mouseover',e=>{
    if(pauseRoot&&visibleEl(pauseRoot)&&!e.__padCursor)return;
    const el=optionFromEvent(e);
    if(el)popFor(el);
    else lastPopEl=null;
  },true);
  let lastPointer=null;
  const segmentRectT=(x0,y0,x1,y1,r)=>{
    let t0=0,t1=1;
    const dx=x1-x0,dy=y1-y0;
    const clip=(p,q)=>{
      if(p===0)return q>=0;
      const t=q/p;
      if(p<0){if(t>t1)return false;if(t>t0)t0=t;}
      else{if(t<t0)return false;if(t<t1)t1=t;}
      return true;
    };
    return clip(-dx,x0-r.left)&&clip(dx,r.right-x0)&&clip(-dy,y0-r.top)&&clip(dy,r.bottom-y0)?t0:null;
  };
  document.addEventListener('pointermove',e=>{
    if(!pauseRoot||!visibleEl(pauseRoot)){lastPointer=null;return;}
    const x=e.clientX,y=e.clientY;
    if(!lastPointer){
      const current=document.elementFromPoint(x,y);
      const currentOption=current&&current.closest?current.closest('button'):null;
      if(currentOption&&pauseRoot.contains(currentOption))popFor(currentOption);
    }else{
      const touched=[];
      pauseRoot.querySelectorAll('button').forEach(el=>{
        if(el.disabled||!visibleEl(el))return;
        const t=segmentRectT(lastPointer.x,lastPointer.y,x,y,el.getBoundingClientRect());
        if(t!==null)touched.push({el,t});
      });
      touched.sort((a,b)=>a.t-b.t).forEach(({el})=>popFor(el));
      const current=document.elementFromPoint(x,y);
      const currentOption=current&&current.closest?current.closest('button'):null;
      if(!currentOption||!pauseRoot.contains(currentOption))lastPopEl=null;
    }
    lastPointer={x,y};
  },true);
  document.addEventListener('focusin',e=>popFor(optionFromEvent(e)),true);

  sync();
  window.__titleVideo={video,sync};
  window.__titleMusic=music;
  window.__titlePop={audio:pop,get count(){return popCount;},get volume(){return lastPopVolume;},get lastId(){return lastPopId;}};
})();
