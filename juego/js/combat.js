/* combat.js — Combate: disparos, daño y oleadas.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
function padEdge(name,val){const e=!!val&&!PD.prev[name];PD.prev[name]=!!val;return e}
function padFocusables(){if(typeof document==='undefined'||!document.querySelectorAll)return[];const out=[];const roots=[];document.querySelectorAll('.ov').forEach(r=>{if(!r.hidden)roots.push(r)});if(typeof discardOpen!=='undefined'&&discardOpen){const d=$('discardPop');if(d&&!d.hidden)roots.push(d)}for(const r of roots){r.querySelectorAll('button,input[type=range],.char-opt').forEach(el=>{if(el.disabled)return;let n=el,vis=true;while(n){if(n.hidden){vis=false;break}n=n.parentElement}if(!vis)return;const rc=el.getBoundingClientRect?el.getBoundingClientRect():null;if(rc&&(rc.width<=0||rc.height<=0))return;out.push(el)})}return out}
function padSetFocus(el){if(PD.focusEl&&PD.focusEl.classList)PD.focusEl.classList.remove('pad-focus');PD.focusEl=el||null;if(el){if(el.classList)el.classList.add('pad-focus');if(el.focus)try{el.focus({preventScroll:true})}catch(e){try{el.focus()}catch(e2){}}if(el.scrollIntoView)try{el.scrollIntoView({block:'nearest'})}catch(e){}}}
function padEnsureFocus(){const list=padFocusables();if(!list.length){padSetFocus(null);return list}if(!PD.focusEl||list.indexOf(PD.focusEl)<0){const pref=['play','btnResume','nextWave','btnSaveGame','btnDeadMenu','timeOk','ctrlTabPc','biomePlaya'];let el=null;for(const id of pref){el=list.find(x=>x.id===id);if(el)break}padSetFocus(el||list[0])}return list}
function padMoveFocus(dx,dy){const list=padEnsureFocus();if(!list.length)return;const cur=PD.focusEl;if(cur&&cur.type==='range'&&dx!==0){const step=dx>0?5:-5;cur.value=Math.max(+cur.min||0,Math.min(+cur.max||100,(+cur.value||0)+step));if(typeof Event!=='undefined')cur.dispatchEvent(new Event('input',{bubbles:true}));else if(cur.oninput)cur.oninput();return}const ci=list.indexOf(cur);if(ci<0){padSetFocus(list[0]);return}const cr=cur.getBoundingClientRect(),cx=cr.left+cr.width/2,cy=cr.top+cr.height/2;let best=null,bs=1e18;for(const el of list){if(el===cur)continue;const r=el.getBoundingClientRect(),ex=r.left+r.width/2,ey=r.top+r.height/2,vx=ex-cx,vy=ey-cy;if(dx>0&&vx<=4)continue;if(dx<0&&vx>=-4)continue;if(dy>0&&vy<=4)continue;if(dy<0&&vy>=-4)continue;const score=Math.abs(dx?vx:vy)+Math.abs(dx?vy:vx)*2.2;if(score<bs){bs=score;best=el}}if(!best){const step=(dx+dy)>0?1:-1;best=list[(ci+step+list.length)%list.length]}padSetFocus(best)}
function padConfirm(){const list=padEnsureFocus();if(!list.length)return;const el=PD.focusEl;if(el&&el.type!=='range'&&el.click)el.click()}
function padBack(){if(typeof discardOpen!=='undefined'&&discardOpen){closeDiscard();return}if(typeof capturing!=='undefined'&&capturing){capturing=null;renderCtrlList();return}if(typeof timePanelOpen!=='undefined'&&timePanelOpen){closeTimePanel(false);return}if(typeof wxWheelOpen!=='undefined'&&wxWheelOpen){closeWxWheel();return}const vis=id=>{const e=$(id);return e&&!e.hidden};if(vis('controls')){$('btnControlsBack').click();return}if(vis('options')){$('btnOptionsBack').click();return}if(vis('help')){$('btnHelpBack').click();return}if(vis('biome')){$('biomeBack').click();return}if(vis('saveConfirm')){$('btnCancelExit').click();return}if(st==='pause'){pause();return}if(st==='dead'){$('btnDeadMenu').click();return}}
function pad(){let g=null;try{const pads=navigator.getGamepads?navigator.getGamepads():[];for(const p of pads)if(p&&p.connected){g=p;break}}catch(e){}if(!g){PD.x=PD.y=PD.rx=PD.ry=PD.fire=PD.run=0;PD.connected=false;PD.prev={};PD.prevRaw=[];if(typeof renderPadStatus==='function')renderPadStatus();return}const was=PD.connected;PD.connected=true;PD.id=g.id||'Mando';if(!was&&typeof renderPadStatus==='function')renderPadStatus();const dz=v=>{v=+v||0;const a=Math.abs(v);return a<.18?0:Math.sign(v)*Math.min(1,(a-.18)/.82)};const ax=i=>typeof g.axes[i]==='number'?g.axes[i]:0;const bv=i=>{const b=g.buttons[i];return b?(b.value||0):0};const b=i=>{const bt=g.buttons[i];return!!bt&&(bt.pressed||bt.value>.35)};
 let lx=dz(ax(0)),ly=dz(ax(1)),rx=dz(ax(2)),ry=dz(ax(3));
 let du=b(12),dd=b(13),dl=b(14),dr=b(15);
 if(!du&&!dd&&!dl&&!dr&&g.axes.length>=8){dl=ax(6)<-.5;dr=ax(6)>.5;du=ax(7)<-.5;dd=ax(7)>.5}
 PD.x=Math.max(-1,Math.min(1,lx+(dr?1:0)-(dl?1:0)));PD.y=Math.max(-1,Math.min(1,ly+(dd?1:0)-(du?1:0)));PD.rx=rx;PD.ry=ry;
 const rawEdges=[];for(let i=0;i<g.buttons.length;i++){const pr=b(i);rawEdges[i]=pr&&!(PD.prevRaw&&PD.prevRaw[i]);if(!PD.prevRaw)PD.prevRaw=[];PD.prevRaw[i]=pr}
 if(typeof capturingPad!=='undefined'&&capturingPad){const ci=rawEdges.findIndex(Boolean);if(ci>=0){const other=Object.keys(PAD_BIND).find(k=>k!==capturingPad&&PAD_BIND[k]===ci);if(other)PAD_BIND[other]=PAD_BIND[capturingPad];PAD_BIND[capturingPad]=ci;savePadKeys();const ck=capturingPad;capturingPad=null;renderCtrlList();const c2=$('ctrlList');if(c2&&c2.querySelectorAll)for(const b2 of c2.querySelectorAll('button'))if(b2.dataset&&b2.dataset.padAction===ck){padSetFocus(b2);break}}return}
 if(typeof window!=='undefined'&&(window.__introActive||Date.now()<(window.__introGuardUntil||0))){if(window.__introActive&&rawEdges.some(Boolean))window.__introEnd(true);return}
 const bd=k=>b(PAD_BIND[k]);
 PD.fire=bd('fire')?1:0;PD.run=(bd('run')||b(10))?1:0;
 const eAction=padEdge('action',bd('action')),eConfirm=padEdge('confirm',bd('confirm')),eBack=padEdge('back',bd('back')),ePause=padEdge('pause',bd('pause')),eReload=padEdge('reload',bd('reload')),eUse=padEdge('use',bd('use')),ePrev=padEdge('prev',bd('prev')),eNext=padEdge('next',bd('next')),eUi=padEdge('ui',bd('ui'));
 const navX=(dr||lx>.55)?1:(dl||lx<-.55)?-1:0,navY=(dd||ly>.55)?1:(du||ly<-.55)?-1:0;
 const any=PD.x||PD.y||PD.rx||PD.ry||PD.fire||PD.run||eAction||eConfirm||eBack||ePause||eReload||eUse||ePrev||eNext||eUi||navX||navY;
 if(any)dev='pad';else if(dev!=='pad'&&PD.focusEl)padSetFocus(null);
 if(st==='play'){
  if(ePause){pause();return}
  if(eAction)tryInteract();
  if(eReload)reload();
  if(eUse)hbUse(sel);
  if(ePrev)hbSelect((sel-1+HB_N)%HB_N);
  if(eNext)hbSelect((sel+1)%HB_N);
  if(eUi&&!(typeof storageWinOpen!=='undefined'&&storageWinOpen))setUiVisible(!uiVisible);
  return;
 }
 if(dev!=='pad')return;
 if(Math.abs(PD.ry)>.05){const sc=!$('controls').hidden?$('ctrlList'):(!$('shop').hidden?document.querySelector('.sh-scroll'):null);if(sc)sc.scrollTop+=PD.ry*16}
 if(!$('controls').hidden&&(ePrev||eNext)){setCtrlTab(ctrlTab==='pc'?'pad':'pc');padSetFocus(ctrlTab==='pad'?$('ctrlTabPad'):$('ctrlTabPc'));return}
 if(ePause){if(st==='pause')pause();else padConfirm();return}
 if(eBack){padBack();return}
 if(eConfirm){padConfirm();return}
 if(navX||navY){const dir=navX+','+navY,now=Date.now();if(dir!==PD.navDir){PD.navDir=dir;PD.navT=now+280;padMoveFocus(navX,navY)}else if(now>=PD.navT){PD.navT=now+150;padMoveFocus(navX,navY)}}else{PD.navDir='';padEnsureFocus()}
}
try{addEventListener('gamepadconnected',e=>{PD.connected=true;PD.id=e.gamepad&&e.gamepad.id?e.gamepad.id:'Mando';dev='pad';toast('Mando conectado');if(typeof renderPadStatus==='function')renderPadStatus()});addEventListener('gamepaddisconnected',()=>{PD.connected=false;PD.x=PD.y=PD.rx=PD.ry=PD.fire=PD.run=0;if(typeof renderPadStatus==='function')renderPadStatus()})}catch(e){}
/* ---------- ACTUALIZAR ---------- */
/* Puño con clic izquierdo: manda la mano que tengo seleccionada.
   Solo pego el puñetazo si la ranura de esa mano está vacía, y lo
   pego con esa mano; si lleva arma o herramienta, el clic usa eso
   y nunca sale un puño. Con una ranura 3+ seleccionada tampoco hay
   puño: el clic conserva la acción de la última mano activa.
   Daño 7 (menos que el hacha de piedra, 11), alcance 36 px + radio,
   enfriamiento 0,42 s. Al aire suena el whoosh punch1 y al golpear
   enemigo el impacto punch2: ya existían en mis assets. */
