/* sfx.js — Efectos de sonido sintetizados y de ambiente.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Los disparos suenan un 30% más bajos que el resto de efectos (SHOT_VOL):
   el volumen del deslizador de efectos se aplica encima (vol * SHOT_VOL). */
const SHOT_VOL=0.7;
const sShot=()=>{nz(.2,.5*SHOT_VOL,2800);nz(.05,.3*SHOT_VOL,6000,'highpass');tn(150,.18,'sine',.55*SHOT_VOL,35)},
sRel=()=>{tn(1700,.03,'square',.05);setTimeout(()=>nz(.06,.12,1500,'highpass'),450);setTimeout(()=>{tn(900,.04,'square',.06);nz(.05,.15,800)},850)},
sHit=()=>{nz(.1,.3,500);tn(90,.12,'sine',.35,40)},
sDie=()=>{nz(.2,.25,600);tn(90,.3,'sawtooth',.1,40)},
sScr=()=>{tn(520,.4,'sawtooth',.05,980);tn(540,.4,'square',.03,1000)},
sGr=t=>{if(t===1)tn(300,.4,'sawtooth',.04,200);else if(t===2){tn(55,.8,'sine',.14,38);nz(.4,.08,300)}else{tn(70,.9,'sawtooth',.05,46);tn(74,.9,'sawtooth',.04,50)}},
sHurt=(v)=>{try{if(typeof myChar!=='undefined'&&myChar.sex==='F')playAU('mujerHerida'+(1+Math.floor(Math.random()*3)),v);else playAU('hombreHerido'+(1+Math.floor(Math.random()*2)),v)}catch(e){}},
sErr=()=>{tn(160,.16,'square',.12,90);tn(110,.2,'square',.1,70)},
sSpit=()=>{tn(300,.15,'sawtooth',.07,120);nz(.1,.15,1200,'highpass')},
sCoin=()=>{tn(988,.07,'square',.1);setTimeout(()=>tn(1319,.3,'square',.1),70)},
sPickup=(id)=>{/* Sonidos de recogida que preparé (2026-12-13): arma, munición
   o equipo (linterna, antorcha, mechero, chaleco, botas) = weapon_pickup;
   dinero = money; el resto de ítems del suelo = item_pickup1. Sin id
   (acciones de interfaz: colocar, desmontar, fabricar) sigue el de antes. */
  if(id==='money'||id==='dinero'){sMoney();return}
  if(id&&typeof isWeaponId==='function'&&(isWeaponId(id)||isMeleeId(id)||['lamp','antorcha','mechero','arm','boots','ammo','balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas'].includes(id))){playAU('weapon_pickup');return}
  if(id){playAU('item_pickup1');return}
  playAU('pickupCard')},
sBoom=()=>{nz(.8,.6,900);tn(70,.7,'sine',.7,24)},
sThunder=(v=1)=>{nz(1.6,.35*v,120,undefined,outAmb);tn(55,1.4,'sine',.5*v,28,outAmb)},
sPunchA=()=>{playAU('punch1')},
sPunchB=()=>{playAU('punch2')},
sPunch=()=>{if(Math.random()<.5)sPunchA();else sPunchB()};
/* Pico de minero (2026-12-11): uno de los 3 audios MINAR que preparé, al
   azar, en cada golpe con impacto; si el audio no cargó, cae al golpe
   sintético de siempre para no quedarse en silencio. */
/* Equiparse cualquier arma o equipo (pick_item1) y obtener dinero
   (money, con freno de 350 ms para que matar varios zombis seguidos
   no lo repita como metralleta). */
function sEquip(){try{playAU('pick_item1')}catch(e){}}
/* Al guardar suena mi sonidito alegre: arpegio mayor suave de unas
   2,4 s, sin archivo nuevo y respetando mi volumen de efectos. */
function sSaveHappy(){try{if(typeof ac==='function')ac();const notas=[523.25,659.25,783.99,1046.5,783.99,1046.5,1318.5];notas.forEach((f,i)=>setTimeout(()=>{tn(f,i===notas.length-1?1.1:.42,'triangle',.16);tn(f*2,i===notas.length-1?.9:.3,'sine',.045)},i*190))}catch(e){}}
let _lastMoneySnd=0;
function sMoney(){const n=Date.now();if(n-_lastMoneySnd<350)return;_lastMoneySnd=n;try{playAU('money')}catch(e){}}
/* Mordedura al contacto cuerpo a cuerpo: solo zombis que golpean de
   cerca (normal 0, corredor 1 y tanque 3); nada de jefe (5),
   escupidor (4), explosivo (6) ni hinchado (2). Sorteo: 50 % suena
   una de las dos mordeduras al azar y 50 % no suena, para que se oiga
   el personaje herido. Anti-abuso: enfriamiento global de 1,9 s entre
   mordeduras, así con una manada atacando suena una sola vez por
   ventana y nunca dos a la vez (el archivo más largo dura 1,86 s).
   Devuelvo true si sonó, para atenuar el herido a 45 % y que no se
   tapen. */
