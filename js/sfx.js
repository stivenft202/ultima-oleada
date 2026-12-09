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
sHurt=()=>{try{if(typeof myChar!=='undefined'&&myChar.sex==='F')playAU('mujerHerida'+(1+Math.floor(Math.random()*3)));else playAU('hombreHerido'+(1+Math.floor(Math.random()*2)))}catch(e){}},
sErr=()=>{tn(160,.16,'square',.12,90);tn(110,.2,'square',.1,70)},
sSpit=()=>{tn(300,.15,'sawtooth',.07,120);nz(.1,.15,1200,'highpass')},
sCoin=()=>{tn(988,.07,'square',.1);setTimeout(()=>tn(1319,.3,'square',.1),70)},
sPickup=()=>{playAU('pickupCard')},
sBoom=()=>{nz(.8,.6,900);tn(70,.7,'sine',.7,24)},
sThunder=(v=1)=>{nz(1.6,.35*v,120,undefined,outAmb);tn(55,1.4,'sine',.5*v,28,outAmb)},
sPunchA=()=>{playAU('punch1')},
sPunchB=()=>{playAU('punch2')},
sPunch=()=>{if(Math.random()<.5)sPunchA();else sPunchB()};
/* Grito de dolor/muerte del jugador: uno de los 4 audios, al azar. */
const sScream=()=>{try{if(typeof myChar!=='undefined'&&myChar.sex==='F')playAU('screamFemale'+(1+Math.floor(Math.random()*2)));else playAU('scream'+(1+Math.floor(Math.random()*4)))}catch(e){playAU('scream'+(1+Math.floor(Math.random()*4)))}};
let lastHurtGr=0,lastProxGr=0;
function sGrowlHurt(t){try{if(t===5)return;const n=Date.now();if(n-lastHurtGr<120)return;lastHurtGr=n;playAU('zombieHerido'+(1+Math.floor(Math.random()*2)))}catch(e){}}
function sGrowlProx(t){try{const n=Date.now();if(n-lastProxGr<1600)return;lastProxGr=n;playAU('zombieGrowl'+(t===0?1:t===1?2:t===2?3:4))}catch(e){}}
/* ---------- SONIDOS REALES (SND se genera con base64, ver abajo) ---------- */
/* Arma efectiva para munición y mejoras: con el puño (wi 4) se usa la pistola. */
const upgWi=()=>P&&P.wi===4?0:P.wi;
let AU={},AUp={};
function initAU(){try{if(typeof Audio==='undefined')return;for(const k in SND){AU[k]=[];AUp[k]=0;for(let i=0;i<4;i++){const a=new Audio(SND[k]);a.preload='auto';AU[k].push(a)}}}catch(e){}}
/* v = multiplicador de volumen (1 por defecto; los disparos pasan 0.7).
   El volumen se pone en cada uso porque los elementos del pool se comparten
   entre sonidos. Antes los sonidos reales no respetaban el volumen: ahora
   todos los efectos usan el deslizador de efectos (vol). */
function playAU(k,v){try{const pool=AU[k];if(!pool||!pool.length||mute)return;const a=pool[AUp[k]%pool.length];AUp[k]++;a.volume=vol*(v===undefined?1:v);a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
/* Para todos los sonidos reales en curso (gruñidos, gritos): al morir y
   volver al menú principal no debe seguir oyéndose a los zombis. */
function stopAllAU(){try{for(const k in AU)for(const a of AU[k]){a.pause();a.currentTime=0}}catch(e){}}
function playShot(wi){if(wi===0)playAU('pistolShot',SHOT_VOL);else if(wi===1)playAU('shotgunShot',SHOT_VOL);else if(wi===2)playAU('subShot',SHOT_VOL);else if(wi===3)playAU('rifleShot',SHOT_VOL);else sShot()}
function playReload(wi){if(wi===0)playAU('pistolReload');else if(wi===1)playAU('shotgunReload');else if(wi===2)playAU('subReload');else sRel()}
let noAmmoLast=0;
function playNoAmmo(){try{const now=Date.now();if(now-noAmmoLast<500)return;noAmmoLast=now;playAU('noAmmo')}catch(e){}}
/* Pasos según el suelo bajo el personaje: baldosas (94-97 y superficies duras) o hierba. La hierba elige al azar entre step_grass1.mp3 y step_grass2.mp3. Dirt no se usa por ahora en ningún bioma: tierra, pantano, arena y cueva no suenan. Todos los pasos suenan un 20% más bajos (×0.8). */
let _stepSide=0;
function playStepSound(run){try{if(mute||!P||!M||inCave)return;const tx=Math.floor(P.x/T),ty=Math.floor(P.y/T);const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;if(t===32)return;const fl=(typeof floorAt==='function')?floorAt(tx,ty):0;let kind='grass';
 if(fl>=94&&fl<=97||t===12||t===48||t===49||t===50||t===80||t===82||t===88||t===89||t===91||t===93)kind='tile';
 else if(t===1||t===13||t===41||t===58||t===59||t===60)return;
 else if(typeof groundSoil==='function'){const soil=groundSoil(tx,ty);if(soil==='sand'||soil==='dirt'||soil==='swamp')return;if(soil==='concrete'||soil==='asphalt'||soil==='plaza'||soil==='cracked')kind='tile'}
 _stepSide=1-_stepSide;const key=kind==='tile'?(_stepSide?'stepTile1':'stepTile2'):(Math.random()<.5?'stepGrass1':'stepGrass2');
 const pool=AU[key];if(!pool||!pool.length)return;const a=pool[AUp[key]%pool.length];AUp[key]++;a.volume=Math.min(1,vol*(run?0.75:0.6)*0.8);a.playbackRate=run?1.08:(_stepSide?0.97:1.03);a.currentTime=0;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}}