const PUNCH_DMG=7,PUNCH_RATE=.42,PUNCH_RANGE=36;
function punchHandFree(){
 if(sel>1||hotbar[sel])return -1;
 return sel;
}
function punch(){
 if(!P||P.cd>0||P.rl>0||P.dead)return;
 const hand=punchHandFree();if(hand<0)return;
 P.cd=PUNCH_RATE;P.fl=.06;P._punchT0=performance.now();P._punchHand=hand;P._punchAim=aim;
 let best=null,bd=1e9;
 for(const z of Z){if(z.dead)continue;
  const dx=z.x-P.x,dy=(z.y-12)-(P.y-12),d=Math.hypot(dx,dy);
  if(d<PUNCH_RANGE+ZT[z.t].r){let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<Math.PI/3&&d<bd){bd=d;best=z}}}
 if(!best&&typeof serpPunchHit==='function'&&serpPunchHit())return;
 if(!best&&typeof rataPunchHit==='function'&&rataPunchHit())return;
 if(!best&&typeof aranaPunchHit==='function'&&aranaPunchHit())return;
 if(!best&&typeof crateNearTarget==='function'){const _crate=crateNearTarget();
  if(_crate){hitCrate(_crate[0],_crate[1],PUNCH_DMG,'puno');return}}
 if(!best&&typeof shakeFruit==='function'&&typeof TREE_TILES!=='undefined'&&!inCave){
  /* Clic con los punos sobre un arbol: se sacude igual que con E,
     con ambos punos, y solo si estoy PEGADO al arbol: miro los
     mismos tiles vecinos que la E (1 tile, tambien en diagonal).
     A 2 o 3 tiles no sacudo nada: el puno sale al aire. Cursor
     sobre la copa manda entre los vecinos, o el vecino en el arco
     de apuntado. Con hacha seleccionada no llego aqui: tala. */
  const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9,ct=null,ctd=1e9;
  const mwx=(typeof mx!=='undefined'?mx+camX:NaN),mwy=(typeof my!=='undefined'?my+camY:NaN);
  for(let ty=pty-1;ty<=pty+1;ty++)for(let tx=ptx-1;tx<=ptx+1;tx++){
   if(tx<0||ty<0||tx>=MW||ty>=MH||!TREE_TILES.includes(M[ty][tx]))continue;
   const bx=tx*T+16,by=ty*T+30,dx=bx-P.x,dy=by-P.y,d=Math.hypot(dx,dy);
   if(dev==='kb'&&Math.abs(mwx-bx)<=55&&mwy>=ty*T+32-150&&mwy<=ty*T+36){
    const score=Math.abs(mwx-bx)+d*.25;if(score<ctd){ctd=score;ct=[tx,ty]}continue}
   let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
   if(da<1.4&&d<btd){btd=d;bt=[tx,ty]}}
  const _tgt=ct||bt;
  if(_tgt){shakeFruit(_tgt[0],_tgt[1],true);return}}
 if(best){
  playAU('punch2'); /* impacto */
  best.hp-=PUNCH_DMG;best.f=.1;best.lastW=4;sGrowlHurt(best.t);
  dmgNum(best.x,best.y-12,PUNCH_DMG,best);
  best.kx+=Math.cos(aim)*115;best.ky+=Math.sin(aim)*115;
  sHit(); /* sin particulas tampoco al impactar con el puno */
  if(best.hp<=0){best.dead=1;best.kb={vx:Math.cos(aim)*115,vy:Math.sin(aim)*115}}
  else tryDismemberZombie(best,4,false);
 }else playAU('punch1'); /* puño al aire */
 /* Sin partículas del puño ni al aire ni al impactar: solo quedan
    la animación del brazo, el sonido y el daño. */
}
/* Tala con hacha (2026-12-10): preparación tipo Stardew Valley.
   Al pulsar, el personaje alza el hacha y aguanta la preparación;
   el golpe real (daño, sonido, astillas, temblor del árbol) llega
   230 ms después, justo en el frame de impacto de la animación
   (renderer.js). La cadencia entre impactos se conserva: 0,55 s. */