let _lastBiteSnd=0;
const biteStats={played:0,zombieBite1:0,zombieBite2:0,sinMordedura:0,enfriamiento:0,excluidos:0};
function sZombieBite(z){try{
 if(!z||(z.t!==0&&z.t!==1&&z.t!==3)){biteStats.excluidos++;return false}
 const n=Date.now();
 if(n-_lastBiteSnd<1900){biteStats.enfriamiento++;return false}
 if(Math.random()>=.5){biteStats.sinMordedura++;return false}
 _lastBiteSnd=n;
 const k=Math.random()<.5?'zombieBite1':'zombieBite2';
 biteStats.played++;biteStats[k]++;
 playAU(k,.9);
 return true;
}catch(e){return false}}
function playMinarSound(){try{const k='minar'+(1+Math.floor(Math.random()*3));if(typeof SND!=='undefined'&&SND[k]){playAU(k);return}}catch(e){}sHit()}
/* Grito de dolor/muerte del jugador: uno de los 4 audios, al azar. */
const sScream=()=>{try{if(typeof myChar!=='undefined'&&myChar.sex==='F')playAU('screamFemale'+(1+Math.floor(Math.random()*2)));else playAU('scream'+(1+Math.floor(Math.random()*4)))}catch(e){playAU('scream'+(1+Math.floor(Math.random()*4)))}};
let lastHurtGr=0,lastProxGr=0;
function sGrowlHurt(t){try{if(t===5)return;const n=Date.now();if(n-lastHurtGr<120)return;lastHurtGr=n;playAU('zombieHerido'+(1+Math.floor(Math.random()*2)))}catch(e){}}
function sGrowlProx(t){try{const n=Date.now();if(n-lastProxGr<1600)return;lastProxGr=n;playAU('zombieGrowl'+(t===0?1:t===1?2:t===2?3:4))}catch(e){}}
/* ---------- SONIDOS REALES (SND se genera con base64, ver abajo) ---------- */
/* Arma efectiva para munición y mejoras: con el puño (wi 4) se usa la pistola. */
const upgWi=()=>P&&P.wi===4?0:P.wi;
let AU={},AUp={};
/* Audio perezoso (arreglo 2026-12-13): antes initAU creaba 4 copias de
   CADA sonido (~90 sonidos = ~360 elementos) con preload='auto' y todos
   competían por cargar a la vez; el clic del menú quedaba al final de
   la cola y los primeros clics no sonaban. Ahora solo el clic (y el
   pickup) se precargan de verdad al arrancar; el resto de pools se
   crean al primer uso de cada sonido (preload='none' hasta entonces),
   así el primer clic ya suena y la carga inicial es mucho más ligera. */
function auPool(k){if(!AU[k]){AU[k]=[];AUp[k]=0;for(let i=0;i<4;i++){const a=new Audio(SND[k]);a.preload='none';AU[k].push(a)}}return AU[k]}
function initAU(){try{if(typeof Audio==='undefined')return;for(const k of['click','pickupCard','minar1','minar2','minar3','pick_item1','weapon_pickup','item_pickup1','money']){if(!SND[k])continue;AU[k]=[];AUp[k]=0;for(let i=0;i<4;i++){const a=new Audio(SND[k]);a.preload='auto';try{a.load()}catch(e){}AU[k].push(a)}}
 /* Desbloqueo al primer gesto: reanuda el AudioContext sintetizado y
    «ceba» el clic para que el primer botón ya suene. */
 const unlock=()=>{try{if(typeof ac==='function'){const c=ac();if(c&&c.resume)c.resume()}}catch(e){}try{const a=AU.click&&AU.click[0];if(a&&a.readyState<2)a.load()}catch(e){}};
 addEventListener('pointerdown',unlock,{once:true});addEventListener('keydown',unlock,{once:true});
}catch(e){}}
/* v = multiplicador de volumen (1 por defecto; los disparos pasan 0.7).
   El volumen se pone en cada uso porque los elementos del pool se comparten
   entre sonidos. Antes los sonidos reales no respetaban el volumen: ahora
   todos los efectos usan el deslizador de efectos (vol). */