let _axePending=false;
function axeSwing(){
 if(!P||P.cd>0||P.rl>0||P.dead||_axePending)return;
 _axePending=true;const _rate=(typeof MELEE_RATE!=='undefined'&&MELEE_RATE[activeMeleeId()])||AXE_RATE;P.cd=_rate;P.useT=.52;P.useKind='axe';
 P._axeT0=performance.now();P._axeId=activeMeleeId();
 let retries=0;
 const impact=()=>{
  if(typeof st!=='undefined'&&st==='pause'&&retries++<60){P._axeT0+=120;setTimeout(impact,120);return}
  _axePending=false;
  if(!P||P.dead||st!=='play')return;
  if(activeMeleeId()!==P._axeId)return; /* cambió de mano: se cancela */
  P.cd=0;meleeSwing();P.cd=Math.max(0,((typeof MELEE_RATE!=='undefined'&&MELEE_RATE[P._axeId])||AXE_RATE)-.23);
 };
 setTimeout(impact,230);
}
function shoot(){if(P&&P.caidoT>0&&!P.dead)return; /* caido por explosion: no puedo hacer nada */if(sel<2&&activeHand!==sel){activeHand=sel;syncWeapon()} /* la mano seleccionada manda también si una partida vieja traía sel y activeHand cruzados */
 if(typeof tryDynamiteClickLight==='function'&&tryDynamiteClickLight())return; /* clic sobre dinamita colocada: encenderla si hay fuego en inventario */
 if(typeof tryTorchWallClick==='function'&&tryTorchWallClick())return; /* clic en pared con antorcha en mano: colocación directa */
 if(typeof activeDynamite==='function'&&activeDynamite()){dynamiteClick();return}if(typeof activeGrenade==='function'&&activeGrenade()){grenadeClick();return}if(punchHandFree()>=0){punch();return} /* puño solo con la mano seleccionada vacía */
 if(activeMeleeId()){const _mid=activeMeleeId();if(['hachaPiedra','hachaHierro','hachaAcero','hachaCombate'].includes(_mid) /* hacha de combate: misma animación de tala */){axeSwing();return}meleeSwing();return}if(P.wi===4)return; /* linterna/antorcha/mechero en la mano seleccionada o ranura 3+: sin puño, su uso sigue en su ranura/tecla o colocación */
 const w=WP[P.wi];if(P.cd>0||P.rl>0)return;
 if(w.kind==='flame'){ /* Lanzallamas: cono de fuego desde el cañón, sin bala. */
  if(P.ammo<=0&&!godMode){if(resOf(P.wi)<=0)playNoAmmo();else reload();return}
  if(!godMode)P.ammo--;P.cd=w.rate;P.fl=.06;P.rec=.3;
  const _mz2=(typeof _muzzleW!=='undefined'&&_muzzleW&&_muzzleW.wi===P.wi&&performance.now()-_muzzleW.t<250)?_muzzleW:null;
  const _ox2=_mz2?_mz2.x:P.x+Math.cos(aim)*14,_oy2=_mz2?_mz2.y:P.y-12+Math.sin(aim)*14;
  for(let i=0;i<18;i++){const a2=aim+rr(-.34,.34),d2=rr(15,150);Pa.push({x:_ox2+Math.cos(a2)*d2*.55,y:_oy2+Math.sin(a2)*d2*.55,vx:Math.cos(a2)*rr(70,170),vy:Math.sin(a2)*rr(70,170)-20,l:rr(.3,.55),c:['#e8742c','#ffd166','#ff9a3a','#c0283a'][i%4],s:rr(4,7),k:'f'})}
  for(const z of Z){if(z.dead)continue;const dx=z.x-_ox2,dy=(z.y-12)-_oy2,d=Math.hypot(dx,dy);if(d>155+ZT[z.t].r)continue;let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;if(da>.42)continue;z.hp-=w.dmg;z.f=.1;z.lastW=P.wi;sGrowlHurt(z.t);dmgNum(z.x,z.y-12,w.dmg,z);blood(z.x,z.y-12,0,0,4);if(z.hp<=0){z.dead=1;z.kb={vx:Math.cos(aim)*60,vy:Math.sin(aim)*60}}else igniteZombie(z,22)}
  for(let s2=1;s2<=5;s2++){const wx2=Math.floor((_ox2+Math.cos(aim)*s2*30)/T),wy2=Math.floor((_oy2+Math.sin(aim)*s2*30)/T);const tt2=M[wy2]&&M[wy2][wx2];if(tt2===90||tt2===92){damageWall(wx2,wy2,3,'fuego',true);if(wallMatAt(wx2,wy2)==='madera'&&Math.random()<.3)igniteWall(wx2,wy2)}}
  playShot(P.wi);shake=Math.max(shake,2);if(!P.ammo&&!godMode)reload();return}
 if(P.ammo<=0&&!godMode){if(P.wi===11){playNoAmmo();toast(resOf(P.wi)>0?'RECARGA CON R':'SIN COHETES')} /* lanzacohetes: un disparo y recarga manual con R, no automática  */else if(resOf(P.wi)<=0)playNoAmmo();else reload();return}
 if(!godMode)P.ammo--;P.cd=w.rate;
 const _mz=(typeof _muzzleW!=='undefined'&&_muzzleW&&_muzzleW.wi===P.wi&&performance.now()-_muzzleW.t<250)?_muzzleW:null;
 const _ox=_mz?_mz.x:P.x+Math.cos(aim)*14,_oy=_mz?_mz.y:P.y-12+Math.sin(aim)*14;
 for(let k=0;k<w.pel;k++){const a=aim+rr(-w.spread,w.spread),c=Math.cos(a),s=Math.sin(a);const off=w.pel===2?(k===0?-2.5:2.5):0;
  Bu.push({x:_ox-s*off,y:_oy+c*off,vx:c*w.spd,vy:s*w.spd,l:.8,dmg:effDmg(P.wi),pierce:w.pierce||0,hit:[],w:P.wi,boom:w.boom||0,ignite:w.ignite||0});}
 P.fl=.06;P.rec=[.45,1,.3,.8][P.wi]||.4;shake=w.pel>1?5:3;playShot(P.wi);
 Pa.push({x:P.x,y:P.y-12,vx:-Math.sin(aim)*50+rr(-20,20),vy:Math.cos(aim)*50,l:.4,c:'#d9b13b',s:2});Pa.push({x:P.x+Math.cos(aim+1.57)*6,y:P.y-12+Math.sin(aim+1.57)*6,vx:Math.cos(aim+1.57)*60+rr(-20,20),vy:Math.sin(aim+1.57)*60+30,l:.45,c:'#d9b13b',s:1,k:'c'});if(!P.ammo&&!godMode&&P.wi!==11)reload()} /* el lanzacohetes no recarga solo al disparar: espera la R  */