function playAU(k,v){try{if(mute||!SND[k])return;const pool=auPool(k);if(!pool.length)return;const a=pool[AUp[k]%pool.length];AUp[k]++;a.volume=vol*(v===undefined?1:v);a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
/* Para todos los sonidos reales en curso (gruñidos, gritos): al morir y
   volver al menú principal no debe seguir oyéndose a los zombis. */
function stopAllAU(){try{for(const k in AU)for(const a of AU[k]){a.pause();a.currentTime=0}flameStopNow();burnStopNow()}catch(e){}}
/* ---------- BUCLE DEL LANZALLAMAS (2026-12-11) ---------- */
/* Antes el lanzallamas re-lanzaba dos archivos largos (encendido 2,3 s,
   llama 3 s) con limitadores de 0,9 s / 0,45 s: al soltar el clic el
   último seguía sonando hasta 3 s. Ahora hay un bucle real:
   lanzallamas_loop.ogg (1,85 s, zona estable de la llama con crossfade
   en la costura, sin clics) en un elemento dedicado con loop=true.
   Al empezar el chorro suena el encendido recortado (0,4 s) y el bucle
   entra con fundido; mientras se mantiene el clic, playShot() marca
   P.flameTickT en cada tick de llama (cada 0,12 s) y el watchdog de
   update.js lo para con un fundido corto cuando el tick se enfría. */
let flameLoopEl=null,flameFadeT=null,flameFadeTo=null;
function flameLoopVol(){try{return Math.min(1,vol*(SHOT_VOL*.8))}catch(e){return .5}}
/* Fundido de volumen en pasos de 15 ms. Si ya hay un fundido hacia el
   MISMO destino en curso, no se reinicia: el watchdog llama a
   flameStopLoop() cada frame y reiniciarlo cada vez haría que el
   fundido no terminara nunca (el bucle se quedaba sonando a volumen
   casi cero sin llegar a pausarse). */
function _flameFade(to,ms){try{if(flameFadeT&&flameFadeTo===to)return;if(flameFadeT){clearInterval(flameFadeT);flameFadeT=null}flameFadeTo=to;if(!flameLoopEl){flameFadeTo=null;return}const from=flameLoopEl.volume,steps=Math.max(1,Math.round(ms/15));let i=0;flameFadeT=setInterval(()=>{i++;const k=i/steps;if(flameLoopEl)flameLoopEl.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(i>=steps){clearInterval(flameFadeT);flameFadeT=null;flameFadeTo=null;if(to===0&&flameLoopEl){flameLoopEl.pause();flameLoopEl.currentTime=0}}},15)}catch(e){}}
function flameStartLoop(){try{if(typeof mute!=='undefined'&&mute)return;if(typeof SND==='undefined'||!SND.lanzallamas_loop)return;if(!flameLoopEl){flameLoopEl=new Audio(SND.lanzallamas_loop);flameLoopEl.loop=true;flameLoopEl.preload='auto'}if(!flameLoopEl.paused)return;playAU('lanzallamas_encendido',SHOT_VOL);flameLoopEl.volume=0;flameLoopEl.currentTime=0;const p=flameLoopEl.play();if(p&&p.catch)p.catch(()=>{});_flameFade(flameLoopVol(),150)}catch(e){}}
/* Parada con fundido corto (70 ms): un corte seco del ruido podría
   sonar como un clic. Si ya está parado, no hace nada. */
function flameStopLoop(){try{if(!flameLoopEl||flameLoopEl.paused)return;_flameFade(0,70)}catch(e){}}
/* Parada inmediata, sin fundido: para stopAllAU (muerte / menú). */
function flameStopNow(){try{if(flameFadeT){clearInterval(flameFadeT);flameFadeT=null;flameFadeTo=null}if(flameLoopEl){flameLoopEl.pause();flameLoopEl.currentTime=0}}catch(e){}}
/* Cada frame (update.js): si el bucle suena y hace >200 ms que no hay
   tick de llama (se soltó el clic, se acabó la munición, se recarga o
   se cambió de arma), se para. También sigue el deslizador de volumen
   y el silencio (mute) sin pelear con los fundidos en curso. */
function flameWatchdog(){try{if(!flameLoopEl||flameLoopEl.paused)return;if(typeof mute!=='undefined'&&mute){flameStopLoop();return}const last=(typeof P!=='undefined'&&P)?(P.flameTickT||0):0;if(performance.now()-last>200)flameStopLoop();else if(!flameFadeT)flameLoopEl.volume=flameLoopVol()}catch(e){}}
/* ---------- BUCLE DE ZOMBI ARDIENDO (2026-12-11) ----------
   Mientras uno o más zombis estén ardiendo suena UN SOLO bucle continuo
   de fuego crepitando: no hay un sonido por zombi. Se reutiliza
   lanzallamas_llama.ogg, grabación real CC0 de Nox_Sound en Freesound
   (ver FUENTES_Y_LICENCIAS_ARMAS_NUEVAS.txt, n.º 17), ya en el juego y
   con fundidos en los extremos para loopear sin clics; es un archivo
   distinto del bucle del chorro (lanzallamas_loop.ogg), así que si el
   jugador dispara el lanzallamas mientras un zombi arde suenan los dos
   sin pelearse por el mismo elemento. burnLoopTick() se llama cada
   frame desde update.js (después del bucle de zombis): empieza con el
   primer zombi que arde y se apaga con fundido cuando ya no queda
   ninguno (muerto, apagado por mutilación o quemadura terminada). En
   pausa/menú lo para main.js, igual que el bucle del lanzallamas. */
let burnLoopEl=null,burnFadeT=null,burnFadeTo=null;
function burnLoopVol(){try{return Math.min(1,vol*.5)}catch(e){return .4}}
function _burnFade(to,ms){try{if(burnFadeT&&burnFadeTo===to)return;if(burnFadeT){clearInterval(burnFadeT);burnFadeT=null}burnFadeTo=to;if(!burnLoopEl){burnFadeTo=null;return}const from=burnLoopEl.volume,steps=Math.max(1,Math.round(ms/15));let i=0;burnFadeT=setInterval(()=>{i++;const k=i/steps;if(burnLoopEl)burnLoopEl.volume=Math.max(0,Math.min(1,from+(to-from)*k));if(i>=steps){clearInterval(burnFadeT);burnFadeT=null;burnFadeTo=null;if(to===0&&burnLoopEl){burnLoopEl.pause();burnLoopEl.currentTime=0}}},15)}catch(e){}}
function burnStartLoop(){try{if(typeof mute!=='undefined'&&mute)return;if(typeof SND==='undefined'||!SND.lanzallamas_llama)return;if(!burnLoopEl){burnLoopEl=new Audio(SND.lanzallamas_llama);burnLoopEl.loop=true;burnLoopEl.preload='auto'}if(!burnLoopEl.paused)return;burnLoopEl.volume=0;burnLoopEl.currentTime=0;const p=burnLoopEl.play();if(p&&p.catch)p.catch(()=>{});_burnFade(burnLoopVol(),200)}catch(e){}}
function burnStopLoop(){try{if(!burnLoopEl||burnLoopEl.paused)return;_burnFade(0,120)}catch(e){}}
function burnStopNow(){try{if(burnFadeT){clearInterval(burnFadeT);burnFadeT=null;burnFadeTo=null}if(burnLoopEl){burnLoopEl.pause();burnLoopEl.currentTime=0}}catch(e){}}
function burnLoopTick(){try{if(typeof Z==='undefined')return;let n=0;for(const z of Z)if(!z.dead&&z.burnT>0)n++;if(typeof wallBurn!=='undefined')n+=wallBurn.length; /* muros ardiendo: mismo bucle, sin duplicar */
 if(n===0){burnStopLoop();return}
 if(typeof mute!=='undefined'&&mute){burnStopLoop();return}
 if(!burnLoopEl||burnLoopEl.paused)burnStartLoop();
 else if(!burnFadeT)burnLoopEl.volume=burnLoopVol()}catch(e){}}
/* Estado del bucle para verificación (no es parte del juego): cuántos
   zombis arden, si el bucle suena y si usa el archivo de llama. */
function burnLoopState(){try{return{playing:!!(burnLoopEl&&!burnLoopEl.paused),volume:burnLoopEl?+burnLoopEl.volume.toFixed(3):0,count:typeof Z==='undefined'?0:Z.filter(z=>!z.dead&&z.burnT>0).length,walls:typeof wallBurn==='undefined'?0:wallBurn.length,sameFile:!!(burnLoopEl&&typeof SND!=='undefined'&&burnLoopEl.src===SND.lanzallamas_llama)}}catch(e){return{playing:false,volume:0,count:0,sameFile:false}}}
/* Sonidos reales de las armas nuevas (2026-12-11, Freesound): cada arma
   usa su propio archivo (ver WP[].snd). La ametralladora usa el mismo
   método que el subfusil: un sonido corto por bala (el archivo recortado
   dura 0,10 s, igual que subShot dura 0,18 s), así el sonido dura
   exactamente lo que dura la ráfaga. El lanzallamas usa el bucle
   (ver flameStartLoop/flameWatchdog). */
function playShot(wi){const w=typeof WP!=='undefined'?WP[wi]:null;const snd=w&&w.snd;
 if(snd==='flame'){try{if(typeof P!=='undefined'&&P)P.flameTickT=performance.now()}catch(e){}flameStartLoop();return}
 if(snd==='rocket'){playAU('lanzacohetes_lanzamiento',SHOT_VOL);return}
 if(snd&&typeof SND!=='undefined'&&SND[snd]){playAU(snd,SHOT_VOL);return}
 if(wi===0)playAU('pistolShot',SHOT_VOL);else if(wi===1)playAU('shotgunShot',SHOT_VOL);else if(wi===2)playAU('subShot',SHOT_VOL);else if(wi===3)playAU('rifleShot',SHOT_VOL);else sShot()} /* rifle = rifle-shot.ogg, sonido propio (2026-12-12; la recarga sí es la de la escopeta) */
function playReload(wi){const _rs={5:'revolver_recarga',6:'fusil_caza_recarga',7:'ametralladora_recarga',9:'escopeta_recortada_recarga',10:'lanzallamas_recarga',11:'lanzacohetes_recarga',12:'ballesta_recarga'}; /* lanzallamas: su recarga propia de 2 s  */if(_rs[wi]){playAU(_rs[wi]);return}if(wi===0)playAU('pistolReload');else if(wi===1||wi===3)playAU('shotgunReload');else if(wi===2)playAU('subReload');else sRel()} /* recarga del rifle = la de la escopeta, mismo archivo shotgunReload.ogg (2026-12-12; antes caía al sonido sintético sRel) */
/* Bate contra animal: alterno al azar entre mis dos sonidos
   bate_hit_animal1 y bate_hit_animal2. Contra zombi sigue el de
   siempre y al aire los de balanceo. */
function playBateAnimal(){playAU(Math.random()<.5?'bate_hit_animal1':'bate_hit_animal2')}
function playMeleeSnd(id){const _m={machete:'machete_corte',katana:'katana_corte',cuchilloCaza:'cuchillo_caza',cuchilloPiedra:'cuchillo_caza',hachaCombate:'hacha_golpe'};if(id==='bate'){/* Balanceo en el aire: alterna al azar entre Aire 2 y Aire 3 (qubodup, CC0). El hit NO suena aquí: meleeSwing ya sabe si golpea y solo llama esto cuando NO impacta; si impacta suena bate_hit_enemigo1 en su lugar (2026-12-17). */playAU(Math.random()<.5?'bate_aire2':'bate_aire3');return}if(_m[id])playAU(_m[id])}
let noAmmoLast=0;
function playNoAmmo(){try{const now=Date.now();if(now-noAmmoLast<500)return;noAmmoLast=now;playAU('noAmmo')}catch(e){}}
/* Pasos según el suelo bajo el personaje: baldosas (94-97 y superficies duras) o hierba. La hierba elige al azar entre step_grass1.ogg y step_grass2.ogg. Dirt no se usa por ahora en ningún bioma: tierra, pantano, arena y cueva no suenan. Todos los pasos suenan un 20% más bajos (×0.8). */
let _stepSide=0;
function playStepSound(run){try{if(mute||!P||!M||inCave)return;const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;if(t===32)return;const fl=(typeof floorAt==='function')?floorAt(tx,ty):0;let kind='grass';
 if(fl>=94&&fl<=97||t===12||t===48||t===49||t===50||t===80||t===82||t===88||t===89||t===91||t===93)kind='tile';
 else if(t===1||t===13||t===41||t===58||t===59||t===60)return;
 else if(typeof groundSoil==='function'){const soil=groundSoil(tx,ty);if(soil==='sand'||soil==='dirt'||soil==='swamp')return;if(soil==='concrete'||soil==='asphalt'||soil==='plaza'||soil==='cracked')kind='tile'}
 _stepSide=1-_stepSide;const key=kind==='tile'?(_stepSide?'stepTile1':'stepTile2'):(Math.random()<.5?'stepGrass1':'stepGrass2');
 const pool=auPool(key);if(!pool||!pool.length)return;const a=pool[AUp[key]%pool.length];AUp[key]++;a.volume=Math.min(1,vol*(run?0.75:0.6)*0.8);a.playbackRate=run?1.08:(_stepSide?0.97:1.03);a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}