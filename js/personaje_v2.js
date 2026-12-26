/* personaje_v2.js — Mi unico personaje.
   Es el script de personaje que carga el juego: cuerpo hibrido
   (fillRect en lo recto, curvas en lo curvo), manos con deditos,
   pelo, armas en las manos con los mismos agarres, retrato,
   muerto y durmiendo. Tambien dibujo los zombis con la misma
   figura y las mismas fases de siempre. Mi apariencia es fija:
   hombre, cabello negro corto, piel blanca, camisa verde, blue
   jean y botas marrones; ninguna partida vieja la cambia. */
(function(){
'use strict';
const KS_V2=0.75,OUT_V2='#241708';
/* Mi cuerpo estrecho aprobado: torso, brazos y piernas al 72 %
   horizontal y mi cabeza igual, para que las armaduras (que
   conservan su ancho) me encajen. Solo de frente/espaldas: mi
   perfil ya es estrecho de por si. Los zombis no se estrechan. */
let _estV2=1;
const FIJO_V2={sex:'M',skin:'#f0c8a0',hairStyle:0,hair:'#141414',eyes:'#3a2a1c',shirtStyle:0,shirt:'#5a6b4a',pants:'#2f3e56',bottomStyle:0,shoes:'#4a2f16',beard:false,glasses:false};
function tonoV2(hex,f){const n=parseInt(hex.slice(1),16);let r=(n>>16)&255,g=(n>>8)&255,b=n&255;
 if(f>0){r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}else{r*=1+f;g*=1+f;b*=1+f}
 return 'rgb('+(r|0)+','+(g|0)+','+(b|0)+')'}
function sombraV2(c,cx,gy,s){c.fillStyle='rgba(0,0,0,.20)';c.beginPath();
 c.ellipse(cx,gy-1*s,8.5*s,2.4*s,0,0,6.3);c.fill();
 c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.ellipse(cx,gy-1*s,6*s,1.7*s,0,0,6.3);c.fill()}
function RV2(x,y,w,h,col){X.fillStyle=col;X.fillRect(x,y,w,h)}
/* punto local -> pixel, con el mismo estrechamiento e inclinacion */
function PV2(cx,gy,s,TX,x,y){return [cx+TX(x,y)*s*KS_V2,gy+y*s*KS_V2]}
function formaV2(c,pts,col,stroke){c.beginPath();pts();c.fillStyle=col;c.fill();
 if(stroke!==false){c.strokeStyle=OUT_V2;c.lineWidth=.34;c.stroke()}}
/* segmento recto rotado segun el hueso, con contorno y franja de
   luz: mangas y brazos rectos entre los mismos extremos de siempre */
function brazoV2(c,cx,gy,s,TX,x1,y1,x2,y2,w,col,colL){
 const [ax,ay]=PV2(cx,gy,s,TX,x1,y1),[bx,by]=PV2(cx,gy,s,TX,x2,y2);
 const k=s*KS_V2,len=Math.hypot(bx-ax,by-ay)/k;
 w*=(y1>-27.2||y2>-27.2)?_estV2:1; /* mi brazo se estrecha con mi cuerpo; las cejas no */
 c.save();c.translate(ax,ay);c.rotate(Math.atan2(by-ay,bx-ax));c.scale(k,k);
 c.fillStyle=OUT_V2;c.fillRect(-.35,-w/2-.35,len+.7,w+.7);
 c.fillStyle=col;c.fillRect(0,-w/2,len,w);
 if(colL){c.fillStyle=colL;c.fillRect(0,-w/2,len,w*.34)}
 c.restore()}
/* hombro-manga: nace del torso con pendiente y baja hasta la
   manga del brazo como una sola pieza, sin disco suelto encima */
function hombroV2(c,cx,gy,s,TX,sg,ox,oy,col,colL,colD,sq,lean,perfil){
 const [px,py]=PV2(cx,gy,s,TX,ox,oy),k=s*KS_V2;
 c.save();c.transform(k*(sq||1),0,-(lean||0)*.055*k,k,px,py);c.lineCap='round';
 if(perfil){/* de perfil la manga va centrada sobre el torso
    estrecho, no pegada al borde delantero como brazo de frente */
  formaV2(c,()=>{c.moveTo(sg*-3.4,-26.6);
   c.quadraticCurveTo(sg*.4,-27.2,sg*3.2,-25.9);
   c.quadraticCurveTo(sg*4.1,-25.4,sg*4.0,-23.9);
   c.lineTo(sg*3.9,-21.4);c.lineTo(sg*-1.6,-21.4);
   c.quadraticCurveTo(sg*-1.9,-24.2,sg*-3.0,-26.0);
   c.closePath()},col,false);
  c.strokeStyle=colL;c.lineWidth=.45;c.beginPath();
  c.moveTo(sg*-2.2,-26.2);c.quadraticCurveTo(sg*.6,-26.7,sg*3.1,-25.5);c.stroke();
  c.restore();return}
 formaV2(c,()=>{c.moveTo(sg*2.4,-26.8);
  c.quadraticCurveTo(sg*6.6,-26.6,sg*9.0,-25.1);
  c.quadraticCurveTo(sg*9.7,-24.6,sg*9.7,-23.3);
  c.lineTo(sg*9.7,-21.5);c.lineTo(sg*6.7,-21.5);
  c.quadraticCurveTo(sg*6.9,-24.0,sg*6.1,-26.3);
  c.closePath()},col,false);
 /* luz siguiendo la pendiente del hombro */
 c.strokeStyle=colL;c.lineWidth=.45;c.beginPath();
 c.moveTo(sg*3.4,-26.35);c.quadraticCurveTo(sg*6.6,-26.15,sg*8.9,-24.85);c.stroke();
 /* costura curva donde la manga se une al torso */
 c.strokeStyle=colD;c.lineWidth=.32;c.beginPath();
 c.moveTo(sg*5.9,-26.2);c.quadraticCurveTo(sg*7.0,-24.2,sg*6.7,-21.9);c.stroke();
 c.restore()}
/* palma sin contorno por donde entra la muneca: el arco abierto
   evita que se lea una pulsera entre el antebrazo y la mano */
function palmaV2(c,rx,ry,skin,atras){
 formaV2(c,()=>c.ellipse(0,0,rx,ry,0,0,Math.PI*2),skin,false);
 if(atras==='sinLineas')return; /* mano abierta: sin linea negra en la muneca ni en la palma */
 c.strokeStyle=OUT_V2;c.lineWidth=.34;c.beginPath();
 if(atras)c.ellipse(0,0,rx,ry,0,-2.35,2.35,false);
 else c.ellipse(0,0,rx,ry,0,Math.PI*1.25,-Math.PI*.25,true);
 c.stroke()}
/* mano cerrada sobre el agarre: palma elipse y deditos curvos */
function manoV2(c,cx,gy,s,TX,x,y,skin,skinD){
 const [px,py]=PV2(cx,gy,s,TX,x,y),k=s*KS_V2;
 c.save();c.translate(px,py);c.scale(k*_estV2,k);c.lineCap='round';
 palmaV2(c,1.75,1.9,skin,false);
 for(let i=0;i<4;i++){const fy=-1.25+i*.82;
  c.strokeStyle=skin;c.lineWidth=1.0;c.beginPath();
  c.moveTo(-1.5,fy);c.quadraticCurveTo(0,fy+.4,1.5,fy);c.stroke();
  c.strokeStyle=skinD;c.lineWidth=.28;c.beginPath();
  c.moveTo(-1.5,fy+.5);c.quadraticCurveTo(0,fy+.9,1.5,fy+.5);c.stroke()}
 c.restore()}
/* mano abierta colgando: palma y deditos hacia abajo */
function manoAbiertaV2(c,cx,gy,s,TX,x,y,sgn,skin,skinD){
 const [px,py]=PV2(cx,gy,s,TX,x,y),k=s*KS_V2;
 c.save();c.translate(px,py);c.scale(k*_estV2,k);c.lineCap='round';
 palmaV2(c,1.55,1.85,skin,'sinLineas');
 for(let i=0;i<4;i++){const fx=sgn*(-.95+i*.63),fl=1.25-(i===0||i===3?.4:0);
  c.strokeStyle=skin;c.lineWidth=.92;c.beginPath();
  c.moveTo(fx,1.0);c.lineTo(fx+sgn*.08,1.0+fl);c.stroke();
  if(i<3){c.strokeStyle=skinD;c.lineWidth=.22;c.beginPath(); /* separacion suave entre dedos, sin linea negra */
   c.moveTo(fx+sgn*.32,1.15);c.lineTo(fx+sgn*.36,.9+fl);c.stroke()}}
 c.strokeStyle=skin;c.lineWidth=1.1;c.beginPath();
 c.moveTo(-sgn*1.5,-.3);c.lineTo(-sgn*2.05,.9);c.stroke();c.restore()}
/* deditos sobre la empunadura, en el sistema rotado del arma */
function dedosLocalV2(c,s,skin,skinD){
 const k=s*KS_V2;c.save();c.scale(k,k);c.lineCap='round';
 palmaV2(c,1.8,1.9,skin,true);
 for(let i=0;i<4;i++){const fy=-1.25+i*.82;
  c.strokeStyle=skin;c.lineWidth=1.0;c.beginPath();
  c.moveTo(-1.5,fy);c.quadraticCurveTo(0,fy+.4,1.5,fy);c.stroke();
  c.strokeStyle=skinD;c.lineWidth=.28;c.beginPath();
  c.moveTo(-1.5,fy+.5);c.quadraticCurveTo(0,fy+.9,1.5,fy+.5);c.stroke()}
 c.restore()}
/* Mis botas segun la direccion: de frente la puntera redondeada
   mira hacia abajo y el brillo va centrado en el empeine, como en
   las referencias pixel art; de perfil la puntera apunta al lado
   que camino y de espaldas solo se ve el talon, sin brillo. Antes
   dibujaba siempre la bota de perfil hacia la derecha, tambien de
   frente, y por eso parecia que los zapatos miraban a ese lado. */
function botaV2(c,cx,gy,s,TX,x,bottom,boot,bootL,bootD,d,fx,lejos){
 const perfil=d===1||d===3,sg=d===3?-1:1;
 const diag=!perfil&&Math.abs(fx||0)>.2;
 const [px,py]=PV2(cx,gy,s,TX,x+2.6+(diag?fx*.45:0)+(perfil?(lejos?-(d===3?-1:1)*.4:(d===3?-1:1)*.7):0),bottom-3.6),k=s*KS_V2;
 c.save();c.translate(px,py);c.scale(k*(perfil?1:_estV2),k);
 if(perfil&&lejos){
  /* De perfil el pie lejano no se dibuja entero: solo asoma un
     poquitin de talon por detras del pie cercano, como en mis
     referencias. Antes salian los dos zapatos completos. */
  formaV2(c,()=>{c.moveTo(-sg*1.2,1.0);c.lineTo(sg*.6,1.0);
   c.lineTo(sg*.6,3.6);c.lineTo(-sg*1.2,3.6);c.closePath()},boot);
  c.fillStyle=bootD;c.fillRect(sg>0?-1.2:-.6,2.9,1.8,.7);
 }else if(perfil){
  /* puntera corta hacia donde miro: antes la bota era larguisima
     y parecia un zapato de payaso de perfil */
  formaV2(c,()=>{c.moveTo(-sg*2.7,0);c.lineTo(sg*1.2,0);
   c.quadraticCurveTo(sg*3.3,.3,sg*3.25,1.9);
   c.quadraticCurveTo(sg*3.2,3.6,sg*2.1,3.6);
   c.lineTo(-sg*2.7,3.6);c.closePath()},boot);
  c.fillStyle=bootL;c.fillRect(sg>0?-.1:-1.9,.45,1.8,.8);
  c.fillStyle=bootD;c.fillRect(-2.65,2.9,5.85,.7);
  c.fillStyle='#0f0b07';c.fillRect(sg>0?-2.6:1.45,2.45,1.15,.55);
 }else{
  const mitad=diag?3.15:2.9;
  const izq=-mitad-(diag&&fx<0?.25:0),der=mitad+(diag&&fx>0?.25:0);
  formaV2(c,()=>{c.moveTo(izq+.35,0);c.lineTo(der-.35,0);
   c.quadraticCurveTo(der+.15,.7,der,2.0);
   c.quadraticCurveTo(der-.1,3.6,der-.75,3.6);
   c.lineTo(izq+.75,3.6);
   c.quadraticCurveTo(izq+.1,3.6,izq,2.0);
   c.quadraticCurveTo(izq-.15,.7,izq+.35,0);c.closePath()},boot);
  if(d===2){
   /* brillo centrado en el empeine y costura de la puntera */
   c.fillStyle=bootL;c.fillRect(-1.15+(diag?fx*.25:0),.45,2.3,.8);
   c.fillStyle=bootD;c.fillRect(-1.9+(diag?fx*.2:0),2.32,3.8,.28);
  }else{
   /* de espaldas: costura central del talon, sin brillo */
   c.fillStyle=bootD;c.fillRect(-.16,.35,.32,2.45);
  }
  c.fillStyle=bootD;c.fillRect(izq+.35,2.9,der-izq-.7,.7);
 }
 c.restore()}
/* torso: silueta con hombros apenas redondeados; los paneles de
   luz y sombra siguen rectos encima */
function torsoV2(c,cx,gy,s,TX,ox,oy,col,sq,lean,mitad){
 const [px,py]=PV2(cx,gy,s,TX,ox,oy),k=s*KS_V2;
 /* mismo estrechamiento e inclinacion que los paneles: antes la
    silueta quedaba ancha de perfil y los paneles estrechos
    dentro, y el sobrante se leia como una losa o mochila */
 c.save();c.translate(px,py);c.transform(k*(sq||1),0,-(lean||0)*.055*k,k,0,0);
 const m=mitad||7.8;
 formaV2(c,()=>{c.moveTo(-m+2.2,-26.8);c.lineTo(m-2.2,-26.8);
  c.quadraticCurveTo(m,-26.6,m,-24.6);c.lineTo(m,-13.2);
  c.lineTo(-m,-13.2);c.lineTo(-m,-24.6);
  c.quadraticCurveTo(-m,-26.6,-m+2.2,-26.8)},col,false);c.restore()}
/* cabeza: lados casi rectos, mandibula apenas curva, orejas elipse */
function cabezaV2(c,cx,gy,s,TX,ox,oy,skin,skinD,d,sq,lean){
 const [px,py]=PV2(cx,gy,s,TX,ox,oy),k=s*KS_V2;
 /* la cabeza se estrecha e inclina igual que el pelo y la cara:
    antes quedaba ancha de perfil y los rasgos corridos dentro */
 c.save();c.translate(px,py);c.transform(k*(sq||1),0,-(lean||0)*.055*k,k,0,0);
 /* Orejas segun la direccion, como en mis referencias cenitales:
    de frente y de espaldas se ven las dos; de perfil solo la de
    atras. Antes dibujaba las dos tambien de perfil y la lejana
    quedaba pegada a la nariz, como una segunda oreja en la cara. */
 if(d===1||d===3){/* cabeza de perfil dedicada, no el frente
    estrechado: frente y barbilla hacia donde miro, nuca redonda
    atras y la oreja en el centro-trasero. Antes era la misma
    losa simetrica con la cara corrida a un borde (reojo). */
  const sg=d===1?1:-1;
  formaV2(c,()=>{c.moveTo(sg*4.9,-35.9);
   c.quadraticCurveTo(sg*5.1,-38.3,sg*2.6,-38.6);
   c.lineTo(-sg*2.8,-38.6);
   c.quadraticCurveTo(-sg*5.6,-38.2,-sg*5.6,-34.6);
   c.quadraticCurveTo(-sg*5.6,-29.6,-sg*3.4,-27.7);
   c.quadraticCurveTo(-sg*1.2,-26.6,sg*1.8,-26.8);
   c.quadraticCurveTo(sg*4.3,-27.2,sg*4.7,-29.4);
   c.lineTo(sg*4.9,-35.9);c.closePath()},skin);
  formaV2(c,()=>c.ellipse(-sg*2.7,-31.7,.62,1.05,0,0,Math.PI*2),skinD);
  c.restore();return}
 if(d!==3)formaV2(c,()=>c.ellipse(-5.85,-31.9,d===0?.8:1.0,1.55,0,0,Math.PI*2),d===0?skinD:skin);
 if(d!==1)formaV2(c,()=>c.ellipse(5.85,-31.9,d===0?.8:1.0,1.55,0,0,Math.PI*2),skinD);
 formaV2(c,()=>{c.moveTo(-5.5,-36.2);
  c.quadraticCurveTo(-5.5,-38.4,-3.2,-38.5);c.lineTo(3.2,-38.5);
  c.quadraticCurveTo(5.5,-38.4,5.5,-36.2);c.lineTo(5.5,-30.2);
  c.quadraticCurveTo(5.4,-27.9,3.6,-27.1);
  c.quadraticCurveTo(0,-26.55,-3.6,-27.1);
  c.quadraticCurveTo(-5.4,-27.9,-5.5,-30.2);c.closePath()},d===0?skinD:skin);
 if(d===2){c.fillStyle=skinD;c.fillRect(4.75,-37.9,.75,10.2)}
 c.restore()}
/* base del pelo con borde superior apenas curvo */
function peloBaseV2(c,cx,gy,s,TX,ox,oy,sq,hair,hairL,hairD,lean){
 const k=s*KS_V2,[px,py]=PV2(cx,gy,s,TX,ox,oy);
 c.save();c.translate(px,py);c.transform(k*sq,0,-(lean||0)*.055*k,k,0,0);
 formaV2(c,()=>{c.moveTo(-6.5,-34.4);c.lineTo(-6.5,-38.4);
  c.quadraticCurveTo(0,-39.6,6.5,-38.4);c.lineTo(6.5,-34.4);
  c.quadraticCurveTo(5.2,-35.2,3.9,-34.6);
  c.quadraticCurveTo(2.6,-35.3,1.3,-34.7);
  c.quadraticCurveTo(0,-35.4,-1.3,-34.7);
  c.quadraticCurveTo(-2.6,-35.3,-3.9,-34.6);
  c.quadraticCurveTo(-5.2,-35.2,-6.5,-34.4);c.closePath()},hair,false);
 c.fillStyle=hairL;c.fillRect(-3.6,-38.6,7.2,1.05);
 c.fillStyle=hairD;c.fillRect(-6.5,-38.6,1.2,4.2);c.fillRect(5.3,-38.6,1.2,4.2);c.restore()}
/* retrato grande: hombros redondeados y mandibula curva */
function torsoRetratoV2(c,shirtD,shirt){const U=3;
 c.save();c.scale(U,U);
 formaV2(c,()=>{c.moveTo(46,64);c.lineTo(74,64);
  c.quadraticCurveTo(80,64.5,79.5,72);c.lineTo(78,108);c.lineTo(42,108);
  c.lineTo(40.5,72);c.quadraticCurveTo(40,64.5,46,64)},shirtD,false);
 formaV2(c,()=>{c.moveTo(48,66);c.lineTo(72,66);
  c.quadraticCurveTo(78,66.5,77.5,73);c.lineTo(76,106);c.lineTo(44,106);
  c.lineTo(42.5,73);c.quadraticCurveTo(42,66.5,48,66)},shirt,false);
 c.restore()}
function cabezaRetratoV2(c,skin,skinD){const U=3;
 c.save();c.scale(U,U);
 formaV2(c,()=>c.ellipse(43,41,2.2,5,0,0,Math.PI*2),skin,false);
 formaV2(c,()=>c.ellipse(77,41,2.2,5,0,0,Math.PI*2),skinD,false);
 formaV2(c,()=>{c.moveTo(45,30);c.quadraticCurveTo(45,23,52,22.5);
  c.lineTo(68,22.5);c.quadraticCurveTo(75,23,75,30);c.lineTo(75,47);
  c.quadraticCurveTo(74,55,68,57.5);c.quadraticCurveTo(60,59,52,57.5);
  c.quadraticCurveTo(46,55,45,47);c.closePath()},skin,false);
 c.restore()}
function cabezaMuertoV2(x,y,skin,skL,hair){
 X.save();X.translate(x,y);
 formaV2(X,()=>{X.moveTo(0,1);X.quadraticCurveTo(0,0,2,0);X.lineTo(6,0);
  X.quadraticCurveTo(8,0,8,2);X.lineTo(8,6);
  X.quadraticCurveTo(7.6,8,5.5,8);X.lineTo(2.5,8);
  X.quadraticCurveTo(.4,8,0,6);X.closePath()},skin,false);
 X.fillStyle=skL;X.fillRect(0,0,8,2);X.fillStyle=hair;X.fillRect(0,0,8,3);
 X.restore()}
/* Pico de la animacion de minar: mismo dibujo de siempre, pero la
   cabeza se pinta del color del pico equipado (cobre, oro, cristal,
   etc.), igual que el pico en reposo. Antes era un sprite blanco
   fijo y cualquier pico se volvia blanco al picar. */
const _v2PickSpr={};
function spritePicoV2(id){
 const col=(typeof PICO_COL_V2!=='undefined'&&PICO_COL_V2[id])||'#c8ccd4';
 if(_v2PickSpr[col])return _v2PickSpr[col];
 const mez=(hex,k)=>{const n=parseInt(hex.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255,t=k>0?255:0,a=Math.abs(k);
  return 'rgb('+Math.round(r+(t-r)*a)+','+Math.round(g+(t-g)*a)+','+Math.round(b+(t-b)*a)+')'};
 const cv=document.createElement('canvas');cv.width=240;cv.height=192;const g=cv.getContext('2d');
 g.fillStyle='#7a5a34';g.fillRect(24,84,192,24);
 g.fillStyle=col;g.fillRect(204,28,24,136);
 g.fillStyle=mez(col,.35);g.fillRect(204,28,6,136);
 g.fillStyle=mez(col,-.28);g.fillRect(204,28,24,16);g.fillRect(204,148,24,16);
 _v2PickSpr[col]=cv;return cv}
/* Hacha rígida de tala (mismo patrón que el pico de minería): sprite
   por código de tamaño fijo, mango de 224 px de sprite = 28 unidades
   locales = 21 px en pantalla siempre, gire como gire. El agarre
   (centro entre las dos manos) está a 7 unidades del extremo del
   mango; la hoja va en el extremo contrario. Piedra o acero. */
let _v2AxeSpr={};
function spriteHachaV2(id){
 if(_v2AxeSpr[id])return _v2AxeSpr[id];
 const cv=document.createElement('canvas');cv.width=288;cv.height=160;const g=cv.getContext('2d');
 const stone=id==='hachaPiedra',combat=id==='hachaCombate';
 /* mango de madera con luz, sombra y vetas */
 g.fillStyle='#4e3418';g.fillRect(20,70,228,20);
 g.fillStyle=combat?'#3a3f46':'#7a5a34';g.fillRect(20,72,228,16);
 g.fillStyle=combat?'#565d66':'#9a7648';g.fillRect(20,72,228,6);
 g.fillStyle='#5e4222';g.fillRect(20,84,228,4);
 g.fillStyle='#3a2810';g.fillRect(16,68,10,24); /* pomo */
 g.fillStyle='#5e4222';g.fillRect(60,78,34,3);g.fillRect(120,80,28,3);g.fillRect(44,74,22,3);
 /* hoja en el extremo: cuña con filo claro y ojo que abraza el mango */
 const head=stone?'#8a8a92':id==='hachaHierro'?'#9aa4ae':'#c8d6e4',headL=stone?'#b0b0b8':'#eef4fa',headD=stone?'#5a5a62':id==='hachaHierro'?'#5d666e':'#7c8a98',edge=stone?'#d8d8de':'#ffffff';
 g.fillStyle=headD;g.beginPath();g.moveTo(220,52);g.lineTo(258,26);g.lineTo(270,44);g.lineTo(270,116);g.lineTo(258,134);g.lineTo(220,108);g.closePath();g.fill();
 g.fillStyle=head;g.beginPath();g.moveTo(224,56);g.lineTo(256,32);g.lineTo(264,46);g.lineTo(264,114);g.lineTo(256,128);g.lineTo(224,104);g.closePath();g.fill();
 g.fillStyle=headL;g.beginPath();g.moveTo(224,56);g.lineTo(256,32);g.lineTo(260,42);g.lineTo(228,64);g.closePath();g.fill();
 g.fillStyle=edge;g.fillRect(262,44,6,72); /* filo */
 g.fillStyle=headD;g.fillRect(218,62,14,36); /* ojo */
 g.fillStyle='#3a2810';g.fillRect(222,72,8,16);
 if(stone){g.fillStyle='#6e6e76';g.fillRect(236,58,12,10);g.fillRect(242,96,14,10);g.fillRect(230,84,9,8)}
 _v2AxeSpr[id]=cv;return cv;
}
let _v2AxeDbg=null; /* última pose de tala dibujada (verificación) */
let _v2HammerDbg=null; /* última pose de martillazo dibujada (verificación) */
/* Mis cabellos femeninos media melena, largo y coleta los redibujo con
   curvas Bezier: copa redondeada, flequillo barrido, mechones que
   se afinan en la punta y brillos siguiendo la caida. Antes eran
   rectangulos pegados y se leian como un casco cuadrado. Mantengo
   las mismas capas y colores: base, luz y sombra segun mi tinte. */
function peloFemeninoBezierV2(c,cx,gy,s,o,d,TX,ox,oy,sq,hair,hairL,hairD){
 const k=s*KS_V2,[px,py]=PV2(cx,gy,s,TX,ox,oy),hs=o.hairStyle||0;
 c.save();c.translate(px,py);
 c.transform(k*(sq||1),0,-(o.lean||0)*.055*k,k,0,0);
 c.lineCap='round';c.lineJoin='round';
 const forma=(fn,col)=>formaV2(c,fn,col);
 const trazo=(fn,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();fn();c.stroke()};
 const espejo=fn=>{fn(1);fn(-1)};
 if(d===1||d===3){/* de perfil: copa asimetrica y caida por la nuca */
  const sg=d===1?1:-1;
  if(hs===4){/* coleta curvada por detras, afinandose abajo */
   forma(()=>{c.moveTo(sg*-5.2,-37.8);
    c.bezierCurveTo(sg*-8.4,-37.6,sg*-8.8,-34.8,sg*-8.3,-31.5);
    c.bezierCurveTo(sg*-7.9,-28.6,sg*-8.2,-26.2,sg*-7.2,-24.9);
    c.bezierCurveTo(sg*-6.2,-26.2,sg*-6.0,-28.8,sg*-6.2,-31.8);
    c.bezierCurveTo(sg*-6.3,-34.6,sg*-5.9,-36.6,sg*-5.2,-37.8);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*-7.7,-35.8);
    c.bezierCurveTo(sg*-7.9,-32.8,sg*-7.6,-29.6,sg*-7.1,-26.8)},hairD,.5);
  }else if(hs===1){/* melena larga ondulada por la espalda, calco de mi referencia */
   forma(()=>{c.moveTo(sg*-5.4,-38.4);
    c.bezierCurveTo(sg*-7.6,-37.2,sg*-7.9,-34.6,sg*-7.3,-32.2);
    c.bezierCurveTo(sg*-8.2,-30.0,sg*-7.1,-27.8,sg*-7.7,-25.6);
    c.bezierCurveTo(sg*-8.1,-23.8,sg*-7.0,-21.6,sg*-5.8,-19.8);
    c.bezierCurveTo(sg*-4.8,-23.0,sg*-5.3,-25.8,sg*-4.8,-28.8);
    c.bezierCurveTo(sg*-4.4,-32.2,sg*-4.5,-35.8,sg*-5.4,-38.4);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*-6.5,-36.6);
    c.bezierCurveTo(sg*-6.8,-33.8,sg*-6.1,-31.2,sg*-6.5,-28.6);
    c.bezierCurveTo(sg*-6.9,-25.6,sg*-6.5,-23.4,sg*-6.0,-22.1)},hairD,.48);
   trazo(()=>{c.moveTo(sg*-5.4,-35.8);
    c.bezierCurveTo(sg*-5.5,-33.0,sg*-5.2,-29.8,sg*-5.3,-26.8)},hairL,.4);
  }
  if(hs===0){/* media melena de perfil: ambas caidas se afinan y
     giran hacia adentro en la punta, sin corte recto de casco */
   forma(()=>{c.moveTo(sg*-5.6,-38.2);
    c.bezierCurveTo(sg*-7.35,-37.0,sg*-7.62,-34.1,sg*-7.42,-30.7);
    c.bezierCurveTo(sg*-7.28,-27.55,sg*-6.85,-24.85,sg*-5.25,-23.55);
    c.bezierCurveTo(sg*-5.72,-25.35,sg*-2.05,-27.55,sg*-2.0,-31.2);
    c.bezierCurveTo(sg*-5.3,-34.6,sg*-5.2,-36.8,sg*-5.6,-38.2);
    c.closePath()},hair);
   forma(()=>{c.moveTo(sg*5.4,-36.8);
    c.bezierCurveTo(sg*6.72,-35.35,sg*6.72,-32.7,sg*6.58,-29.75);
    c.bezierCurveTo(sg*6.48,-27.05,sg*6.15,-24.85,sg*4.85,-23.62);
    c.bezierCurveTo(sg*5.25,-25.35,sg*4.68,-28.15,sg*4.8,-31.4);
    c.bezierCurveTo(sg*4.9,-34.2,sg*4.9,-36.0,sg*5.4,-36.8);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*-6.42,-36.4);
    c.bezierCurveTo(sg*-6.62,-32.8,sg*-6.48,-28.25,sg*-5.95,-25.35);
    c.bezierCurveTo(sg*-5.78,-24.55,sg*-5.48,-23.95,sg*-5.18,-23.68)},hairD,.42);
   trazo(()=>{c.moveTo(sg*5.82,-34.8);
    c.bezierCurveTo(sg*6.02,-31.6,sg*5.92,-27.85,sg*5.55,-25.65);
    c.bezierCurveTo(sg*5.42,-24.88,sg*5.14,-24.25,sg*4.88,-23.82)},hairD,.4);
  }
  /* copa con flequillo barrido hacia donde miro */
  forma(()=>{c.moveTo(sg*-6.4,-34.2);
   c.bezierCurveTo(sg*-6.8,-37.4,sg*-4.6,-39.2,sg*-1.2,-39.3);
   c.bezierCurveTo(sg*2.4,-39.4,sg*5.6,-38.2,sg*6.3,-36.2);
   c.bezierCurveTo(sg*6.6,-35.2,sg*6.2,-34.5,sg*5.2,-34.4);
   c.bezierCurveTo(sg*3.2,-35.3,sg*.8,-35.7,sg*-1.8,-35.2);
   c.bezierCurveTo(sg*-4.0,-34.8,sg*-5.6,-34.4,sg*-6.4,-34.2);
   c.closePath()},hair);
  /* mechon lateral sobre la oreja: sin el quedaba un ovalo suelto
     en la mejilla al quitar la masa rectangular de antes */
  if(hs!==0)forma(()=>{c.moveTo(sg*-5.9,-35.4);
   c.bezierCurveTo(sg*-6.4,-33.6,sg*-5.6,-31.4,sg*-3.9,-30.6);
   c.bezierCurveTo(sg*-2.2,-31.6,sg*-2.1,-33.8,sg*-2.9,-35.3);
   c.bezierCurveTo(sg*-3.9,-35.8,sg*-5.3,-35.8,sg*-5.9,-35.4);
   c.closePath()},hair);
  if(hs===1){/* mechon delantero ondulado sobre el pecho */
   forma(()=>{c.moveTo(sg*5.2,-35.2);
    c.bezierCurveTo(sg*6.5,-33.8,sg*6.1,-31.8,sg*6.5,-30.0);
    c.bezierCurveTo(sg*7.0,-28.0,sg*5.9,-26.4,sg*6.4,-24.6);
    c.bezierCurveTo(sg*6.7,-23.2,sg*5.7,-21.9,sg*4.9,-20.6);
    c.bezierCurveTo(sg*4.2,-24.4,sg*4.8,-26.8,sg*4.3,-29.4);
    c.bezierCurveTo(sg*4.0,-32.2,sg*4.2,-34.2,sg*5.2,-35.2);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*5.7,-33.8);
    c.bezierCurveTo(sg*5.9,-31.8,sg*5.4,-29.8,sg*5.7,-27.6);
    c.bezierCurveTo(sg*6.0,-25.2,sg*5.7,-23.8,sg*5.3,-23.1)},hairD,.42);
  }
  if(hs===4){/* liga roja donde nace la coleta */
   c.save();c.translate(sg*-6.1,-37.4);c.rotate(sg*.35);
   formaV2(c,()=>c.ellipse(0,0,1.15,.72,0,0,Math.PI*2),'#c02818');c.restore();
  }
  trazo(()=>{c.moveTo(sg*-4.4,-38.3);
   c.bezierCurveTo(sg*-1.8,-39.0,sg*1.4,-38.9,sg*4.0,-38.0)},hairL,.58);
  trazo(()=>{c.moveTo(sg*-5.7,-36.8);
   c.bezierCurveTo(sg*-4.2,-37.8,sg*-1.6,-38.1,sg*1.2,-37.8)},hairD,.4);
  c.restore();return;
 }
 if(d===0){/* de espaldas: masa curva con puntas onduladas */
  if(hs===4){
   forma(()=>{c.moveTo(-6.6,-33.8);
    c.bezierCurveTo(-6.9,-37.4,-4.2,-39.3,0,-39.4);
    c.bezierCurveTo(4.2,-39.3,6.9,-37.4,6.6,-33.8);
    c.bezierCurveTo(6.4,-31.8,5.2,-30.7,3.8,-30.9);
    c.bezierCurveTo(2.2,-31.2,1.2,-30.6,0,-30.8);
    c.bezierCurveTo(-1.2,-30.6,-2.2,-31.2,-3.8,-30.9);
    c.bezierCurveTo(-5.2,-30.7,-6.4,-31.8,-6.6,-33.8);
    c.closePath()},hair);
   forma(()=>{c.moveTo(-2.1,-31.6);
    c.bezierCurveTo(-2.5,-28.2,-2.1,-24.6,-.8,-21.4);
    c.bezierCurveTo(-.2,-20.6,.2,-20.6,.7,-21.6);
    c.bezierCurveTo(2.1,-24.6,2.5,-28.2,2.1,-31.6);
    c.bezierCurveTo(.8,-32.2,-.8,-32.2,-1.7,-31.6);
    c.closePath()},hair);
   formaV2(c,()=>c.ellipse(0,-31.7,1.55,.7,0,0,Math.PI*2),'#c02818');
   trazo(()=>{c.moveTo(-.8,-30.4);
    c.bezierCurveTo(-1.0,-27.4,-.7,-24.6,-.2,-22.6)},hairD,.45);
  }else{
   const fondo=hs===1?-19.8:-23.7;
   forma(()=>{c.moveTo(-6.7,-34.0);
    c.bezierCurveTo(-7.0,-37.5,-4.3,-39.4,0,-39.5);
    c.bezierCurveTo(4.3,-39.4,7.0,-37.5,6.7,-34.0);
    c.bezierCurveTo(hs===1?7.7:7.45,fondo+5.4,hs===1?6.8:6.25,fondo+2.35,hs===1?4.9:4.35,fondo+.25);
    c.bezierCurveTo(3.75,fondo+1.65,3.05,fondo+1.8,2.45,fondo+.45);
    c.bezierCurveTo(1.7,fondo+1.75,.85,fondo+1.85,0,fondo+.55);
    c.bezierCurveTo(-.85,fondo+1.85,-1.7,fondo+1.75,-2.45,fondo+.45);
    c.bezierCurveTo(-3.05,fondo+1.8,-3.75,fondo+1.65,hs===1?-4.9:-4.35,fondo+.25);
    c.bezierCurveTo(hs===1?-6.8:-6.25,fondo+2.35,hs===1?-7.7:-7.45,fondo+5.4,-6.7,-34.0);
    c.closePath()},hair);
   espejo(sg=>trazo(()=>{c.moveTo(sg*4.7,-36.8);
    c.bezierCurveTo(sg*5.1,-33.8,sg*4.8,fondo+4.2,sg*4.2,fondo+1.8)},hairD,.42));
   espejo(sg=>trazo(()=>{c.moveTo(sg*2.2,-37.6);
    c.bezierCurveTo(sg*2.5,-34.6,sg*2.3,fondo+4.6,sg*1.9,fondo+2.2)},hairL,.4));
  }
  trazo(()=>{c.moveTo(-4.2,-38.4);
   c.bezierCurveTo(-1.8,-39.1,1.8,-39.1,4.2,-38.4)},hairL,.6);
  c.restore();return;
 }
 /* de frente: primero la caida lateral, despues la copa encima */
 if(hs===4){/* coleta asomando curvada a mi derecha */
  forma(()=>{c.moveTo(5.4,-37.9);
   c.bezierCurveTo(7.8,-37.7,8.4,-35.2,8.0,-32.2);
   c.bezierCurveTo(7.7,-29.4,8.0,-27.0,7.0,-25.3);
   c.bezierCurveTo(6.0,-26.7,5.8,-29.2,5.9,-32.0);
   c.bezierCurveTo(6.0,-34.8,5.7,-36.8,5.4,-37.9);
   c.closePath()},hair);
  formaV2(c,()=>c.ellipse(6.2,-37.5,1.15,.75,-.35,0,Math.PI*2),'#c02818');
  trazo(()=>{c.moveTo(7.3,-35.6);
   c.bezierCurveTo(7.5,-32.8,7.3,-29.8,6.9,-27.2)},hairD,.45);
 }
 if(hs===1){/* largo ondulado calcado: raya al centro, dos masas
    gruesas con ondas y puntas con gancho sobre mi pecho */
  espejo(sg=>{
   forma(()=>{c.moveTo(0,-39.55);
    c.bezierCurveTo(sg*2.8,-39.65,sg*5.8,-38.9,sg*6.9,-36.9);
    c.bezierCurveTo(sg*7.9,-35.3,sg*7.3,-33.3,sg*8.0,-31.6);
    c.bezierCurveTo(sg*8.5,-30.1,sg*7.1,-29.0,sg*7.5,-27.4);
    c.bezierCurveTo(sg*8.0,-25.6,sg*6.7,-24.4,sg*6.8,-22.8);
    c.bezierCurveTo(sg*6.9,-21.2,sg*5.8,-19.6,sg*5.0,-20.2);
    c.bezierCurveTo(sg*4.4,-20.8,sg*5.1,-22.4,sg*4.8,-24.4);
    c.bezierCurveTo(sg*4.6,-27.2,sg*5.5,-28.6,sg*5.0,-30.5);
    c.bezierCurveTo(sg*4.6,-32.5,sg*5.0,-33.8,sg*4.3,-34.9);
    c.bezierCurveTo(sg*3.0,-35.7,sg*1.4,-36.2,0,-36.75);
    c.closePath()},hair);
   /* linea interior siguiendo cada onda, como en mi referencia */
   trazo(()=>{c.moveTo(sg*.7,-38.6);
    c.bezierCurveTo(sg*3.4,-38.7,sg*5.7,-37.8,sg*6.4,-36.0);
    c.bezierCurveTo(sg*7.0,-34.4,sg*6.2,-32.7,sg*6.8,-31.1);
    c.bezierCurveTo(sg*7.2,-29.7,sg*6.1,-28.6,sg*6.4,-27.0);
    c.bezierCurveTo(sg*6.8,-25.2,sg*5.9,-23.4,sg*5.8,-21.2)},hairD,.46);
   trazo(()=>{c.moveTo(sg*5.3,-34.0);
    c.bezierCurveTo(sg*5.8,-32.4,sg*5.1,-30.7,sg*5.6,-29.0);
    c.bezierCurveTo(sg*6.0,-27.2,sg*5.2,-25.0,sg*5.6,-22.2)},hairD,.38);
   /* brillo ancho de la copa, partido por mi raya central */
   trazo(()=>{c.moveTo(sg*.8,-38.95);
    c.bezierCurveTo(sg*2.8,-39.15,sg*5.0,-38.65,sg*6.2,-37.65)},hairL,.72);
  });
  trazo(()=>{c.moveTo(0,-39.55);
   c.bezierCurveTo(.08,-38.6,-.08,-37.6,0,-36.75)},hairD,.42);
  c.restore();return;
 }
 if(hs===0){/* media melena calcada como una sola masa continua:
    la silueta baja desde mi copa, abraza mi cara y termina en
    puntas curvas hacia adentro, como en mi referencia; sin
    paneles separados ni borde inferior de casco */
  forma(()=>{c.moveTo(-5.02,-23.58);
   c.bezierCurveTo(-6.72,-23.92,-7.62,-25.42,-7.74,-28.35);
   c.bezierCurveTo(-7.86,-31.55,-7.62,-34.85,-6.35,-36.95);
   c.bezierCurveTo(-5.05,-39.05,-2.65,-39.62,0,-39.62);
   c.bezierCurveTo(2.85,-39.62,5.35,-38.95,6.55,-36.75);
   c.bezierCurveTo(7.72,-34.65,7.88,-31.45,7.74,-28.28);
   c.bezierCurveTo(7.62,-25.42,6.72,-23.92,5.02,-23.58);
   c.bezierCurveTo(5.62,-24.72,5.72,-26.42,5.48,-28.55);
   c.bezierCurveTo(5.28,-30.42,5.12,-32.28,5.28,-34.18);
   c.bezierCurveTo(4.42,-35.78,2.42,-36.08,.08,-35.94);
   c.bezierCurveTo(-2.22,-35.82,-4.18,-35.38,-5.32,-34.08);
   c.bezierCurveTo(-5.12,-32.18,-5.28,-30.18,-5.48,-28.35);
   c.bezierCurveTo(-5.72,-26.42,-5.62,-24.72,-5.02,-23.58);
   c.closePath()},hair);
  espejo(sg=>{
   /* mechones interiores que siguen la caida y giran con la punta */
   trazo(()=>{c.moveTo(sg*6.58,-35.35);
    c.bezierCurveTo(sg*7.02,-32.55,sg*6.98,-29.15,sg*6.72,-26.72);
    c.bezierCurveTo(sg*6.55,-25.32,sg*5.98,-24.42,sg*5.28,-23.82)},hairD,.42);
   trazo(()=>{c.moveTo(sg*5.82,-34.55);
    c.bezierCurveTo(sg*6.02,-31.85,sg*5.98,-28.75,sg*6.08,-26.72);
    c.bezierCurveTo(sg*6.12,-25.52,sg*5.72,-24.62,sg*5.18,-24.02)},hairL,.34);
  });
  trazo(()=>{c.moveTo(-4.05,-37.72);
   c.bezierCurveTo(-1.85,-38.38,.85,-38.42,3.25,-37.98)},hairL,.46);
  c.restore();return;
 }
 espejo(sg=>{
  if(hs===1){/* melena larga con onda y punta fina */
   forma(()=>{c.moveTo(sg*6.6,-35.4);
    c.bezierCurveTo(sg*7.2,-32.8,sg*6.5,-30.4,sg*6.9,-28.0);
    c.bezierCurveTo(sg*7.2,-26.2,sg*6.5,-24.9,sg*5.5,-24.4);
    c.bezierCurveTo(sg*4.8,-26.2,sg*5.0,-28.4,sg*4.8,-30.8);
    c.bezierCurveTo(sg*4.6,-33.0,sg*4.9,-34.8,sg*5.6,-35.6);
    c.bezierCurveTo(sg*6.0,-35.9,sg*6.4,-35.8,sg*6.6,-35.4);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*6.0,-34.2);
    c.bezierCurveTo(sg*6.2,-31.6,sg*5.9,-28.8,sg*5.8,-26.4)},hairL,.42);
  }else{/* coleta: lateral mas corto */
   const punta=hs===4?-30.7:-29.3;
   forma(()=>{c.moveTo(sg*6.6,-35.4);
    c.bezierCurveTo(sg*7.1,-33.0,sg*6.8,punta+1.4,sg*5.7,punta);
    c.bezierCurveTo(sg*4.8,-30.6,sg*4.6,-32.8,sg*4.9,-34.9);
    c.bezierCurveTo(sg*5.5,-35.7,sg*6.2,-35.8,sg*6.6,-35.4);
    c.closePath()},hair);
  }
 });
 /* copa redonda con flequillo barrido de lado, sin banda recta */
 forma(()=>{c.moveTo(-6.7,-34.1);
  c.bezierCurveTo(-7.0,-37.5,-4.3,-39.4,0,-39.5);
  c.bezierCurveTo(4.3,-39.4,7.0,-37.5,6.7,-34.1);
  c.bezierCurveTo(5.4,-34.7,3.8,-35.5,1.8,-35.8);
  c.bezierCurveTo(-.4,-36.1,-2.6,-35.6,-4.5,-34.9);
  c.bezierCurveTo(-5.6,-34.5,-6.3,-34.3,-6.7,-34.1);
  c.closePath()},hair);
 trazo(()=>{c.moveTo(-4.3,-38.3);
  c.bezierCurveTo(-1.8,-39.0,1.8,-39.0,4.3,-38.3)},hairL,.62);
 trazo(()=>{c.moveTo(-5.4,-36.7);
  c.bezierCurveTo(-3.2,-37.8,-.6,-38.1,2.0,-37.7)},hairD,.42);
 espejo(sg=>trazo(()=>{c.moveTo(sg*5.7,-36.9);
  c.bezierCurveTo(sg*6.1,-35.6,sg*6.0,-34.4,sg*5.7,-33.2)},hairD,.4));
 c.restore();
}
/* Mis cabellos de hombre corto lateral y corto texturizado los
   redibujo con Calco Curvo con Zoom: referencia clara, solo
   curvas Bezier e iteracion mirando el zoom. El lateral lleva
   raya a mi izquierda, barrido diagonal grande que termina en
   punta sobre mi ceja derecha y muesca arriba; el texturizado
   lleva mechones irregulares y textura por toda la copa. */
function peloMasculinoBezierV2(c,cx,gy,s,o,d,TX,ox,oy,sq,hair,hairL,hairD){
 const k=s*KS_V2,[px,py]=PV2(cx,gy,s,TX,ox,oy),hs=o.hairStyle||0;
 c.save();c.translate(px,py);
 c.transform(k*(sq||1),0,-(o.lean||0)*.055*k,k,0,0);
 c.lineCap='round';c.lineJoin='round';
 const forma=(fn,col)=>formaV2(c,fn,col);
 const trazo=(fn,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();fn();c.stroke()};
 const espejo=fn=>{fn(1);fn(-1)};
 /* patillas cortas pegadas a mi cara, con punta redondeada */
 const patillas=(fondo)=>espejo(sg=>forma(()=>{c.moveTo(sg*6.62,-37.7);
  c.bezierCurveTo(sg*6.72,-35.6,sg*6.66,-33.2,sg*6.38,fondo+.55);
  c.bezierCurveTo(sg*6.18,fondo,sg*5.55,fondo-.05,sg*5.32,fondo+.5);
  c.bezierCurveTo(sg*5.12,-33.4,sg*5.12,-35.9,sg*5.35,-37.8);
  c.bezierCurveTo(sg*5.85,-38.15,sg*6.35,-38.05,sg*6.62,-37.7);
  c.closePath()},hair));
 if(d===1||d===3){/* de perfil */
  const sg=d===1?1:-1;
  if(hs===0){/* lateral: barrido hacia donde miro, punta
     delantera baja y nuca corta redondeada */
   forma(()=>{c.moveTo(sg*-5.9,-31.9);
    c.bezierCurveTo(sg*-6.55,-33.6,sg*-6.55,-36.4,sg*-5.55,-38.15);
    c.bezierCurveTo(sg*-4.15,-39.35,sg*-.6,-39.75,sg*2.9,-39.35);
    c.bezierCurveTo(sg*4.9,-39.05,sg*6.25,-38.25,sg*6.55,-37.15);
    c.bezierCurveTo(sg*5.55,-36.75,sg*4.9,-35.85,sg*4.55,-34.65);
    c.bezierCurveTo(sg*3.1,-35.35,sg*.9,-35.75,sg*-1.5,-35.65);
    c.bezierCurveTo(sg*-3.6,-35.55,sg*-4.9,-34.9,sg*-5.35,-33.6);
    c.bezierCurveTo(sg*-5.55,-32.9,sg*-5.72,-32.35,sg*-5.9,-31.9);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(sg*-3.9,-38.55);
    c.bezierCurveTo(sg*-1.2,-39.15,sg*1.9,-39.05,sg*4.15,-38.35)},hairL,.62);
   trazo(()=>{c.moveTo(sg*-4.75,-37.9);
    c.bezierCurveTo(sg*-2.6,-36.95,sg*.4,-36.45,sg*3.3,-35.75)},hairD,.4);
   trazo(()=>{c.moveTo(sg*-5.45,-36.2);
    c.bezierCurveTo(sg*-5.6,-34.7,sg*-5.6,-33.3,sg*-5.55,-32.35)},hairD,.38);
  }else{/* texturizado: mechones irregulares tambien de perfil */
   forma(()=>{c.moveTo(sg*-5.85,-31.85);
    c.bezierCurveTo(sg*-6.5,-33.4,sg*-6.45,-35.3,sg*-6.15,-36.9);
    c.bezierCurveTo(sg*-6.55,-37.75,sg*-5.95,-38.35,sg*-5.15,-38.25);
    c.bezierCurveTo(sg*-5.25,-39.15,sg*-4.35,-39.55,sg*-3.65,-39.05);
    c.bezierCurveTo(sg*-3.55,-39.95,sg*-2.45,-40.15,sg*-1.85,-39.45);
    c.bezierCurveTo(sg*-1.55,-40.25,sg*-.35,-40.3,sg*.25,-39.55);
    c.bezierCurveTo(sg*.75,-40.25,sg*1.95,-40.2,sg*2.35,-39.45);
    c.bezierCurveTo(sg*3.0,-40.05,sg*4.05,-39.8,sg*4.25,-39.05);
    c.bezierCurveTo(sg*5.15,-39.35,sg*6.05,-38.7,sg*5.85,-37.95);
    c.bezierCurveTo(sg*6.45,-37.35,sg*6.35,-36.45,sg*5.75,-36.15);
    c.bezierCurveTo(sg*6.05,-35.25,sg*5.35,-34.65,sg*4.7,-34.95);
    c.bezierCurveTo(sg*4.35,-35.75,sg*3.55,-35.95,sg*2.95,-35.35);
    c.bezierCurveTo(sg*2.35,-36.0,sg*1.45,-36.05,sg*.95,-35.45);
    c.bezierCurveTo(sg*.25,-36.05,sg*-.75,-36.0,sg*-1.25,-35.45);
    c.bezierCurveTo(sg*-2.0,-36.0,sg*-2.95,-35.9,sg*-3.4,-35.35);
    c.bezierCurveTo(sg*-4.25,-35.8,sg*-4.95,-35.35,sg*-5.2,-34.55);
    c.bezierCurveTo(sg*-5.45,-33.6,sg*-5.62,-32.65,sg*-5.85,-31.85);
    c.closePath()},hair);
   [[-4.2,-37.6],[-2.2,-38.2],[.1,-37.7],[2.3,-38.25],[4.1,-37.5],[-3.2,-36.6],[1.2,-36.65],[3.4,-36.55]].forEach((p,i)=>
    trazo(()=>{c.moveTo(sg*p[0],p[1]);
     c.bezierCurveTo(sg*(p[0]+.45),p[1]-.28,sg*(p[0]+.95),p[1]-.22,sg*(p[0]+1.25),p[1]+.12)},i%2?hairD:hairL,.4));
  }
  c.restore();return;
 }
 if(d===0){/* de espaldas */
  if(hs===0){
   forma(()=>{c.moveTo(-6.55,-32.2);
    c.bezierCurveTo(-6.85,-35.2,-6.2,-38.1,-4.35,-39.15);
    c.bezierCurveTo(-2.1,-40.0,2.2,-40.0,4.45,-39.05);
    c.bezierCurveTo(6.25,-38.25,6.85,-35.3,6.55,-32.2);
    c.bezierCurveTo(6.25,-31.15,5.35,-30.75,4.35,-31.05);
    c.bezierCurveTo(2.7,-31.45,1.15,-30.95,0,-31.15);
    c.bezierCurveTo(-1.15,-30.95,-2.7,-31.45,-4.35,-31.05);
    c.bezierCurveTo(-5.35,-30.75,-6.25,-31.15,-6.55,-32.2);
    c.closePath()},hair);
   trazo(()=>{c.moveTo(-4.1,-38.35);
    c.bezierCurveTo(-1.4,-39.25,1.8,-39.2,4.05,-38.3)},hairL,.62);
   trazo(()=>{c.moveTo(-5.15,-36.9);
    c.bezierCurveTo(-2.2,-37.75,1.3,-37.7,4.4,-36.75)},hairD,.4);
   trazo(()=>{c.moveTo(-4.85,-38.65);
    c.bezierCurveTo(-4.35,-36.9,-4.2,-35.0,-4.35,-33.2)},hairD,.38);
  }else{
   forma(()=>{c.moveTo(-6.5,-32.1);
    c.bezierCurveTo(-6.8,-34.4,-6.55,-36.2,-6.2,-37.2);
    c.bezierCurveTo(-6.65,-38.05,-5.95,-38.7,-5.1,-38.55);
    c.bezierCurveTo(-5.25,-39.5,-4.3,-39.95,-3.6,-39.4);
    c.bezierCurveTo(-3.45,-40.3,-2.35,-40.5,-1.8,-39.8);
    c.bezierCurveTo(-1.45,-40.6,-.25,-40.65,.3,-39.9);
    c.bezierCurveTo(.8,-40.6,2.0,-40.55,2.4,-39.8);
    c.bezierCurveTo(3.05,-40.4,4.1,-40.15,4.3,-39.4);
    c.bezierCurveTo(5.2,-39.7,6.1,-39.05,5.9,-38.3);
    c.bezierCurveTo(6.55,-37.7,6.75,-34.6,6.5,-32.1);
    c.bezierCurveTo(6.1,-31.15,5.2,-30.9,4.45,-31.35);
    c.bezierCurveTo(3.9,-30.75,3.05,-30.8,2.55,-31.35);
    c.bezierCurveTo(1.95,-30.8,1.05,-30.85,.55,-31.35);
    c.bezierCurveTo(-.05,-30.8,-.95,-30.85,-1.45,-31.35);
    c.bezierCurveTo(-2.05,-30.8,-2.95,-30.8,-3.45,-31.35);
    c.bezierCurveTo(-4.25,-30.85,-5.15,-30.9,-5.55,-31.45);
    c.bezierCurveTo(-6.05,-31.3,-6.4,-31.6,-6.5,-32.1);
    c.closePath()},hair);
   [[-4.4,-37.7],[-2.3,-38.3],[.1,-37.8],[2.4,-38.35],[4.2,-37.6],[-3.4,-36.3],[1.1,-36.35],[3.5,-36.25],[-1.2,-34.6],[2.2,-34.55]].forEach((p,i)=>
    trazo(()=>{c.moveTo(p[0],p[1]);
     c.bezierCurveTo(p[0]+.45,p[1]-.28,p[0]+.95,p[1]-.22,p[0]+1.25,p[1]+.12)},i%2?hairD:hairL,.4));
  }
  c.restore();return;
 }
 /* de frente */
 patillas(-31.35);
 if(hs===0){/* corto lateral calcado: raya a mi izquierda,
    barrido diagonal grande, punta sobre mi ceja derecha,
    muesca con pico arriba y brillo ancho en la copa */
  forma(()=>{c.moveTo(-6.58,-34.75);
   c.bezierCurveTo(-6.72,-36.85,-6.05,-38.45,-4.55,-39.18);
   c.bezierCurveTo(-2.55,-40.02,1.65,-40.12,4.15,-39.42);
   c.bezierCurveTo(5.55,-39.02,6.75,-38.42,7.02,-37.92);
   c.bezierCurveTo(6.05,-37.62,5.42,-36.92,5.18,-35.92);
   c.bezierCurveTo(5.02,-35.18,4.72,-34.28,4.08,-33.82);
   c.bezierCurveTo(3.72,-34.38,2.95,-34.62,1.95,-34.88);
   c.bezierCurveTo(.35,-35.28,-1.75,-35.72,-3.65,-36.02);
   c.bezierCurveTo(-4.95,-36.22,-5.95,-36.05,-6.42,-35.62);
   c.bezierCurveTo(-6.55,-35.35,-6.58,-35.05,-6.58,-34.75);
   c.closePath()},hair);
  /* brillo ancho siguiendo mi barrido, como en la referencia */
  trazo(()=>{c.moveTo(-3.95,-38.72);
   c.bezierCurveTo(-1.55,-39.42,1.65,-39.48,3.95,-38.92)},hairL,.78);
  /* mi raya lateral y lineas del peinado en diagonal */
  trazo(()=>{c.moveTo(-4.92,-38.85);
   c.bezierCurveTo(-4.55,-37.85,-4.28,-36.95,-4.12,-36.12)},hairD,.44);
  trazo(()=>{c.moveTo(-4.35,-37.55);
   c.bezierCurveTo(-2.15,-36.85,.55,-36.15,3.05,-35.35)},hairD,.4);
  trazo(()=>{c.moveTo(-3.15,-38.15);
   c.bezierCurveTo(-.85,-37.55,1.75,-36.95,3.85,-36.25)},hairD,.34);
 }else{/* corto texturizado calcado: copa de mechones
    irregulares, flequillo en puntas desiguales y textura
    de mechoncitos claros y oscuros por toda la masa */
  forma(()=>{c.moveTo(-6.55,-34.55);
   c.bezierCurveTo(-6.78,-35.85,-6.62,-36.95,-6.18,-37.55);
   c.bezierCurveTo(-6.68,-38.35,-6.02,-39.05,-5.12,-38.88);
   c.bezierCurveTo(-5.35,-40.05,-4.35,-40.55,-3.62,-39.78);
   c.bezierCurveTo(-3.48,-40.62,-2.38,-40.85,-1.82,-40.12);
   c.bezierCurveTo(-1.48,-40.92,-.28,-40.98,.28,-40.22);
   c.bezierCurveTo(.85,-41.15,2.05,-41.05,2.38,-40.18);
   c.bezierCurveTo(3.02,-40.72,4.08,-40.48,4.28,-39.72);
   c.bezierCurveTo(5.25,-40.25,6.25,-39.55,5.9,-38.68);
   c.bezierCurveTo(6.52,-38.02,6.78,-35.9,6.55,-34.55);
   c.bezierCurveTo(6.05,-35.05,5.45,-35.15,4.88,-34.72);
   c.bezierCurveTo(4.62,-35.72,3.88,-36.05,3.3,-35.18);
   c.bezierCurveTo(2.85,-36.18,2.0,-36.28,1.55,-35.3);
   c.bezierCurveTo(1.0,-36.3,.15,-36.35,-.35,-35.42);
   c.bezierCurveTo(-.9,-36.38,-1.75,-36.4,-2.22,-35.45);
   c.bezierCurveTo(-2.8,-36.4,-3.65,-36.35,-4.05,-35.42);
   c.bezierCurveTo(-4.62,-36.28,-5.42,-36.05,-5.75,-35.18);
   c.bezierCurveTo(-6.12,-35.85,-6.42,-35.3,-6.55,-34.55);
   c.closePath()},hair);
  [[-4.55,-38.05],[-2.45,-38.65],[-.15,-38.1],[2.15,-38.7],[4.05,-37.95],
   [-3.55,-36.95],[-1.15,-37.25],[1.25,-36.95],[3.55,-36.85],[-4.85,-36.55],
   [.15,-36.55],[4.75,-36.45]].forEach((p,i)=>
   trazo(()=>{c.moveTo(p[0],p[1]);
    c.bezierCurveTo(p[0]+.42,p[1]-.3,p[0]+.92,p[1]-.24,p[0]+1.22,p[1]+.1)},i%2?hairD:hairL,.42));
 }
 c.restore();
}
function dibujarPeloV2(c,cx,gy,s,o,d,TX,ox,oy,sq){
 /* Mi casco militar recoge mi pelo bajo su cupula: recorto los
    sobrantes de arriba y los lados y solo dejo caer lo sutil bajo
    el ala. Los demas cascos tapan el pelo entero, como siempre. */
 if(o.pl&&typeof eqCasco!=='undefined'&&eqCasco==='cascoMilitar'){
  const _eq=eqCasco;eqCasco=null;
  c.save();recortarPeloCascoMilitar(c,cx,gy,s,d,TX,ox,oy,o.hairStyle);
  try{dibujarPeloV2(c,cx,gy,s,o,d,TX,ox,oy,sq)}finally{eqCasco=_eq;c.restore()}
  dibujarCascoFigura(c,cx,gy,s,d,TX,ox,oy,sq,o.hair);return}
 if(o.pl&&typeof eqCasco!=='undefined'&&eqCasco){dibujarCascoFigura(c,cx,gy,s,d,TX,ox,oy,sq,o.hair);return} /* mi casco tapa el pelo */const KS=0.75;const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x+ox,y+oy)*s*KS),Math.round(gy+(y+oy)*s*KS),Math.max(1,Math.round(w*sq*s*KS)),Math.max(1,Math.round(h*s*KS)))};const hs=o.hairStyle||0,hair=o.hair,hairL=tonoV2(hair,o.pl?.24:.35),hairD=tonoV2(hair,o.pl?-.3:-.4),zm=o.zm?1:0;
 if(zm){/* pelo escaso de zombi: mechones sueltos y calvas */
  R2(-6.2,-38.4,12.4,1.7,hairD);R2(-5.4,-38.6,2,2.6,hairD);R2(-0.8,-38.8,1.7,2.4,hairD);R2(3.4,-38.5,2,2.8,hairD);R2(-6.4,-36.8,1.4,2.6,hairD);R2(4.8,-35.4,1.4,2,hairD);return}
 if(hs===3){/* GORRA: cúpula con luz, botón, visera según la dirección y pelo por debajo */
  R2(-6.5,-38.6,13,4.8,hairD);R2(-6.5,-38.6,13,3.6,hair);R2(-6.5,-38.6,7,1.6,hairL);R2(-0.6,-39.2,1.4,1.2,hairL);
  if(d===2)R2(-6.5,-34.8,13,1.8,hairD);else if(d===1)R2(2,-35.4,7,1.8,hairD);else if(d===3)R2(-9,-35.4,7,1.8,hairD);
  R2(-6.5,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');R2(4.7,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');return}
 if(o.sex==='F'&&(hs===0||hs===1||hs===4)){peloFemeninoBezierV2(c,cx,gy,s,o,d,TX,ox,oy,sq,hair,hairL,hairD);return}
 if(o.sex!=='F'&&(hs===0||hs===2)){peloMasculinoBezierV2(c,cx,gy,s,o,d,TX,ox,oy,sq,hair,hairL,hairD);return}
 if(d===0){/* de espaldas: pelo cubriendo toda la cabeza */
  if(hs===4){R2(-6.5,-38.6,13,7,hair);R2(-6.5,-38.6,13,2,hairL);R2(-1.6,-32,3.2,12,hair);R2(-1.6,-32,1.2,12,hairD);R2(-2,-33.4,4,1.6,'#c02818')}
  else if(hs===1){R2(-6.5,-38.6,13,10,hair);R2(-6.5,-38.6,13,2,hairL);R2(-6.9,-30,2.2,3.4,hair);R2(-6.3,-27,1.8,2.6,hairD);R2(-3.4,-29.4,1.8,3,hairD);R2(-.9,-28.6,1.8,3.4,hair);R2(1.6,-29.4,1.8,2.6,hairD);R2(4.4,-30,2.2,3.4,hair);R2(4.9,-27,1.6,2.4,hairD)}
  else if(hs===2){R2(-6.5,-38.6,13,8,hair);R2(-4,-41,2,3,hair);R2(-1,-42,2,4,hair);R2(2,-41,2,3,hair);R2(-6.5,-38.6,13,1.6,hairL)}
  else if(o.sex==='F'){R2(-6.5,-38.6,13,8.2,hair);R2(-6.5,-38.6,13,2,hairL);R2(-5.6,-30.6,3.4,1.4,hairD);R2(-1.8,-30,3.6,1.6,hairD);R2(2.2,-30.6,3.4,1.4,hairD)}else{R2(-6.5,-38.6,13,8.6,hair);R2(-2.6,-38.6,5.2,.85,hairL);R2(-6.5,-32,2,3,hairD);R2(4.5,-32,2,3,hairD);R2(-6.5,-30.7,13,.8,hairD);R2(-1.1,-30,2.2,.9,hairD)}return}
 /* de frente o de lado: base con borde superior apenas curvo, luz y mechones */
 if(d===1||d===3){/* pelo de perfil en todos los estilos: masa
    sobre la nuca y la copa, flequillo hacia donde miro y frente
    despejada, como en mis referencias. Antes solo el corto tenia
    perfil; el largo, la coleta y las puntas usaban el pelo de
    frente con mechones a ambos lados de la cara. */
  const sg=d===1?1:-1;
  R2(-5.6,-38.9,11.2,1.1,hair);                    /* copa */
  R2(-6.4,-37.9,12.8,2.3,hair);
  R2(sg>0?-6.4:2.6,-38.7,3.8,7.6,hair);           /* nuca */
  R2(sg>0?3.2:-6.4,-36.2,3.2,1.6,hair);           /* flequillo */
  R2(sg>0?5.2:-6.4,-34.9,1.2,1.3,hair);           /* punta */
  R2(sg>0?-3.2:1.4,-38.6,5,.9,hairL);             /* brillo */
  R2(sg>0?-6.4:5.5,-38.7,.9,7.6,hairD);
  if(hs===1){/* largo: melena por la espalda hasta el hombro */
   R2(sg>0?-6.8:4.2,-35.5,2.6,10.5,hair);
   R2(sg>0?-6.8:5.9,-35.5,.9,10.5,hairD);
   R2(sg>0?-6.4:4.6,-25.6,1.8,1.6,hairD);
   R2(sg>0?4.6:-6.2,-34.6,1.6,4.6,hair)}
  else if(hs===4){/* coleta colgando por la espalda */
   R2(sg>0?-8.6:5.8,-37.6,2.8,1.6,'#c02818');
   R2(sg>0?-8.2:5.8,-36.2,2.4,11,hair);
   R2(sg>0?-8.2:7.3,-36.2,.9,11,hairD)}
  else if(hs===2){/* puntas hacia arriba y atras */
   R2(sg>0?-5.4:3.4,-41.2,2,3.2,hair);
   R2(-1.2,-42.3,2.2,4.2,hair);
   R2(sg>0?2.6:-4.6,-40.8,2,2.8,hair)}
  else if(o.sex==='F'){R2(sg>0?-6.4:4.9,-35.4,1.5,5.4,hair)}
  else R2(sg>0?-4.4:3.2,-35.3,1.2,3,hair);        /* patilla */
  return}
 else{peloBaseV2(c,cx,gy,s,TX,ox,oy,sq,hair,hairL,hairD,o.lean||0);
 if(hs===4){/* la coleta cuelga por la espalda: de perfil va al
   lado contrario de donde miro, no sobre la cara */
  const tx=d===1?-7.8:5.4;
  R2(tx-.4,-37.5,2.8,1.6,'#c02818');R2(tx,-36,2.4,11,hair);R2(tx,-36,1,11,hairD);
  R2(-6.5,-35.2,1.7,3,hair);R2(4.8,-35.2,1.7,3,hair)}
 if(hs===1){R2(-6.5,-35.2,1.9,3.2,hair);R2(-6.9,-32.4,1.9,3,hair);R2(-6.3,-29.8,1.8,2.8,hairD);R2(-6.8,-27.4,1.5,1.8,hair);R2(4.6,-35.2,1.9,3.2,hair);R2(5,-32.4,1.9,3,hair);R2(4.5,-29.8,1.8,2.8,hairD);R2(5,-27.4,1.5,1.8,hair);R2(-6.5,-35.2,1.9,2,hairL);R2(4.6,-35.2,1.9,2,hairL);R2(-4.5,-38.2,1.1,2.6,hairD);R2(3.4,-38.2,1.1,2.6,hairD)}
 else if(hs===2){R2(-4,-41,2,3.4,hair);R2(-1,-42.2,2,4.4,hair);R2(2,-41,2,3.4,hair);R2(-1,-42.2,2,1.2,hairL);R2(-6.5,-35.2,1.7,3,hair);R2(4.8,-35.2,1.7,3,hair)}
 else if(o.sex==='F'){R2(-6.5,-35.2,1.9,5.6,hair);R2(4.6,-35.2,1.9,5.6,hair);R2(-6.3,-30.2,1.7,1.4,hairD);R2(4.8,-30.2,1.7,1.4,hairD);R2(-5.6,-34.8,5.4,1.3,hair);R2(-1.4,-34.2,4.6,1.1,hair);R2(2.4,-33.8,3.2,1,hair);R2(-4.5,-38.2,1.1,2.4,hairD);R2(3.4,-38.2,1.1,2.4,hairD)}else{const _fx=(d===2&&typeof o.dir8==='number')?[0,.71,1,.71,0,-.71,-1,-.71][o.dir8]*1.1:0;R2(-4.5,-38.2,1.1,2.6,hairD);R2(-0.5,-38.4,1.1,2.8,hairD);R2(3.4,-38.2,1.1,2.6,hairD);R2(-6.5,-35.2,1.7,3.6,hair);R2(4.8,-35.2,1.7,3.6,hair);R2(-5.5+_fx,-34.6,2.4,1.2,hair);R2(-1.2+_fx,-34.6,2.8,0.9,hair);R2(2.9+_fx,-34.6,2.4,1.4,hair)}
 /* Acabado 2026-12-18: brillo y mechones segun mi color de pelo, en
    cualquier estilo, sin tocar las capas del creador. */
 if(o.pl&&d!==1&&d!==3){R2(-3.4,-38.4,5.2,.8,hairL);R2(3.8,-38.4,2.4,1.3,hairD);R2(-6.2,-38.4,1.8,1.3,hairD)}}}
/* Mi antorcha en mano usa el mismo sprite de siempre
   (assets/images/antorcha_mano.webp): mango y tela fijos abajo y la
   zona de llama de arriba ondulando y respirando sobre el mango, con
   chispas que suben. Al aislar este personaje la imagen quedo en
   null y la llama cayo a un dibujo simple por codigo; la vuelvo a
   cargar aqui, dentro de mi script, sin depender del anterior. */
const _v2TorchImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/webp;base64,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';return im})():null;
/* Mi bate sostenido es el mismo archivo del icono, no una imitacion
   por codigo: madera clara con vetas, mango negro acanalado y pomo.
   Lo giro para que el eje quede vertical en coordenadas locales y
   anclo el origen en el centro del mango negro; el giro de la
   direccion y del golpe lo sigue haciendo quien me dibuja, y las
   dos manos se pintan despues sobre ese mango. */
const _v2BatImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='data:image/webp;base64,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';return im})():null;
function dibujarBateIconoV2(c){
 if(!_v2BatImg||!_v2BatImg.complete||!_v2BatImg.naturalWidth)return false;
 const k=24/223; /* largo total local: 24, igual en reposo y golpe */
 c.save();c.imageSmoothingEnabled=true;c.rotate(-Math.PI/4);
 c.drawImage(_v2BatImg,-40*k,-160*k,192*k,195*k);
 c.restore();return true;
}

/* Herramienta equipada visible agarrada en su mano: pico/hacha en reposo diagonal con la cabeza arriba y
   hacia afuera, mechero con llamita, dinamita/granada/martillo.
   Coordenadas locales: (0,0) = mano; side 0 izquierda, 1 derecha. */
const PICO_COL_V2={picoPiedra:'#8a8a82',picoCobre:'#c87a3a',picoHierro:'#c8ccd4',picoPlata:'#e8ecf2',picoAcero:'#9ab0c4',picoOro:'#ffd166',picoCristal:'#9ad8e8'};
function dibujarHerramientaV2(c,id,side,t){
 const sg=side===0?-1:1;
 const Ln=(x1,y1,x2,y2,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.lineCap='round';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()};
 const Rc=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 if(PICO_COL_V2[id]){
  Ln(-sg*2.5,4.5,sg*5.5,-8.5,'#7a5230',2.6);Ln(-sg*2.5,4.5,sg*5.5,-8.5,'#9a6c3e',1.1);
  c.strokeStyle=PICO_COL_V2[id];c.lineWidth=2.8;c.lineCap='round';c.beginPath();
  c.moveTo(sg*5.5-8,-6.5);c.quadraticCurveTo(sg*5.5,-12.5,sg*5.5+8,-6.5);c.stroke();
  c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;c.beginPath();
  c.moveTo(sg*5.5-6,-7.6);c.quadraticCurveTo(sg*5.5,-12,sg*5.5+6,-7.6);c.stroke();
 }else if(id==='hachaPiedra'||id==='hachaHierro'||id==='hachaAcero'){
  /* Mi hacha en la mano: mango largo y visible que cruza el agarre y
     sobresale por abajo, y hoja en cuña con filo curvo. Antes la hoja
     era un rectángulo pálido con el mango casi escondido y parecía
     flotar al lado del cuerpo aunque el ancla estuviera en la mano. */
  Ln(-sg*1.5,8,sg*3.5,-10,'#5d3d20',3);Ln(-sg*1.5,8,sg*3.5,-10,'#9a6c3e',1.2);
  c.fillStyle=id==='hachaAcero'?'#aebfd2':id==='hachaHierro'?'#8b959f':'#7d7d74';c.beginPath();
  c.moveTo(sg*1,-13);c.lineTo(sg*9,-11.5);c.quadraticCurveTo(sg*11,-7.5,sg*9.5,-3.5);
  c.lineTo(sg*2,-5.5);c.closePath();c.fill();
  c.strokeStyle='rgba(30,25,20,.65)';c.lineWidth=.8;c.stroke();
  c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=1.1;c.beginPath();
  c.moveTo(sg*9,-11.2);c.quadraticCurveTo(sg*10.8,-7.5,sg*9.4,-3.8);c.stroke();
 }else if(id==='martillo'||id==='martilloPiedra'){
  Ln(-sg*2,4.5,sg*4,-7.5,'#7a5230',2.4);
  if(id==='martilloPiedra'){Rc(sg*4-5.5,-11.5,11,5,'#7d7d76');Rc(sg*4-5.5,-11.5,11,1.6,'#b8b8ae');Rc(sg*4-5.5,-7.8,11,1.3,'#55554f')}else{Rc(sg*4-5,-11,10,4.4,'#8a919c');Rc(sg*4-5,-11,10,1.4,'#c8ccd4')}
 }else if(id==='katana'){
  /* Katana de verdad («tan solo una banderita fea
     blanca»): hoja LARGA y CURVA plateada con filo claro y lomo
     oscuro, guarda redonda (tsuba) dorada y mango oscuro envuelto
     con rombos claros. Nada de triángulo blanco. */
  Ln(-sg*2.2,5.5,sg*1.6,-3.6,'#23232c',3);            /* mango oscuro */
  for(let i=0;i<4;i++){const hx=-sg*1.6+sg*i*1.05,hy=4.2-i*2.1;
   c.fillStyle='#c8b88a';c.beginPath();c.moveTo(hx,hy-1);c.lineTo(hx+.8,hy);c.lineTo(hx,hy+1);c.lineTo(hx-.8,hy);c.closePath();c.fill()} /* envoltura */
  c.fillStyle='#8a6a1e';c.beginPath();c.ellipse(sg*2,-4.2,2.6,1.5,sg*.5,0,7);c.fill();   /* tsuba */
  c.fillStyle='#d9b13b';c.beginPath();c.ellipse(sg*2,-4.6,2.2,1.1,sg*.5,0,7);c.fill();
  /* hoja curva: lomo oscuro por dentro, filo claro por fuera */
  c.fillStyle='#aeb8c4';c.beginPath();
  c.moveTo(sg*2.6,-5);c.quadraticCurveTo(sg*8.5,-13,sg*12,-23);   /* filo (borde exterior) */
  c.quadraticCurveTo(sg*7,-13.5,sg*.6,-6.2);c.closePath();c.fill();  /* lomo de vuelta */
  c.strokeStyle='#ffffff';c.lineWidth=1.1;c.beginPath();
  c.moveTo(sg*2.6,-5);c.quadraticCurveTo(sg*8.5,-13,sg*12,-23);c.stroke(); /* filo brillante */
  c.strokeStyle='#6e7884';c.lineWidth=1;c.beginPath();
  c.moveTo(sg*1.2,-6);c.quadraticCurveTo(sg*6.4,-13.6,sg*11,-22);c.stroke(); /* línea del lomo */
  c.fillStyle='rgba(255,255,255,.55)';c.beginPath();
  c.moveTo(sg*3,-5.6);c.quadraticCurveTo(sg*8,-12.6,sg*11.2,-21.8);
  c.quadraticCurveTo(sg*7.2,-13,sg*2,-6.4);c.closePath();c.fill();     /* brillo de la hoja */
 }else if(id==='machete'){
  /* Machete de verdad («una banderita fea»):
     hoja ANCHA y corta plateada con panza y punta curva, filo claro
     por el borde exterior, lomo oscuro y mango oscuro con pomo. */
  Ln(-sg*2.2,5.5,sg*1.4,-2.6,'#2c2118',3.2);                 /* mango oscuro */
  c.fillStyle='#4a3421';c.beginPath();c.ellipse(-sg*2.4,6,1.7,1.4,0,0,7);c.fill(); /* pomo */
  c.fillStyle='#9aa6b2';c.beginPath();                        /* hoja ancha */
  c.moveTo(sg*1.2,-3.4);
  c.quadraticCurveTo(sg*6.5,-8.5,sg*9,-15.5);                 /* filo con panza */
  c.quadraticCurveTo(sg*9.6,-17.5,sg*7.6,-17.8);              /* punta curva */
  c.quadraticCurveTo(sg*4.5,-12,sg*-.6,-5.2);                 /* lomo de vuelta */
  c.closePath();c.fill();
  c.strokeStyle='#ffffff';c.lineWidth=1.2;c.beginPath();      /* filo brillante */
  c.moveTo(sg*1.2,-3.4);c.quadraticCurveTo(sg*6.5,-8.5,sg*9,-15.5);c.stroke();
  c.strokeStyle='#5e6872';c.lineWidth=1.1;c.beginPath();      /* lomo oscuro */
  c.moveTo(sg*-.2,-5);c.quadraticCurveTo(sg*4.2,-11.6,sg*7.4,-17.2);c.stroke();
  c.fillStyle='rgba(255,255,255,.45)';c.beginPath();          /* brillo */
  c.moveTo(sg*1.6,-4.2);c.quadraticCurveTo(sg*6,-9,sg*8.2,-15);
  c.quadraticCurveTo(sg*5,-10.4,sg*.6,-5.6);c.closePath();c.fill();
 }else if(id==='cuchilloCaza'||id==='cuchilloPiedra'){
  /* Cuchillo en reposo con hoja y filo, no triángulo (2026-12-17). */
  Ln(-sg*2,5,sg*1.6,-2.4,'#2c2118',2.8);
  c.fillStyle=id==='cuchilloPiedra'?'#8a8a82':'#aeb8c4';c.beginPath();
  c.moveTo(sg*1.4,-3.2);c.quadraticCurveTo(sg*5,-7.5,sg*7,-13);
  c.quadraticCurveTo(sg*4,-8.6,sg*-.2,-4.6);c.closePath();c.fill();
  c.strokeStyle='#ffffff';c.lineWidth=1;c.beginPath();
  c.moveTo(sg*1.4,-3.2);c.quadraticCurveTo(sg*5,-7.5,sg*7,-13);c.stroke();
  c.strokeStyle=id==='cuchilloPiedra'?'#5e5e56':'#6e7884';c.lineWidth=1;c.beginPath();
  c.moveTo(sg*.2,-4.4);c.quadraticCurveTo(sg*3.8,-8.4,sg*6.2,-12.2);c.stroke();
 }else if(id==='bate'){
  if(!dibujarBateIconoV2(c)){ /* solo mientras carga el icono */
   Ln(-sg*2,5,sg*2,-6,'#a8804a',2.6);c.fillStyle='#c49a5a';c.beginPath();c.ellipse(sg*3,-9,2.6,5,sg*.2,0,7);c.fill()}
 }else if(id==='hachaCombate'){
  /* Mi hacha de combate en las manos: misma lectura que las demás
     hachas pero más grande, mango oscuro largo y hoja en cuña. */
  Ln(-sg*2,9,sg*4,-12,'#3a2410',3.2);Ln(-sg*2,9,sg*4,-12,'#6e4a26',1.3);
  c.fillStyle='#7e8894';c.beginPath();
  c.moveTo(sg*1,-15);c.lineTo(sg*11,-13);c.quadraticCurveTo(sg*13,-8,sg*11,-3.5);
  c.lineTo(sg*2,-6.5);c.closePath();c.fill();
  c.strokeStyle='rgba(25,22,20,.7)';c.lineWidth=.9;c.stroke();
  c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=1.2;c.beginPath();
  c.moveTo(sg*11,-12.7);c.quadraticCurveTo(sg*12.8,-8,sg*10.9,-3.9);c.stroke();
 }else if(id==='mechero'){
  Rc(-2.2,-4.6,4.4,6.4,'#8a919c');Rc(-2.2,-4.6,4.4,1.4,'#c8ccd4');Rc(-1.4,-6.4,2.8,2,'#5d5850');
  if(!(typeof P!=='undefined'&&P&&P.mecheroOn))return;
  const fl=Math.sin((t||0)*11)*0.7;
  c.fillStyle='#e8742c';c.beginPath();c.ellipse(fl*.4,-9.4,1.9,3.1,fl*.08,0,7);c.fill();
  c.fillStyle='#ffd166';c.beginPath();c.ellipse(fl*.5,-9,1,2,fl*.08,0,7);c.fill();
 }else if(id==='dinamita'){
  for(const dx of[-3.4,-0.4,2.6]){Rc(dx,-7.5,2.7,9,'#b83a2e');Rc(dx,-7.5,2.7,1.4,'#d8543e')}
  Rc(-4,-4.4,9.6,1.7,'#3a2a18');
 }else if(id==='granada'){
  c.fillStyle='#4d6e38';c.beginPath();c.arc(0,-3.4,4.2,0,7);c.fill();
  c.fillStyle='#6d9a50';c.beginPath();c.arc(-1.4,-4.8,1.7,0,7);c.fill();
  Rc(-1.4,-9.4,2.8,2.6,'#8a919c');
 }
}
let _v2Cv=null,_v2Tint=null;
function dibujarFiguraV2(c,cx,gy,s,e,o){
 /* Mi apariencia sale del creador nuevo: ya no fuerzo un fijo. */
 /* Acabado 2026-12-18: me dibujo igual que siempre (mismas capas,
    animaciones y creador) en un lienzo aparte y le pongo contorno
    oscuro fino a la silueta para separarme del cesped, como los
    arboles. Reversible: quitar esta envoltura y el bloque de
    acabado devuelve el dibujo anterior tal cual. */
 if(o.pl&&!o._fx){
  const W=Math.ceil(110*s),H=Math.ceil(88*s),ax=W/2,ay=H-Math.ceil(10*s);
  if(!_v2Cv){_v2Cv=document.createElement('canvas');_v2Tint=document.createElement('canvas')}
  if(_v2Cv.width!==W||_v2Cv.height!==H){_v2Cv.width=W;_v2Cv.height=H;_v2Tint.width=W;_v2Tint.height=H}
  const fc=_v2Cv.getContext('2d');fc.setTransform(1,0,0,1,0,0);fc.clearRect(0,0,W,H);fc.imageSmoothingEnabled=false;
  /* El dibujo interior va en un lienzo aparte: le paso cuanto hay que
     sumar a sus coordenadas para que el registro de la llama de la
     antorcha, el reflector de la linterna y la punta del canon queden
     en coordenadas de pantalla. Sin esto se registraban en coords del
     lienzo chiquito y su luz caia en una esquina, mas lejos del
     personaje entre mas alejaba el zoom. */
  dibujarFiguraV2(fc,ax,ay,s,e,{...o,_fx:1,_regDx:cx-ax,_regDy:gy-ay});
  const tc=_v2Tint.getContext('2d');tc.setTransform(1,0,0,1,0,0);tc.clearRect(0,0,W,H);
  tc.drawImage(_v2Cv,0,0);tc.globalCompositeOperation='source-in';
  tc.fillStyle='rgba(24,16,9,.85)';tc.fillRect(0,0,W,H);tc.globalCompositeOperation='source-over';
  sombraV2(c,cx,gy,s*0.75);
  const d=s>=2?2:1,ox=Math.round(cx-ax),oy=Math.round(gy-ay);
  c.imageSmoothingEnabled=false;
  c.drawImage(_v2Tint,ox-d,oy);c.drawImage(_v2Tint,ox+d,oy);
  c.drawImage(_v2Tint,ox,oy-d);c.drawImage(_v2Tint,ox,oy+d);
  c.drawImage(_v2Cv,ox,oy);
  return;
 }
 const KS=0.75,lo=Math.round(Math.sin(e.ph)*2),hit=o.hit,zm=o.zm?1:0;
 /* Giro en 8 direcciones (solo jugador): todo el cuerpo gira hacia el
    cursor. d8: 0 arriba,1 arriba-derecha,2 derecha,3 abajo-derecha,
    4 abajo,5 abajo-izquierda,6 izquierda,7 arriba-izquierda.
    El cuerpo se estrecha de perfil/diagonal y se inclina hacia donde
    mira; de espaldas el torso/piernas se dibujan por detrás. */
 const pl0=o.pl?1:0,d8=(pl0&&o.dir8!==undefined)?o.dir8:null;
 let d=e.dir;if(d8!==null)d=[0,0,1,2,2,2,3,0][d8];
 const fx8=d8!==null?[0,.71,1,.71,0,-.71,-1,-.71][d8]:0;
 const lean8=(d8!==null&&o.lean!==undefined)?o.lean:fx8,sq8=(d8!==null&&o.squash)?o.squash:1;
 /* Perfil verdadero (izquierda/derecha): geometria dedicada, no el
    frente estrechado. Torso estrecho, un solo brazo visible,
    pierna lejana oculta tras la cercana y cabeza asimetrica. */
 const pf=(d===1||d===3),sgP=d===3?-1:1;
 /* Mi cuerpo al 72 % bajo la cabeza: las posiciones y los anchos
    de torso, brazos y piernas se estrechan; mi cabeza, mi pelo,
    mi casco y mi pechera quedan a su ancho de siempre (la pechera
    nace en y=-28,2 y el casco mas arriba, fuera del estrechado). */
 const EST=(pl0&&!pf)?0.72:1;_estV2=EST;
 const bf=y=>(pl0&&y>-27.2)?EST:1;
 const TX=(x,y)=>x*sq8*bf(y)+lean8*Math.max(0,-y)*0.055;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*sq8*bf(y)*s*KS)),Math.max(1,Math.round(h*s*KS)))};
 const Ln2=(x0,y0,x1,y1,col,t)=>{x0=Math.round(cx+TX(x0,y0)*s*KS);y0=Math.round(gy+y0*s*KS);x1=Math.round(cx+TX(x1,y1)*s*KS);y1=Math.round(gy+y1*s*KS);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;for(;;){c.fillStyle=col;c.fillRect(x0,y0,Math.max(1,Math.round(t*s*KS)),Math.max(1,Math.round(t*s*KS)));if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
 /* Sombras suaves para mi personaje: con factores fuertes el pelo
    rubio y la camisa roja se leian como manchas oscuras en el
    sprite pequeno del creador y a tamano de juego. El retrato
    grande conserva su sombreado propio, mas marcado. */
 const skin=o.skin,skinL=tonoV2(skin,pl0?.3:.28),skinD=tonoV2(skin,pl0?-.3:-.28);
 /* Con pechera o chaleco me quito la camisa: bajo la armadura
    queda solo sombra interior oscura, sin tela ni franjas de piel
    asomando por los lados; mis antebrazos siguen de piel. */
 const shirt=hit?'#e85a5a':((pl0&&o.armor)?'#2a2118':o.shirt),shirtL=tonoV2(shirt,pl0?.3:.32),shirtD=tonoV2(shirt,pl0?-.28:-.32),shirtO=tonoV2(shirt,pl0?-.45:-.58);
 const pants=o.pants,pantsL=tonoV2(o.pants,pl0?.3:.32),pantsD=tonoV2(o.pants,pl0?-.3:-.32);
 const boot=o.shoes||'#241b12',bootL=tonoV2(boot,.35),bootDv2=tonoV2(boot,-.45),stain='#5c2b20',hairD=tonoV2(o.hair,-.4);
 const pl=o.pl?1:0,rec=pl?(o.rec||0):0,gunSide=(o.gunHand===0?0:1);
 const sw=Math.sin(e.ph),liftAmp=zm?(e.t===1?4.4:3.4):(pl&&o.run?5:3.4),liftL=Math.max(0,sw)*liftAmp,liftR=Math.max(0,-sw)*liftAmp,bob=-Math.abs(sw)*(zm?0.9:(pl&&o.run?1.3:0.9)),hipY=-14+bob;const stride=zm?sw*1.8:0;
 /* Fase 4: inclinación del tronco al moverse (más al correr) y empuje
    hacia atrás al disparar. */
 const hurtK=pl?(o.hurt||0):0,useK=(pl&&o.use>=0&&!(o.axeT>=0&&o.axeT<.52)&&!(o.hammerT>=0&&o.hammerT<.44))?Math.sin(o.use*Math.PI):0;
 const minePh=(pl&&o.mining!==undefined)?o.mining:-1;
 let mGx=0,mGy=0,mNx=1,mNy=0,mHx=0,mHy=0;
 const mineK=minePh<0?0:(minePh<=0.8?Math.sin(minePh/0.8*Math.PI/2):1-(minePh-0.8)/0.2*0.6);
 /* Tala con hacha (2026-12-10), patrón del pico: sprite rígido de
    tamaño constante y ambos brazos al mango. Poses/tiempos tipo
    Stardew Valley (5 frames por dirección): preparación aguantada
    con el hacha detrás/sobre el hombro (50-150 ms, mango a +130°),
    sobre la cabeza (+80°, 40 ms), descenso rapidísimo (+20° a los
    215 ms), impacto aguantado (-35°, 230-430 ms, torso inclinado
    hacia el árbol) y recuperación (+5°, hasta 520 ms). El golpe
    real (sonido/astillas/temblor) llega a los 230 ms, justo en el
    frame de impacto: lo demora axeSwing() en combat.js.
    Ángulo del mango: 0° = horizontal hacia el árbol, + = hacia
    arriba. En pantalla se mezcla la vista lateral (este/oeste)
    con la de norte/sur (la altura se ve hacia arriba y el alcance
    se desplaza en la dirección de mirada), para las 8 direcciones. */
 const axeT=(pl&&o.axeT!==undefined)?o.axeT:-1;
 const axeOn=axeT>=0&&axeT<.62&&minePh<0; /* aguanto la pose hasta la cadencia: entre golpe y golpe no reaparecen las herramientas en reposo */
 let axePose=null;
 if(axeOn){
  const afx=Math.cos(o.a||0),afy=Math.sin(o.a||0);
  const KT=[0,.05,.15,.19,.215,.23,.43,.52];
  const KTH=[70,130,130,80,20,-35,-35,5];          /* ángulo del mango */
  const KGX=[-2,-6,-6,2,8,13,13,7];                /* agarre: x = KGX*afx */
  const KGY=[-4,-7,-7,-11,-6,-1,-1,1];             /* agarre: y base */
  const KGYF=[0,2,2,2,4,7,7,3];                    /* agarre: y += KGYF*afy */
  const KLX=[0,-2,-2,0,2,3.2,3.2,1];               /* inclinación torso x */
  const KCR=[0,0,0,.5,1.5,2.5,2.5,1];              /* agache */
  let ki=0;while(ki<KT.length-2&&Math.min(axeT,.52)>KT[ki+1])ki++;
  let kk=(Math.min(axeT,.52)-KT[ki])/(KT[ki+1]-KT[ki]);kk=Math.max(0,Math.min(1,kk));
  kk=(ki===3||ki===4)?kk*kk:kk*kk*(3-2*kk);        /* descenso: acelera */
  const L=(arr)=>arr[ki]+(arr[ki+1]-arr[ki])*kk;
  const th=L(KTH);
  const phiX=afx>=0?-th:180+th;
  const phiN=th>=80?-90-(th-80)*.3:(th>=20?-90+(80-th)*.2:-78+(20-th)*.18);
  const phiS=th>=80?-55-(th-80)*.4:(th>=20?-55+(80-th)*1.08:10+(20-th)*1.0);
  const phiY=afy>=0?phiS:phiN;
  const wy=Math.abs(afy)/(Math.abs(afx)+Math.abs(afy)||1);
  let dphi=phiY-phiX;while(dphi>180)dphi-=360;while(dphi<-180)dphi+=360;
  /* Mirando hacia arriba uso siempre la pose norte pura: antes
     mezclaba con la lateral y mover apenas el cursor cruzando el
     norte barria el hacha de un lado al otro del cuerpo. */
  const norte=d===0;
  const phi=(norte?phiN:phiX+dphi*wy)*Math.PI/180;
  axePose={th,phi,ux:Math.cos(phi),uy:Math.sin(phi),afx:norte?1:afx,afy,
   gx:norte?0:L(KGX)*afx*.62,gy:-23+L(KGY)+L(KGYF)*(norte?-1:afy), /* agarre cerca del pecho: el filo llega al tronco sin estirarme los brazos */
   leanX:norte?0:L(KLX)*afx,leanY:(norte?-1:afy)*(ki>=5?1.6:0.6),crouch:L(KCR)};
 }
 const lx=pl?((o.mvx||0)*(o.run?1.8:1)-Math.cos(o.a||0)*rec*0.9+(o.hurtX||0)*hurtK*2.2+Math.sin(hurtK*22)*hurtK*0.7):0;
 /* Fase 4: quieto respira; al usar algo se agacha un poco. */
 const bob2=bob+((pl&&o.idle)?Math.sin((o.t||0)*2)*0.45:0)+useK*1.6+mineK*3+(axePose?axePose.crouch:0);
 const B=(x,y,w,h,col)=>{if(pf&&w>10){const _c=x+w/2;w=9.8;x=_c-w/2}
  R2(x+lx+mineK*((o.mineDx||0)>=0?4:-4)+(axePose?axePose.leanX:0),y+bob2+(axePose?axePose.leanY:0),w,h,col)};
 if(!o._fx)sombraV2(c,cx,gy,s*KS);
 /* Piernas: caminan con elevación y balanceo; la de zombi arrastra y una va rota */
 /* La rayita clara del pantalon va centrada en cada pierna: antes
    iba pegada al borde exterior de cada una y al girar se leia
    como si las piernas apuntaran hacia afuera. La pierna lejana
    va mas oscura para que de perfil se solapen, como en mis
    referencias, en vez de dos columnas iguales. */
 function leg(x,top,bottom,flip,lejos){const len=bottom-top,bs=zm?0:(o.bottomStyle||0);
  if(pf){/* pierna de perfil estrecha; la lejana mas estrecha y
     oscura, casi toda tapada por la cercana */
   const kw=lejos?.6:.8,cxL=x+2.6;
   const pa=lejos?pantsD:pants,paL=lejos?pants:pantsL,paD=lejos?tonoV2(pants,-.62):pantsD;
   if(bs===3){R2(cxL-2.6*kw,top+3,5.2*kw,Math.max(1,len-6.6),skinD);
    R2(cxL-2.2*kw,top+3,4.4*kw,Math.max(1,len-7),lejos?skinD:skin)}
   else{R2(cxL-3.4*kw,top,6.8*kw,len,paD);
    R2(cxL-2.6*kw,top,5.2*kw,Math.max(1,len-2.6),pa);
    R2(cxL-.6*kw,top+0.8,1.2*kw,Math.max(1,len-6),paL)}
   botaV2(c,cx,gy,s,TX,x,bottom,lejos?bootDv2:boot,lejos?boot:bootL,bootDv2,d,fx8,lejos);
   return}
  const pa=lejos?pantsD:pants,paL=lejos?pants:pantsL,paD=lejos?tonoV2(pants,-.62):pantsD;
  if(bs===3){R2(x,top+3,5.2,Math.max(1,len-6.6),skinD);R2(x+0.4,top+3,4.4,Math.max(1,len-7),lejos?skinD:skin)}
  else if(bs===1){R2(x,top,5.2,len,paD);R2(x+0.4,top,4.4,Math.max(1,len-2.6),pa);R2(x+2.1,top+0.8,1,Math.max(1,len-6),paL)}
  else if(bs===2){R2(x-1.1,top,7.4,len,paD);R2(x-0.3,top,5.8,Math.max(1,len-2.6),pa);R2(x+2.1,top+0.8,1.2,Math.max(1,len-6),'#f0e8d8');R2(x-1.1,bottom-5.2,7.4,1.8,paD)}
  else{R2(x-0.8,top,6.8,len,paD);R2(x,top,5.2,Math.max(1,len-2.6),pa);R2(x+2,top+0.8,1.2,Math.max(1,len-6),paL);
   if(d===0){R2(x+0.9,top+1.1,3.4,2.1,tonoV2(pants,-.24));R2(x+0.9,top+1.1,3.4,.45,paL)}} /* bolsillo trasero */
  botaV2(c,cx,gy,s,TX,x,bottom,lejos?bootDv2:boot,lejos?boot:bootL,bootDv2,d,fx8,lejos)}
 function legZmL(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,len,pantsD);R2(x,top,5.2,Math.max(1,len-2.6),pants);R2(x+2,top+0.8,1.2,Math.max(1,len-6),pantsL);botaV2(c,cx,gy,s,TX,x,bottom,'#1d1a20','#3a3542','#0f0d12',d,fx8)}
 function legZmR(x,top,bottom){const len=bottom-top;R2(x-0.8,top,6.8,Math.max(1,len-5.5),pantsD);R2(x,top,5,Math.max(1,len-8),pants);R2(x+0.8,bottom-5.5,1.4,1.2,pants);R2(x+3.4,bottom-5.5,1.4,1.6,pants);R2(x+0.2,bottom-5.2,4.6,3,skinD);R2(x,bottom-2.4,5.2,2.4,skin);R2(x+0.4,bottom-0.9,0.9,0.9,skinD);R2(x+2.1,bottom-0.9,0.9,0.9,skinD);R2(x+3.8,bottom-0.9,0.9,0.9,skinD)}
 if(e.dm&&e.dm.leg){if(zm)legZmL(-6.4,hipY,-liftL);else leg(-6.4,hipY,-liftL,false);R2(1,-8,3,3,pants)}
 else if(zm){legZmL(-6.4+stride,hipY,-liftL);legZmR(1.2-stride,hipY,-liftR)}
 else{/* De perfil las piernas se solapan y la cercana va hacia
   donde miro; de frente y espaldas van separadas bajo la cadera.
   Antes las dos columnas quedaban iguales en las 8 direcciones. */
  const sep=3.8*(1-.74*Math.abs(fx8)),off=fx8*1.1;
  const st8=(pl0&&!o.idle)?sw*fx8*2.6:0;
  const lxL=off-sep-2.6+st8,lxR=off+sep-2.6-st8,topL=hipY+mineK*4;
  if(fx8>0.2){leg(lxL,topL,-liftL,false,true);leg(lxR,topL,-liftR,true,false)}
  else if(fx8<-0.2){leg(lxR,topL,-liftR,true,true);leg(lxL,topL,-liftL,false,false)}
  else{leg(lxL,topL,-liftL,false,false);leg(lxR,topL,-liftR,true,false)}if(!zm&&(o.bottomStyle||0)===3){if(pf){const _sg=sgP;
    R2(_sg*.6-4.6,hipY+mineK*3-3.4,9.2,2.2,pants);
    R2(_sg*.8-5.4,hipY+mineK*3-1.4,10.8,2.2,pants);
    R2(_sg*1-6.2,hipY+mineK*3+0.6,12.4,2,pantsD);
    R2(_sg*.6-4.6,hipY+mineK*3-3.4,9.2,.8,pantsL)}
   else{R2(-7.4,hipY+mineK*3-3.4,14.8,2.2,pants);R2(-8.4,hipY+mineK*3-1.4,16.8,2.2,pants);R2(-9.4,hipY+mineK*3+0.6,18.8,2,pantsD);R2(-7.4,hipY+mineK*3-3.4,14.8,.8,pantsL);R2(-3.4,hipY+mineK*3-1.2,1.2,3.6,pantsD);R2(2.2,hipY+mineK*3-1.2,1.2,3.6,pantsD)}}}
 /* Brazo izquierdo: cuelga y se balancea (o va hacia adelante con el puño / zombi) */
 const asw=sw*(zm?1.5:(pl&&o.run?1.7:0.9));
 /* Arma de DOS manos (2026-12-12): sostenida con ambas manos apuntando
    al frente; los brazos NO se balancean al caminar/correr (las piernas
    sí, normal). Vale para las de fuego con hands:2 en WP y para el bate
    y el hacha de combate. La katana es de una mano y no entra. */
 const melee2=pl&&(o.tool0==='bate'||o.tool0==='hachaCombate'||o.tool1==='bate'||o.tool1==='hachaCombate')?((o.tool0==='bate'||o.tool0==='hachaCombate')?o.tool0:o.tool1):null;
 const twoH=pl&&!axeOn&&minePh<0&&((o.gun&&typeof WP!=='undefined'&&WP[o.wi]&&WP[o.wi].hands===2)||!!melee2);
 const pump=(pl&&!o.idle&&!twoH)?sw*(o.run?3.2:2.2):0,raise=(pl&&!o.idle&&!twoH)?(o.run?3.4:2.2):0;
 /* Cuchillo de piedra/caza (2026-12-13): en la mano va en MODO ATAQUE,
    brazo levantado y un poco flexionado, sin balanceo al caminar; al
    golpear, puñalada: el brazo se extiende horizontal hacia el enemigo
    (dirección de apuntado) con el cuchillo visible en la mano. */
 const _isKnife=id=>id==='cuchilloPiedra'||id==='cuchilloCaza';
 const knifeSide=[0,1].map(sd=>{const tid=sd===0?o.tool0:o.tool1;
  if(!pl||axeOn||minePh>=0||twoH||!_isKnife(tid))return null;
  if(o.gun&&o.gunHand===sd)return null; /* esa mano lleva el arma de fuego */
  const stab=(o.knifeT>=0&&o.knifeT<.42&&o.knifeHand===sd&&o.knifeId===tid);
  const a=stab?(o.knifeAim!==undefined?o.knifeAim:(o.a||0)):(o.a||0);
  const ux=Math.cos(a),uy=Math.sin(a),px=-uy,py=ux,sgn=sd===0?-1:1;
  const shx=sgn*6.4+lx,shy=-24.8+bob2;
  /* guardia: codo abajo y afuera, mano levantada al frente, flexionado */
  let ex=shx+sgn*4.6+ux*1.5,ey=shy+6.2+uy*1.5;
  let hx=shx+ux*7.5+px*sgn*2.2,hy=shy+uy*7.5+py*sgn*2.2-1.5;
  let ext=0;
  if(stab){const kt=o.knifeT;
   /* 0-.07 recoge, .07-.16 estocada, .16-.22 aguanta, .22-.36 vuelve */
   ext=kt<.07?-0.35*(kt/.07):kt<.16?-0.35+1.35*((kt-.07)/.09):kt<.28?1:1-(kt-.28)/.14;
   ext=Math.max(-0.35,Math.min(1,ext));
   const reach=7.5+ext*9.5;
   hx=shx+ux*reach;hy=shy+uy*reach;
   const bend=Math.max(0,1-ext)*3.2; /* al extender, el codo se alinea: brazo recto */
   ex=shx+ux*reach*.52+px*sgn*bend;ey=shy+uy*reach*.52+py*sgn*bend+Math.max(0,1-ext)*2.5;
  }
  return{tid,stab,ext,a,ux,uy,px,py,sgn,shx,shy,ex,ey,hx,hy};
 });

 /* Brazos como en mis referencias cenitales: manga del hombro al
    codo y antebrazo de piel hasta la mano, con el brazo lejano
    mas oscuro y detras del torso y el cercano delante. Antes eran
    bloques rectangulares a los lados: de perfil la mano quedaba
    flotando lejos del hombro y caminando la manga lejana se leia
    como una aleta o mochila detras del torso. */
 const brazosCercanos=[];
 const brazoLejos=side=>fx8>0.2?side===0:fx8<-0.2?side===1:false;
 function brazoNatural(side,hx,hy,lejos,mano){
  const sg=side===0?-1:1;
  const shx=(pf?sgP*1.4:sg*6.6)+lx,shy=-24.6+bob2;
  const ex=(shx+hx)/2+sg*.7,ey=(shy+hy)/2+1.1;
  brazoV2(c,cx,gy,s,TX,shx,shy,ex,ey,3.7,lejos?shirtD:shirt,lejos?shirt:shirtL);
  brazoV2(c,cx,gy,s,TX,ex,ey,hx,hy,3.0,lejos?skinD:skin,lejos?skinD:skin);
  if(mano==='abierta')manoAbiertaV2(c,cx,gy,s,TX,hx,hy,sg,lejos?skinD:skin,skinD);
  else if(mano==='cerrada')manoV2(c,cx,gy,s,TX,hx,hy,lejos?skinD:skin,skinD);
 }
 /* Brazo de largo fijo para pico, hacha y martillo: manga y
    antebrazo miden siempre lo mismo y solo cambia el codo. Antes
    dibujaba una linea recta del hombro al agarre, y como el agarre
    seguia la punta de la herramienta, los brazos se alargaban el
    doble al golpear. */
 function brazoFijo(side,hx,hy,lejos,soloManga){
  const sg=side===0?-1:1;
  const shx=(pf?sgP*1.4:sg*6.6)+lx,shy=-24.6+bob2;
  let dx=hx-shx,dy=hy-shy,d=Math.hypot(dx,dy)||1;
  const maxD=9.8;
  if(d>maxD){hx=shx+dx/d*maxD;hy=shy+dy/d*maxD;dx=hx-shx;dy=hy-shy;d=maxD}
  const ux=dx/d,uy=dy/d;
  let px=-uy,py=ux;
  if(px*sg+py*.7<0){px=-px;py=-py}
  const h=Math.sqrt(Math.max(0,25-(d/2)*(d/2)));
  const ex=shx+dx/2+px*h,ey=shy+dy/2+py*h;
  brazoV2(c,cx,gy,s,TX,shx,shy,ex,ey,3.7,lejos?shirtD:shirt,lejos?shirt:shirtL);
  if(!soloManga)brazoV2(c,cx,gy,s,TX,ex,ey,hx,hy,3.0,lejos?skinD:skin,lejos?skinD:skin); /* hacia arriba solo se ve parte del brazo, sin manos */
  return[hx,hy];
 }
 function brazoReposo(side){
  const sg=side===0?-1:1,moviendo=pl&&!o.idle&&!(o.use>=0);
  const balanceo=moviendo?(side===0?-sw:sw):0;
  const hx=pf?sgP*1.3+lx+balanceo*2.8
   :sg*(8.1-1.5*Math.abs(fx8))+fx8*1.4+lx+balanceo*fx8*2.6;
  const hy=-16.3+bob2+(d===0?.4:0)
   +(moviendo?(side===0?pump:-pump)*.5-raise*.3:0);
  const lejos=brazoLejos(side);
  if(lejos){if(!pf)brazoNatural(side,hx,hy,true,'abierta')} /* de perfil el brazo lejano queda tapado por el torso */
  else brazosCercanos.push([side,hx,hy]);
 }
 /* Manos ocupadas: su brazo se dibuja pegado a lo que sostiene,
    no colgando aparte con la herramienta flotando al lado. */
 const manoOcupada=side=>{
  if(!pl||axeOn||minePh>=0||twoH)return true;
  if(knifeSide[side])return true;
  if(o.punchT>=0&&o.punchT<.34&&(o.punchHand===side||o.punchHand===2))return true; /* esa mano va en el puñetazo (2 = ambos, sacudiendo arbol) */
  if(o.gun&&gunSide===side)return true;
  if(o.lampHand===side||o.torchHand===side)return true;
  if(o.useKind==='med'&&useK>0&&side===1)return true;
  const tid=side===0?o.tool0:o.tool1;
  return !!(tid&&(PICO_COL_V2[tid]||['hachaPiedra','hachaHierro','hachaAcero','martillo','martilloPiedra','mechero','dinamita','granada','machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(tid)));
 };
 if(o.prev){brazoNatural(0,-8.4+lx,-16.2+bob2,false,'abierta');brazoNatural(1,8.4+lx,-16.2+bob2,false,'abierta')}
 else if(!o.gun&&o.mining===undefined&&!axeOn&&!twoH){const ax=d8!==null?fx8*5:(d===1?5:d===3?-5:0),ay=d8!==null?[ -5,-3.5,0,3.5,5,3.5,0,-3.5][d8]:(d===2?5:d===0?-5:0);
  if(zm){/* zombi: brazos estirados hacia el frente; al destruir un muro golpea con ambos brazos */
   const _ph=e.atkAnim>0?1-e.atkAnim/.8:0,_st=e.atkAnim>0?Math.sin(_ph*Math.PI)*7:0;const ax2=ax+(d===1?_st:d===3?-_st:0),ay2=ay+(d===2?_st:d===0?-_st:0);
   /* antebrazo continuo del hombro a la mano: sin el puente, la
      manga, la piel y la mano quedaban como tres piezas flotando */
   brazoV2(c,cx,gy,s,TX,-8.6,-24.2,-8.2+ax2,-14.6+ay2,3.6,skin,skinL);
   brazoV2(c,cx,gy,s,TX,8.6,-24.2,8.6+ax2,-14.6+ay2,3.6,skin,skinL);
   R2(-10.9+ax2*0.4,-26.5+ay2*0.4,4.2,5,shirtD);R2(6.7+ax2*0.4,-26.5+ay2*0.4,4.2,5,shirtD);
   R2(-10.6+ax2,-22+ay2,3.6,3.4,skin);R2(7+ax2,-22+ay2,3.6,3.4,skin);
   R2(-11.4+ax2,-16.6+ay2,6.4,4.2,skin);R2(-11.4+ax2,-16.6+ay2,6.4,1.2,skinL);R2(-11.4+ax2,-12.9+ay2,1.4,2.7,skin);R2(-8.9+ax2,-12.9+ay2,1.4,3.2,skin);R2(-6.4+ax2,-12.9+ay2,1.4,2.7,skin);
   R2(5.4+ax2,-16.6+ay2,6.4,4.2,skin);R2(5.4+ax2,-16.6+ay2,6.4,1.2,skinL);R2(5.4+ax2,-12.9+ay2,1.4,2.7,skin);R2(7.9+ax2,-12.9+ay2,1.4,3.2,skin);R2(10.4+ax2,-12.9+ay2,1.4,2.7,skin)}
  else{/* quieto, caminando o corriendo: el brazo libre cuelga o
     se balancea pegado al hombro; el ocupado va con su objeto */
   if(!manoOcupada(0))brazoReposo(0);
   if((!e.dm||!e.dm.arm)&&!manoOcupada(1))brazoReposo(1)}}
 else if(!axeOn&&!twoH&&(!e.dm||!e.dm.arm)&&!manoOcupada(gunSide===1?0:1))brazoReposo(gunSide===1?0:1);
 /* Torso con luz, sombra y contorno; cinturón y bolsillo (jugador) o rotos (zombi) */
 /* Torso segun la direccion, como en mis referencias: botones,
    bolsillo y hebilla solo de frente; de perfil se ve el costado
    con su costura y el cinturon sin hebilla, y de espaldas el
    canesu y la costura central. Antes el torso de frente se
    dibujaba igual de perfil y de espaldas, con los botones y la
    hebilla flotando en el costado y en la espalda. */
 torsoV2(c,cx,gy,s,TX,lx,bob2+(axePose?axePose.leanY:0),shirtO,sq8*EST,lean8,pf?5.3:(d8!==null&&d8%2===1?6.6:7.8));
 B(-7,-26,14,12.8,shirt);
 if(d===2){B(-7,-26,5,12.8,shirtL);B(3.4,-26,3.6,12.8,shirtD)}
 else if(d===0){B(-7,-26,2.2,12.8,shirtD);B(4.8,-26,2.2,12.8,shirtD)}
 else{const sg=d===1?1:-1; /* luz hacia donde miro, sombra atras */
  B(sg>0?1.6:-4.9,-26,3.3,12.8,shirtL);B(sg>0?-4.9:3.5,-26,1.4,12.8,shirtD)}
 B(-7,-14.6,14,1.4,shirtD);
 if(zm){if(d===2){B(-4.6,-19,2.8,3.6,stain);B(-4,-16.2,1.4,1.6,stain);B(1.6,-21.5,3.2,2.4,skin);B(2.4,-19.6,1.8,1.5,skin);B(-2.2,-24.8,4.4,1.8,shirtD)}
  else if(d===0){B(-3.4,-20,2.6,3,stain);B(1.8,-18,2,2.2,shirtD)}
  else B(d===1?-4.8:2.2,-19.5,2.6,3,stain)}
 else if(d===0){/* espalda: canesu, costura central y cinturon */
  B(-7,-26,14,1.6,shirtD);B(-0.45,-24.4,.9,8.6,shirtD);
  B(-4.8,-23.4,.8,5.6,shirtD);B(4,-23.4,.8,5.6,shirtD);
  if(o.shirtStyle===2)B(-3.2,-27.6,6.4,2.4,shirtD);
  if((o.bottomStyle||0)===0&&o.sex!=='F')B(-7,-15.8,14,2.4,'#2a2018')}
 else if(d!==2){/* perfil: costura del costado y cinturon de lado */
  const sg=d===1?1:-1;
  B(sg>0?-3.2:2.4,-24.6,.8,8.8,shirtD);       /* costura trasera */
  B(sg>0?4.1:-4.9,-25.4,.8,9.6,shirtD);       /* borde del pecho */
  if((o.bottomStyle||0)===0&&o.sex!=='F')B(-7,-15.8,14,2.4,'#2a2018')}
 else{B(-2.8,-26,5.6,2.2,shirtD);B(2.2,-22.4,3.6,3.2,tonoV2(shirt,-.16));B(2.2,-22.4,3.6,1,shirtD);B(-0.45,-23,0.9,0.9,shirtO);B(-0.45,-20.4,0.9,0.9,shirtO);B(-0.45,-17.8,0.9,0.9,shirtO);if(o.shirtStyle===1){B(-.5,-26,1,10.6,shirtO);B(-3.4,-26.4,6.8,1.6,shirtD)}else if(o.shirtStyle===2){B(-3.6,-27.8,7.2,2.2,shirtD);B(-3.2,-19.8,6.4,3,shirtD);B(-3.2,-19.8,6.4,.8,shirtO)}if((o.bottomStyle||0)===0&&o.sex!=='F'){B(-7,-15.8,14,2.4,'#2a2018');B(-1.3,-15.5,2.6,1.8,'#d9b13b');B(-0.5,-15.2,1,1.2,'#8a6a1f')}}
 if(pl&&!zm){/* acabado: luz en hombros y sombra en cintura; los
    pliegues de frente no van en el costado ni en la espalda */
  B(-7,-26,14,1.5,shirtL);B(-7,-15.6,14,1.2,shirtD);
  if(d===2){B(-5.4,-23.8,1,6.4,shirtD);B(4.6,-23.8,1,6.4,shirtD);
   B(-5.4,-23.8,.45,6.4,shirtL)}
  if(d===2&&!o.beard){/* cuello de la camisa en V, sin caja de piel */
   B(-2.3,-26.4,1.5,1.9,shirtD);B(.8,-26.4,1.5,1.9,shirtD);
   B(-1.1,-26.3,2.2,1.3,skin);B(-.55,-25.2,1.1,.7,skin)}}
 for(const[_sd,_hx,_hy]of brazosCercanos)brazoNatural(_sd,_hx,_hy,false,'abierta');
 if(pl&&o.punchT>=0&&o.punchT<.34){/* puñetazo: recojo, extiendo el
    brazo hacia donde apunto con el puño cerrado y vuelvo */
  const _k=o.punchT/.34,_ext=_k<.3?-0.3*(_k/.3):_k<.55?-0.3+1.3*((_k-.3)/.25):_k<.72?1:1-(_k-.72)/.28;
  const _a=o.punchAim||0;
  const _reach=6.5+Math.max(-.3,Math.min(1,_ext))*8.5;
  for(const _hand of(o.punchHand===2?[0,1]:[o.punchHand])){const _sg=_hand===0?-1:1;
   const _shx=(pf?sgP*1.4:_sg*6.6)+lx,_shy=-24.6+bob2;
   brazoNatural(_hand,_shx+Math.cos(_a)*_reach,_shy+Math.sin(_a)*_reach+1.5,false,'cerrada')}}
 if(pl||zm){/* el hombro en pendiente tambien es del zombi; de
    perfil solo se ve el cercano: el lejano sobresalia detras del
    torso y se leia como una mochila */
  if(d!==1)hombroV2(c,cx,gy,s,TX,-1,lx,bob2,shirtD,shirt,shirtO,sq8*EST,lean8,pf);
  if(d!==3)hombroV2(c,cx,gy,s,TX,1,lx,bob2,shirt,shirtL,shirtD,sq8*EST,lean8,pf)}
 /* Coraza visible sobre el torso si la lleva equipada. */
 if(pl&&o.armor&&!dibujarPecheraFigura(c,cx,gy,s,d,TX,lx,bob2,sq8)){/* chaleco verde oliva militar como el icono de su ranura, en las 8 direcciones */
  const _pc=coloresPechera();
  B(-7.6,-26.8,15.2,11.4,_pc.borde);B(-6.8,-26,13.6,10,_pc.base);
  if(d===2){B(-6.8,-26,4.6,10,_pc.luz);B(3,-26,3.8,10,_pc.sombra);
   B(-5.6,-24.6,11.2,2.6,_pc.medio);B(-5.6,-24.6,11.2,.8,_pc.brillo);B(-2.2,-24.6,.8,2.6,_pc.sombra);B(1.4,-24.6,.8,2.6,_pc.sombra);
   B(-6.2,-20.4,5.4,3.6,_pc.borde);B(.8,-20.4,5.4,3.6,_pc.borde);
   B(-5.8,-20,4.6,3,_pc.medio);B(1.2,-20,4.6,3,_pc.base);B(-5.8,-20,4.6,1.1,_pc.luz);B(1.2,-20,4.6,1.1,_pc.medio)}
  else if(d===0){B(-6.8,-26,2.4,10,_pc.sombra);B(4.4,-26,2.4,10,_pc.sombra);B(-.5,-26,1,10,_pc.borde);
   B(-5.6,-23.4,11.2,1,_pc.sombra);B(-5.6,-20.6,11.2,1,_pc.sombra)}
  else{const sg=d===1?1:-1;B(sg>0?2.6:-6.8,-26,4.2,10,_pc.luz);B(sg>0?-6.8:3.4,-26,3.4,10,_pc.sombra);
   B(sg>0?3:-6.2,-20.4,3.2,3.4,_pc.borde);B(sg>0?3.4:-5.8,-20,2.4,2.8,_pc.medio)}
  B(-6.8,-21.6,13.6,.9,_pc.borde);B(-6.8,-17.4,13.6,1.2,_pc.borde)}
 /* Brazo derecho con el arma detallada (gira con el apuntado) o puño */
 if(o.gun&&!axeOn){const rlp=pl?(o.rlp===undefined?-1:o.rlp):-1;
  /* Recarga del LANZACOHETES: dura los 3 s del sonido
     y el gesto se lee en cenital por fases sobre rlp (0..1 = 0..3 s):
     baja el tubo (0-0,15), la mano de apoyo va a la cintura a coger el
     cohete (0,15-0,38), lo trae alineado detrás del tubo (0,38-0,62),
     lo mete empujando (0,62-0,82) y la mano vuelve al guardamanos
     mientras el tubo sube a apuntar (0,82-1). No se puede disparar
     hasta que termina: shoot ya bloquea con P.rl>0. */
  const _rkR=rlp>=0&&o.wi===11;
  const _sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
  const dip=_rkR?(_sm(rlp/0.15)-_sm((rlp-0.85)/0.15)):(rlp>=0?Math.sin(rlp*Math.PI):0);
  const _dipS=Math.cos(o.a||0)<0?-1:1; /* bajar = girar hacia el suelo, también apuntando a la izquierda */
  /* Fase 4: al recargar el arma baja; la escopeta bombea. Al disparar,
     el arma retrocede y el hombro se encoge según el arma. */
  const a=o.a+(_rkR?dip*0.88*_dipS:dip*0.85)+((pl&&o.idle&&!_rkR)?Math.sin((o.t||0)*1.7)*0.035:0)+(o.useKind==='swap'?useK*0.7:0),spump=(rlp>=0&&o.wi===1)?Math.sin(rlp*Math.PI*4)*1.3:0;
  const shx=(pf?sgP*1.6:(gunSide===0?-6.4:6.4))+lx,shy=-24.8+bob2+rec*0.9,hx=shx+Math.cos(a)*(4.5-rec*2.4+spump)+pump*0.3,hy=shy+Math.sin(a)*(4.5-rec*2.4)+dip*(_rkR?4.6:2.2)-raise*0.5-pump*0.7;
  brazoV2(c,cx,gy,s,TX,shx,shy,hx,hy,3.4,shirt,shirtL);
  const _gl0=GUN_LEN[o.wi]||14.4;
  /* Mano de apoyo SIEMPRE en el cañón/guardamanos en armas de dos manos
     (antes solo aparecía al recargar y el otro brazo colgaba y se
     balanceaba). Al recargar, esa mano trabaja sobre el arma. */
  let supX=null,supY=null,_rkShow=false,_rkCx=0,_rkCy=0;
  if(_rkR){/* mano de apoyo del lanzacohetes: cintura -> detrás del tubo -> empuja -> guardamanos */
   const _sd=Math.max(5.5,Math.min(_gl0-3.2,_gl0*.55));
   const _fore=[hx+Math.cos(a)*_sd-Math.sin(a)*1.5,hy+Math.sin(a)*_sd+Math.cos(a)*1.5];
   const _waist=[(gunSide===0?11.5:-11.5)+lx,-10.5+bob2];
   const _rear=[hx-Math.cos(a)*9.5-Math.sin(a)*4.4,hy-Math.sin(a)*9.5+Math.cos(a)*4.4];
   const _push=[hx-Math.cos(a)*2.5-Math.sin(a)*4.4,hy-Math.sin(a)*2.5+Math.cos(a)*4.4];
   const _lerp=(A,B,k)=>[A[0]+(B[0]-A[0])*_sm(k),A[1]+(B[1]-A[1])*_sm(k)];
   let _hp;
   if(rlp<0.15)_hp=_fore;
   else if(rlp<0.38)_hp=_lerp(_fore,_waist,(rlp-0.15)/0.23);
   else if(rlp<0.62)_hp=_lerp(_waist,_rear,(rlp-0.38)/0.24);
   else if(rlp<0.82)_hp=_lerp(_rear,_push,(rlp-0.62)/0.20);
   else _hp=_lerp(_push,_fore,(rlp-0.82)/0.18);
   supX=_hp[0];supY=_hp[1];
   /* el cohete aparece en la mano al cogerlo y desaparece dentro del
      tubo al terminar de meterlo (se dibuja antes que el tubo) */
   _rkShow=rlp>=0.30&&rlp<0.82;
   _rkCx=supX+Math.cos(a)*5.6;_rkCy=supY+Math.sin(a)*5.6;
   brazoV2(c,cx,gy,s,TX,(gunSide===0?6.4:-6.4)+lx,-24.8+bob2,supX,supY,3.4,shirt,shirtL);
   if(_rkShow){const _tx=_rkCx-Math.cos(a)*7.5,_ty=_rkCy-Math.sin(a)*7.5,_nx=_rkCx+Math.cos(a)*7.5,_ny=_rkCy+Math.sin(a)*7.5;
    Ln2(_tx,_ty,_nx,_ny,'#4a5a38',4.6);Ln2(_tx,_ty,_rkCx,_rkCy,'#8a9a68',2);
    Ln2(_nx-Math.cos(a)*3.6,_ny-Math.sin(a)*3.6,_nx+Math.cos(a)*2.2,_ny+Math.sin(a)*2.2,'#e8742c',3.8); /* punta naranja, bien visible */
    Ln2(_nx-Math.cos(a)*1.2,_ny-Math.sin(a)*1.2,_nx+Math.cos(a)*2.2,_ny+Math.sin(a)*2.2,'#ffd166',1.8);
    Ln2(_tx-Math.sin(a)*3.4,_ty+Math.cos(a)*3.4,_tx+Math.sin(a)*3.4,_ty-Math.cos(a)*3.4,'#2c322e',2.2)}} /* aletas */
  else if(rlp>=0){/* mano de apoyo trabajando en el arma */
   const mx2=hx+Math.cos(a)*5,my2=hy+Math.sin(a)*5+1.6+Math.sin(rlp*Math.PI*2)*1.1;
   brazoV2(c,cx,gy,s,TX,(gunSide===0?6.4:-6.4)+lx,-24.8+bob2,mx2,my2,3.4,shirt,shirtL);manoV2(c,cx,gy,s,TX,mx2,my2,skin,skinD)}
  else if(twoH){const sd=Math.max(5.5,Math.min(_gl0-3.2,_gl0*.55));
   supX=hx+Math.cos(a)*sd-Math.sin(a)*1.5;supY=hy+Math.sin(a)*sd+Math.cos(a)*1.5;
   Ln2((gunSide===0?6.4:-6.4)+lx,-24.8+bob2,supX,supY,shirt,3);
   Ln2((gunSide===0?6.4:-6.4)+lx,-25.4+bob2,supX,supY-0.6,shirtL,1)}
  const _gl=GUN_LEN[o.wi]||14.4,_gtx=Math.round(cx+TX(hx,hy)*s*KS),_gty=Math.round(gy+hy*s*KS);
  c.save();c.translate(_gtx,_gty);c.rotate(a);
  const G=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};
  /* Culata tras la mano de la empuñadura en las armas largas de dos
     manos, y rasgos propios: tubo grueso del lanzacohetes, depósito
     del lanzallamas, palas de la ballesta, cilindro del revólver. */
  if(o.wi===1||o.wi===3||o.wi===6||o.wi===7)G(-5.2,-1.1,4.6,2.3,'#5a3d22');
  else if(o.wi===2||o.wi===9)G(-3.6,-1,3.2,2,'#3a3a42');
  G(1,-1.4,_gl-5.8,2.4,'#1b1b1f');G(1,-1.4,_gl-5.8,0.8,'#55555f');G(_gl-4.8,-1,4,1.6,'#33333c');G(_gl-0.8,-0.9,1.2,1.8,'#101014');G(0,1,2.4,3,'#1b1b1f');G(3,1,1.2,1,'#0f0f12');
  if(o.wi===11){G(0.6,-2.5,_gl-3.4,5,'#3d4440');G(0.6,-2.5,_gl-3.4,1.1,'#5d6a62');G(_gl-3.6,-3.1,3,6.2,'#2c322e')}
  else if(o.wi===10){G(2.6,1,5.4,3.4,'#7a4a1e');G(2.6,1,5.4,1,'#a86a2c');G(_gl-5,-1.9,4.4,3.4,'#33333c')}
  else if(o.wi===12){G(_gl-6.4,-5.6,1.5,4.6,'#5a3d22');G(_gl-6.4,1,1.5,4.6,'#5a3d22');G(_gl-6,-5.8,0.7,11.6,'#c8ccd4')}
  else if(o.wi===5){G(2.2,-2,3,3.4,'#6a6a72');G(2.2,-2,3,0.9,'#9a9aa2')}
  else if(o.wi===7){G(3.4,1,4.6,4,'#24242a');G(5,-2.6,1.4,1.4,'#24242a')}
  else if(o.wi===8){G(1.4,-2.1,3.6,3.8,'#b83a2e');G(1.4,-2.1,3.6,1,'#d8543e')}
  dedosLocalV2(c,s,skin,skinD);
  c.restore();
  if(supX!==null)manoV2(c,cx,gy,s,TX,supX,supY,skin,skinD)
  if(pl&&!o.prev)_regMuzzle(_gtx+(o._regDx||0)+Math.cos(a)*(_gl+0.4)*s*KS-Math.sin(a)*(-0.1)*s*KS,_gty+(o._regDy||0)+Math.sin(a)*(_gl+0.4)*s*KS+Math.cos(a)*(-0.1)*s*KS,o.wi)}
 /* Minado con pico: 3 posturas (alzar, tocar, golpear) en un ciclo continuo. */
 if(pl&&o.mining!==undefined){const ph=o.mining;const tx=(o.mineDx||0),ty=(o.mineDy||-6)-6;const dl=Math.hypot(tx,ty)||1,ux=tx/dl,uy=ty/dl;const Sx=0+mineK*(tx>=0?2.5:-2.5),Sy=-22+bob2;const R0x=Sx+ux*20,R0y=Sy+uy*20+2,R1x=Sx-ux*16,R1y=Sy-30;let Ax,Ay;{const P0=[R0x,R0y],P1=[R1x,R1y],P2=[tx,ty];
 const pol=P=>({a:Math.atan2(P[1]-Sy,P[0]-Sx),r:Math.hypot(P[0]-Sx,P[1]-Sy)});
 const q0=pol(P0),q1=pol(P1),q2=pol(P2);
 const un=(a,b)=>{while(b-a>Math.PI)b-=6.2832;while(b-a<-Math.PI)b+=6.2832;return b};
 q1.a=un(q0.a,q1.a);q2.a=un(q1.a,q2.a);
 const seg=(A,B,k)=>{const e=k*k*(3-2*k),a=A.a+(B.a-A.a)*e,r=A.r+(B.r-A.r)*e;
  Ax=Sx+Math.cos(a)*r;Ay=Sy+Math.sin(a)*r};
 if(ph<0.33)seg(q0,q1,ph/0.33);
 else if(ph<0.66){const k=(ph-0.33)/0.33;seg(q1,q2,k*k)}
 else if(ph<0.8){Ax=tx+ux*2;Ay=ty+uy*2}
 else seg(q2,q0,(ph-0.8)/0.2*0.5)}const dx2=Ax-Sx,dy2=Ay-Sy,hl=Math.hypot(dx2,dy2)||1;mNx=dx2/hl;mNy=dy2/hl;mHx=Ax;mHy=Ay;mGx=Ax-mNx*16;mGy=Ay-mNy*16;
 /* El agarre queda cerca del pecho: la punta del pico llega al
    borde de la mina sin que mis brazos tengan que crecer hasta el
    centro de la mina. */
 const _gcx=lx,_gcy=-23+bob2,_gdx=mGx-_gcx,_gdy=mGy-_gcy,_gd=Math.hypot(_gdx,_gdy)||1;
 if(_gd>7.2){mGx=_gcx+_gdx/_gd*7.2;mGy=_gcy+_gdy/_gd*7.2}
 mHx=mGx+mNx*16;mHy=mGy+mNy*16}
 /* Linterna negra en la mano que la lleva (la libre si hay arma). */
 if(pl&&!axeOn&&o.lampHand!==undefined&&o.lampHand>=0){const side=o.lampHand;const fx=(side===0?-11.5:11.5)+lx,fy=-16.5+bob2;brazoNatural(side,fx,fy,brazoLejos(side),'ninguna');const _lpx=Math.round(cx+TX(fx,fy)*s*KS),_lpy=Math.round(gy+fy*s*KS);if(pl&&!o.prev)_regLamp(_lpx+(o._regDx||0)+Math.cos(o.a||0)*9.65*s*KS,_lpy+(o._regDy||0)+Math.sin(o.a||0)*9.65*s*KS);c.save();c.translate(_lpx,_lpy);c.rotate(o.a||0);const F=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x*s*KS),Math.round(y*s*KS),Math.max(1,Math.round(w*s*KS)),Math.max(1,Math.round(h*s*KS)))};F(1,-1.3,6.5,2.6,'#141418');F(1,-1.3,6.5,.8,'#3a3a42');F(7.5,-1.7,2,3.4,'#1b1b1f');F(9.2,-1.1,.9,2.2,'#ffd166');c.restore();manoV2(c,cx,gy,s,TX,fx,fy,skin,skinD)}
 /* Antorcha 1 que elegí (clásica de madera con tela
    enrollada) en la mano de su ranura, tamaño considerable pero
    proporcionado: ~23px de alto frente a ~32px del personaje
    (2/3-3/4 de su altura, nada gigante). La llama va ANIMADA:
    la zona de llama del sprite ondula y respira sobre el mango
    fijo, con chispas que suben. */
 if(pl&&!axeOn&&o.torchHand!==undefined&&o.torchHand>=0){const side=o.torchHand;
  const fx=(side===0?-11.5:11.5)+lx,fy=-15.5+bob2,tt=(o.t||0)*9+(side?2.1:0);brazoNatural(side,fx,fy,brazoLejos(side),'ninguna');if(pl&&!o.prev)_regTorch(cx+(o._regDx||0)+TX(fx,fy)*s*KS,gy+(o._regDy||0)+(fy-12)*s*KS);
  const tim=(typeof _v2TorchImg!=='undefined')?_v2TorchImg:null;
  if(tim&&tim.complete&&tim.naturalWidth){const TW=9.5,TH=23,top=fy-TH*0.74;
   const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*0.9;
   c.save();c.translate(cx+TX(fx,fy)*s*KS,gy+fy*s*KS);c.scale(s*KS,s*KS);c.rotate(Math.sin(tt*.8)*0.045+(side?0.05:-0.05));
   /* mango + tela (parte baja del sprite, fija) */
   c.drawImage(tim,0,tim.naturalHeight*0.412,tim.naturalWidth,tim.naturalHeight*0.588,-TW/2,-TH*0.74+TH*0.412,TW,TH*0.588);
   /* llama (parte alta) ondulando, solo si está encendida */
   if(P&&torchIsLit()){
   const fh=TH*0.44*(1+fl*0.10),fw=TW*(1-fl*0.05);
   c.drawImage(tim,0,0,tim.naturalWidth,tim.naturalHeight*0.429,-fw/2+sway*0.55,-TH*0.74-(fh-TH*0.44),fw,fh);
   }c.restore();
   /* chispas que suben de la llama */
   if(P&&torchIsLit())
   for(let i=0;i<3;i++){const ph=((o.t||0)*0.9+i*0.37)%1;
    R2(fx+Math.sin(ph*9+i*2.4)*2.6,top-1-ph*7,1.1,1.1,i?'#ffb03a':'#ffd166')}}
  else{const fl=Math.sin(tt)*.5+Math.sin(tt*2.7+1.3)*.35,sway=Math.sin(tt*1.9)*1.5;
   const F=(x,y,w,h,col)=>R2(fx+x,fy+y,w,h,col);
   F(-1.1,-9,2.2,10,'#4a2f16');F(-2,-11,4,2.6,'#3a2a18');
   const fh=(P&&torchIsLit())?6.4+fl*2.2:0;
   F(-2.4+sway*.4,-11-fh*.55,4.8,fh*.62,'#e8742c');
   F(-1.6+sway*.7,-11-fh*.82,3.2,fh*.55,'#f59a2a');
   F(-0.9+sway,-11-fh,1.8,fh*.5,'#ffd166')}
  manoV2(c,cx,gy,s,TX,fx,fy,skin,skinD)} /* mano que la agarra */
 if(pl&&!axeOn&&o.mining===undefined&&melee2&&twoH){/* bate/hacha de combate: UNA sola arma al frente, ambas manos en el mango */
  /* Golpe de bate: al clicar se levanta
     a un lado y barre en HORIZONTAL cruzando la dirección de mirada,
     toque o no toque enemigo. Fases sobre bateT (0..0,42 s): sale ya
     levantado (-105° del apuntado), barrido rápido hasta +70°
     (cruza el frente ~0,10 s, con el impacto/sonido del clic) y
     recuperación suave a la guardia. Las manos siguen el mango. */
  const _bt=(o.swingId===melee2&&o.swingT>=0&&o.swingT<.42)?o.swingT:-1;
  let a=o.a||0,_lift=0;
  if(_bt>=0){a=(o.swingAim!==undefined?o.swingAim:a);
   const _sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
   let _off;
   if(_bt<.17){const k=_bt/.17;_off=-105+175*(k*k)}        /* barrido: acelera */
   else if(_bt<.26)_off=70;                                 /* aguanta al final */
   else _off=70*(1-_sm((_bt-.26)/.16));                     /* vuelve a guardia */
   a+=_off*Math.PI/180;
   _lift=_bt<.17?Math.sin(_bt/.17*Math.PI)*3.2:0}            /* se levanta al barrer */
  const fx=lx+Math.cos(a)*8.5,fy=-19.5+bob2+Math.sin(a)*8.5-_lift;
  const g1x=fx-Math.cos(a)*2.6,g1y=fy-Math.sin(a)*2.6,g2x=fx+Math.cos(a)*2.2,g2y=fy+Math.sin(a)*2.2;
  brazoV2(c,cx,gy,s,TX,-6.4+lx,-24.8+bob2,g1x,g1y,3.4,shirt,shirtL);brazoV2(c,cx,gy,s,TX,6.4+lx,-24.8+bob2,g2x,g2y,3.4,shirt,shirtL);
  if(_bt>=.03&&_bt<.24){/* estela del barrido horizontal */
   for(const [_da,_al] of [[-.55,.30],[-.95,.16]]){
    const _ta=a+_da,_tx=fx+Math.cos(_ta)*13,_ty=fy+Math.sin(_ta)*13;
    Ln2(fx,fy,_tx,_ty,'rgba(240,230,200,'+_al+')',2.2)}}
  c.save();c.translate(Math.round(cx+TX(fx,fy)*s*KS),Math.round(gy+fy*s*KS));c.scale(s*KS*1.3,s*KS*1.3);c.rotate(a+Math.PI/2);
  dibujarHerramientaV2(c,melee2,1,o.t);c.restore();
  manoV2(c,cx,gy,s,TX,g1x,g1y,skin,skinD);manoV2(c,cx,gy,s,TX,g2x,g2y,skin,skinD)}
 if(pl&&!axeOn&&o.mining===undefined)for(const side of[0,1]){const tid=side===0?o.tool0:o.tool1;
  if(melee2&&(tid==='bate'||tid==='hachaCombate'))continue; /* ya dibujada al frente con dos manos */
  const _kn=knifeSide[side];
  if(_kn){/* brazo en modo ataque / puñalada con el cuchillo en la mano */
   brazoV2(c,cx,gy,s,TX,_kn.shx,_kn.shy,_kn.ex,_kn.ey,3.7,shirt,shirtL);brazoV2(c,cx,gy,s,TX,_kn.ex,_kn.ey,_kn.hx,_kn.hy,3.1,skin,skinL);
   if(_kn.stab&&_kn.ext>0.25){/* estela de la estocada */
    Ln2(_kn.hx-_kn.ux*7,_kn.hy-_kn.uy*7,_kn.hx+_kn.ux*6,_kn.hy+_kn.uy*6,'rgba(240,240,230,.45)',1.4);
    Ln2(_kn.hx-_kn.ux*5+_kn.px*2,_kn.hy-_kn.uy*5+_kn.py*2,_kn.hx+_kn.ux*5+_kn.px*2,_kn.hy+_kn.uy*5+_kn.py*2,'rgba(240,240,230,.28)',1)}
   const _bl=_kn.tid==='cuchilloCaza'?12:11,_bw=_kn.tid==='cuchilloCaza'?2.2:2.6;
   const _tipx=_kn.hx+_kn.ux*_bl,_tipy=_kn.hy+_kn.uy*_bl;
   /* mango detrás de la mano y hoja hacia el enemigo */
   Ln2(_kn.hx-_kn.ux*3.4,_kn.hy-_kn.uy*3.4,_kn.hx+_kn.ux*0.8,_kn.hy+_kn.uy*0.8,'#4a2f16',2.6);
   const _bc=_kn.tid==='cuchilloPiedra'?'#9a9a92':'#d6dae2',_bd=_kn.tid==='cuchilloPiedra'?'#6e6e66':'#8a919c';
   const _P=(x,y)=>[Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS)];
   const _b1=_P(_kn.hx+_kn.px*_bw,_kn.hy+_kn.py*_bw),_b2=_P(_kn.hx-_kn.px*_bw,_kn.hy-_kn.py*_bw),_tp=_P(_tipx,_tipy);
   c.fillStyle=_bc;c.beginPath();c.moveTo(_b1[0],_b1[1]);c.lineTo(_tp[0],_tp[1]);c.lineTo(_b2[0],_b2[1]);c.closePath();c.fill();
   const _m1=_P(_kn.hx+_kn.ux*_bl*.45+_kn.px*_bw*.45,_kn.hy+_kn.uy*_bl*.45+_kn.py*_bw*.45);
   c.fillStyle='rgba(255,255,255,.65)';c.beginPath();c.moveTo(_b1[0],_b1[1]);c.lineTo(_tp[0],_tp[1]);c.lineTo(_m1[0],_m1[1]);c.closePath();c.fill();
   Ln2(_kn.hx-_kn.px*_bw,_kn.hy-_kn.py*_bw,_tipx,_tipy,_bd,1);
   manoV2(c,cx,gy,s,TX,_kn.hx,_kn.hy,skin,skinD);
   continue}
  /* Tajo de katana/machete: la hoja se
     levanta a un lado y barre en horizontal cruzando el apuntado,
     toque o no toque. Katana 0,34 s (ritmo 0,38), machete 0,40 s. */
  if((tid==='katana'||tid==='machete')&&o.swingId===tid&&o.swingHand===side&&o.swingT>=0&&o.swingT<(tid==='katana'?.34:.40)){
   const _dur=tid==='katana'?.34:.40,_k=o.swingT/_dur;
   const _sm2=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
   let _off;const _swEnd=.42; /* fracción del ciclo en que termina el barrido */
   if(_k<_swEnd){const k=_k/_swEnd;_off=-115+185*(k*k)}
   else if(_k<.62)_off=70;
   else _off=70*(1-_sm2((_k-.62)/.38));
   const a=(o.swingAim!==undefined?o.swingAim:(o.a||0))+_off*Math.PI/180;
   const _lift=_k<_swEnd?Math.sin(_k/_swEnd*Math.PI)*3.4:0;
   const ux=Math.cos(a),uy=Math.sin(a),px=-uy,py=ux;
   const hx=lx+ux*8.5,hy=-20+bob2+uy*8.5-_lift;
   brazoV2(c,cx,gy,s,TX,(side===0?-6.4:6.4)+lx,-24.8+bob2,hx,hy,3.4,shirt,shirtL);
   if(_k>.08&&_k<.55)for(const [_da,_al] of [[-.6,.32],[-1.05,.16]]){
    const _ta=a+_da;Ln2(hx,hy,hx+Math.cos(_ta)*16,hy+Math.sin(_ta)*16,'rgba(230,240,255,'+_al+')',2)}
   const _bl=tid==='katana'?22:16,_bw=tid==='katana'?1.7:2.4;
   const _tipx=hx+ux*_bl,_tipy=hy+uy*_bl;
   const _P2=(x,y)=>[Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS)];
   if(tid==='katana'){
    /* Hoja curva de katana en el tajo: línea central que se curva
       hacia el filo, ancho que se afina a la punta, filo blanco,
       tsuba dorada y mango oscuro envuelto. */
    const _cen=t=>[hx+ux*_bl*t+px*3.2*t*t,hy+uy*_bl*t+py*3.2*t*t];
    const _wid=t=>_bw*(1-t*.75);
    c.fillStyle='#aeb8c4';c.beginPath();
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen(t),_w=_wid(t),_q=_P2(_c[0]+px*_w,_c[1]+py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    for(let i=6;i>=0;i--){const t=i/6,_c=_cen(t),_w=_wid(t),_q=_P2(_c[0]-px*_w,_c[1]-py*_w);c.lineTo(_q[0],_q[1])}
    c.closePath();c.fill();
    c.strokeStyle='#ffffff';c.lineWidth=Math.max(1,1.4*s*KS);c.beginPath(); /* filo */
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen(t),_w=_wid(t),_q=_P2(_c[0]+px*_w,_c[1]+py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    c.stroke();
    c.strokeStyle='#6e7884';c.lineWidth=Math.max(1,s*KS);c.beginPath(); /* lomo */
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen(t),_w=_wid(t)*.55,_q=_P2(_c[0]-px*_w,_c[1]-py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    c.stroke();
    Ln2(hx-ux*4.6,hy-uy*4.6,hx+ux*.6,hy+uy*.6,'#23232c',3.2); /* mango oscuro */
    for(let i=0;i<3;i++){const _wx=hx-ux*(3.6-i*1.5),_wy=hy-uy*(3.6-i*1.5);R2(_wx-.7,_wy-.7,1.4,1.4,'#c8b88a')} /* envoltura */
    const _tg=_P2(hx+ux*1.1,hy+uy*1.1); /* tsuba redonda dorada */
    c.fillStyle='#8a6a1e';c.beginPath();c.ellipse(_tg[0],_tg[1],2.8*s*KS,2.8*s*KS,0,0,7);c.fill();
    c.fillStyle='#d9b13b';c.beginPath();c.ellipse(_tg[0],_tg[1]-.6*s*KS,2.2*s*KS,2.2*s*KS,0,0,7);c.fill();
   }else{
    /* Machete en el tajo: hoja ancha corta con panza, filo blanco
       por fuera, lomo oscuro y mango oscuro con pomo. */
    const _cen2=t=>[hx+ux*_bl*t+px*1.6*t*t,hy+uy*_bl*t+py*1.6*t*t];
    const _wid2=t=>1.6+2.8*Math.sin(Math.PI*Math.min(1,.15+t*.95))*(1-t*.45);
    c.fillStyle='#9aa6b2';c.beginPath();
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen2(t),_w=_wid2(t),_q=_P2(_c[0]+px*_w,_c[1]+py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    for(let i=6;i>=0;i--){const t=i/6,_c=_cen2(t),_w=_wid2(t)*.55,_q=_P2(_c[0]-px*_w,_c[1]-py*_w);c.lineTo(_q[0],_q[1])}
    c.closePath();c.fill();
    c.strokeStyle='#ffffff';c.lineWidth=Math.max(1,1.5*s*KS);c.beginPath(); /* filo */
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen2(t),_w=_wid2(t),_q=_P2(_c[0]+px*_w,_c[1]+py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    c.stroke();
    c.strokeStyle='#5e6872';c.lineWidth=Math.max(1,1.2*s*KS);c.beginPath(); /* lomo */
    for(let i=0;i<=6;i++){const t=i/6,_c=_cen2(t),_w=_wid2(t)*.55,_q=_P2(_c[0]-px*_w,_c[1]-py*_w);i?c.lineTo(_q[0],_q[1]):c.moveTo(_q[0],_q[1])}
    c.stroke();
    Ln2(hx-ux*4.6,hy-uy*4.6,hx+ux*.6,hy+uy*.6,'#2c2118',3.4); /* mango oscuro */
    R2(hx-ux*5.2-1.2,hy-uy*5.2-1.2,2.4,2.4,'#4a3421');        /* pomo */
   }
   manoV2(c,cx,gy,s,TX,hx,hy,skin,skinD);
   continue}
  if((tid==='martillo'||tid==='martilloPiedra')&&o.hammerId===tid&&o.hammerHand===side&&o.hammerT>=0&&o.hammerT<.44){
   /* Martillazo como clavar un clavo, con fuerza: alzo el martillo
      sobre el hombro, aguanto un instante y lo bajo de golpe hacia
      donde apunto; el impacto llega a los 170 ms y aguanto la pose
      clavada antes de volver a reposo. El martillo mide siempre lo
      mismo: es el mismo dibujo y la misma escala que en reposo,
      solo giran y se mueven el agarre y el brazo, sin estirarlo. */
   const _ht=o.hammerT,_a=o.hammerAim!==undefined?o.hammerAim:(o.a||0),_afx=Math.cos(_a),_afy=Math.sin(_a),_sg=side===0?-1:1;
   const _sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)},_lp=(a,b,k)=>a+(b-a)*k;
   const _restX=(pf?_sg*7.2:_sg*11.5)+lx,_restY=-16.5+bob2;
   const _cockX=lx-_afx*2+_sg*3,_cockY=-27+bob2+_afy*1;
   const _impX=lx+_afx*8+_sg*1.5,_impY=-17+bob2+_afy*6;
   let _th,_gx,_gy,_blend=1;
   if(_ht<.11){const k=_sm(_ht/.11);_th=_lp(45,132,k);_gx=_lp(_restX,_cockX,k);_gy=_lp(_restY,_cockY,k);_blend=k}
   else if(_ht<.13){_th=132+(_ht-.11)/.02*6;_gx=_cockX;_gy=_cockY}
   else if(_ht<.17){const k=(_ht-.13)/.04,_e=k*k;_th=_lp(138,-32,_e);_gx=_lp(_cockX,_impX,_e);_gy=_lp(_cockY,_impY,_e)}
   else if(_ht<.28){_th=-32;_gx=_impX;_gy=_impY}
   else{const k=_sm((_ht-.28)/.16);_th=-32;_gx=_lp(_impX,_restX,k);_gy=_lp(_impY,_restY,k);_blend=1-k}
   const _phiX=_afx>=0?-_th:180+_th;
   const _phiN=_th>=80?-90-(_th-80)*.3:(_th>=20?-90+(80-_th)*.2:-78+(20-_th)*.18);
   const _phiS=_th>=80?-55-(_th-80)*.4:(_th>=20?-55+(80-_th)*1.08:10+(20-_th)*1.0);
   const _phiY=_afy>=0?_phiS:_phiN,_wy=Math.abs(_afy)/(Math.abs(_afx)+Math.abs(_afy)||1);
   let _dphi=_phiY-_phiX;while(_dphi>180)_dphi-=360;while(_dphi<-180)_dphi+=360;
   const _phi=(_phiX+_dphi*_wy)*Math.PI/180;
   let _rot=_phi-Math.atan2(-12,_sg*6);while(_rot>Math.PI)_rot-=2*Math.PI;while(_rot<-Math.PI)_rot+=2*Math.PI;
   _rot*=_blend;
   const _hx=_gx+(_sg*4)*Math.cos(_rot)-(-9)*Math.sin(_rot),_hy=_gy+(_sg*4)*Math.sin(_rot)+(-9)*Math.cos(_rot);
   if(_ht>=.12&&_ht<.24)for(const [_da,_al] of [[-.5,.30],[-.9,.16]]){
    const _ta=_phi+_da;Ln2(_gx,_gy,_gx+Math.cos(_ta)*13,_gy+Math.sin(_ta)*13,'rgba(240,230,200,'+_al+')',2)}
   brazoFijo(side,_gx,_gy,brazoLejos(side));
   c.save();c.translate(Math.round(cx+TX(_gx,_gy)*s*KS),Math.round(gy+_gy*s*KS));c.scale(s*KS,s*KS);c.rotate(_rot);
   dibujarHerramientaV2(c,tid,side,o.t);c.restore();manoV2(c,cx,gy,s,TX,_gx,_gy,skin,skinD);
   window._v2HammerDbg=_v2HammerDbg={t:_ht,th:Math.round(_th),phi:Math.round(_phi*180/Math.PI),rot:Math.round(_rot*180/Math.PI),
    grip:[Math.round(_gx*10)/10,Math.round(_gy*10)/10],
    head:[Math.round(_hx*10)/10,Math.round(_hy*10)/10],
    lenPx:Math.hypot(_hx-_gx,_hy-_gy)*s*KS,scale:s*KS,id:tid,hand:side};
   continue}
  if(tid&&(PICO_COL_V2[tid]||['hachaPiedra','hachaHierro','hachaAcero','martillo','martilloPiedra','mechero','dinamita','granada','machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(tid))){
   let fx=(pf?sgP*7.2:(side===0?-11.5:11.5))+lx,fy=-16.5+bob2;
   /* Reparando un muro (2026-12-13): la mano del martillo golpea hacia
      el muro en ciclos de 0,45 s, una sola mano, tocándolo al final
      de cada golpe; la otra mano queda como esté (iluminación etc.). */
   const _rep=((tid==='martillo'||tid==='martilloPiedra')&&o.repair&&o.repair.hand===side)?o.repair:null;
   if(_rep){const _sw=Math.sin(_rep.ph*Math.PI*2),_reach=3.5+_sw*4.5;
    fx=(side===0?-6.4:6.4)+lx+_rep.dx*_reach;fy=-20+bob2+_rep.dy*_reach+Math.max(0,-_sw)*2;
    brazoV2(c,cx,gy,s,TX,(side===0?-6.4:6.4)+lx,-24.8+bob2,fx,fy,3.4,shirt,shirtL)}
   if(!_rep)brazoNatural(side,fx,fy,brazoLejos(side),'ninguna');
   c.save();c.translate(Math.round(cx+TX(fx,fy)*s*KS),Math.round(gy+fy*s*KS));c.scale(s*KS,s*KS);
   if(_rep)c.rotate(Math.atan2(_rep.dy,_rep.dx)+Math.PI/2+Math.sin(_rep.ph*Math.PI*2)*.55);
   dibujarHerramientaV2(c,tid,side,o.t);c.restore();manoV2(c,cx,gy,s,TX,fx,fy,skin,skinD)}}
 /* Cuello y cabeza con luz, sombra y contorno */
 if(!e.dm||!e.dm.head){
  const _hd=zm?zHead(e):null;if(zm)d=_hd.front?2:(_hd.back?0:(_hd.fx>0?1:3));const hx2=zm?_hd.fx*2.2:0,hy2=zm?_hd.fy*1.1:0;const H=(x,y,w,h,col)=>B(x+hx2,y+hy2,w,h,col);
  if(pf&&!zm){H(sgP*.6-1.3,-28.8,2.6,2.5,skinD);H(sgP*.6-1.3,-28.8,2.6,.8,tonoV2(skin,-.55))}
  else{H(-1.7,-28.8,3.4,2.5,skinD);H(-1.7,-28.8,3.4,.8,tonoV2(skin,-.55))} /* cuello */
  if(zm){H(-6.8,-32.4,1.6,3.2,skin);H(5.2,-32.4,1.6,3.2,skinD);
   H(-6.3,-36.9,12.6,10.6,tonoV2(skin,-.45));H(-5.5,-36.2,11,9.9,skin);H(-5.5,-36.2,4.2,9.9,skinL);H(2.9,-36.2,2.6,9.9,skinD);H(-5.5,-27.6,11,1.3,skinD);
   /* cara de zombi: manchas, ojos hundidos y boca abierta */
   H(-5,-30.5,2.6,2.2,tonoV2(skin,-.2));H(2.8,-34.6,2.2,1.8,tonoV2(skin,-.2));H(-1.5,-27.4,3,1.1,skinD);
   const eo=_hd.fx*1.6;
   if(d===2){H(-4.6+eo,-32.6,3.2,2.6,'#3d4a34');H(0.9+eo,-32.6,3.2,2.6,'#3d4a34');H(-3.9+eo,-32.1,1.9,1.6,'#e6e0bc');H(1.6+eo,-32.1,1.9,1.6,'#e6e0bc');H(-3.2+eo,-31.7,0.9,1,'#141210');H(2.3+eo,-31.7,0.9,1,'#141210')}
   else if(d!==0){H(d===1?0.9:-4.6,-32.6,3.2,2.6,'#3d4a34');H(d===1?1.6:-3.9,-32.1,1.9,1.6,'#e6e0bc');H(d===1?2.3:-3.2,-31.7,0.9,1,'#141210')}
   if(d!==0){H(-1.9+eo,-29.2,3.4,2.4,'#241210');H(-1.5+eo,-29.2,1,0.9,'#e8e4d0');H(0.3+eo,-29.2,1,0.9,'#e8e4d0')}}
  else{
   /* cabeza v2: lados casi rectos y mandibula apenas curva, mismo
      tamano de siempre; cara seria y simple, sin marcas en las
      mejillas */
   cabezaV2(c,cx,gy,s,TX,lx+mineK*((o.mineDx||0)>=0?4:-4)+(axePose?axePose.leanX:0),bob2+(axePose?axePose.leanY:0),skin,skinD,d,sq8,lean8); /* cabeza con la misma inclinacion que torso y pelo al minar */
   const ec=o.eyes||'#17110b';
   if(d===2){const es=(d8===3||d8===5)?fx8*2.4:0;
    B(-3.55+es,-32.6,1.9,1.7,'#f4ede2');B(1.65+es,-32.6,1.9,1.7,'#f4ede2');
    /* pupilas centradas de frente: antes las dos iban pegadas al
       lado derecho del ojo y parecia que miraba de reojo */
    B(-2.98+es+fx8*0.45,-32.3,.75,1.15,ec);B(2.23+es+fx8*0.45,-32.3,.75,1.15,ec);
    brazoV2(c,cx,gy,s,TX,-3.8+es+lx,-33.55+bob2,-1.3+es+lx,-33.75+bob2,.55,hairD);
    brazoV2(c,cx,gy,s,TX,1.3+es+lx,-33.75+bob2,3.8+es+lx,-33.55+bob2,.55,hairD);
    B(-.35+es,-30.7,.7,1.5,skinD);B(-1.25+es,-28.75,2.5,.55,'#8a5a38');
    if(o.beard){B(-4.9,-30.4,9.8,3.8,hairD);B(-4.9,-30.4,9.8,1,tonoV2(o.hair,-.15));B(-1.4,-28.9,2.8,.9,'#8a5a38')}
    if(o.glasses){B(-4.5,-33,3.8,.8,'#141414');B(1.1,-33,3.8,.8,'#141414');B(-4.5,-30.6,.8,2.4,'#141414');B(4.1,-30.6,.8,2.4,'#141414');B(-.7,-32.6,1.4,.7,'#141414')}}
   else if(d!==0){/* cara de perfil verdadera: un ojo en el
     tercio delantero, nariz asomando del borde, boca bajo la
     nariz. Antes el ojo iba pegado al borde y la boca flotaba. */
    const sg=sgP;
    B(sg>0?1.9:-3.8,-32.6,1.9,1.7,'#f4ede2');
    B(sg>0?3.05:-3.8,-32.3,.75,1.15,ec);
    brazoV2(c,cx,gy,s,TX,(sg>0?2.0:-4.3)+lx,-33.6+bob2,(sg>0?4.3:-2.0)+lx,-33.6+bob2,.55,hairD);
    B(sg>0?4.8:-5.7,-31.7,.9,1.4,skinD); /* nariz */
    B(sg>0?3.5:-4.9,-28.75,1.4,.55,'#8a5a38'); /* boca */
    if(o.beard)B(sg>0?-.2:-4.9,-30.4,5.1,3.4,hairD);
    if(o.glasses){B(sg>0?1.7:-4.6,-33,2.9,.8,'#141414');B(sg>0?4.1:-4.6,-30.6,.8,2.4,'#141414')}}
   if(pl&&o.idle&&((o.t||0)%3.4)<0.13&&d===2){B(-3.7,-32.4,2.2,.9,skinD);B(1.5,-32.4,2.2,.9,skinD)}
   if(pl&&o.useKind==='med'&&useK>0){/* el botiquin va en mi mano
     derecha, no flotando al lado del torso */
    brazoNatural(1,10.1+lx,-19.2+bob2,brazoLejos(1),'ninguna');
    B(7.7,-22,5,4.4,'#f0f0f0');B(9.5,-21.2,1.4,2.8,'#1e7a1e');B(8.8,-20.5,2.8,1.4,'#1e7a1e');
    manoV2(c,cx,gy,s,TX,10.1+lx,-19.2+bob2,skin,skinD)}
  }
  /* El pelo va en el mismo origen que la cabeza: mismo balanceo,
     inclinacion y estrechamiento. Antes lo dibujaba sin ese
     desplazamiento y al animarme quedaba volando sobre la cabeza. */
  dibujarPeloV2(c,cx,gy,s,o,d,TX,
   lx+mineK*((o.mineDx||0)>=0?4:-4)+(axePose?axePose.leanX:0)+hx2,
   bob2+(axePose?axePose.leanY:0)+hy2,sq8);
}
 if(pl&&minePh>=0){
  /* Dos manos separadas en el mango y brazos de largo fijo. Al
     minar hacia arriba redibujo cabeza y pelo despues del pico:
     la base del mango queda tapada por mi cabeza y solo se ve la
     parte del pico que sobresale por encima. */
  const _sgn=mNx>=0?1:-1;
  const _h0=[mGx-_sgn*mNx*2.4,mGy-_sgn*mNy*2.4];
  const _h1=[mGx+_sgn*mNx*2.4,mGy+_sgn*mNy*2.4];
  let _a0=_h0,_a1=_h1;
  const _mineId=o.mineId||((o.activeHand===0?o.tool0:o.tool1)&&PICO_COL_V2[o.activeHand===0?o.tool0:o.tool1]?o.activeHand===0?o.tool0:o.tool1:(PICO_COL_V2[o.tool0]?o.tool0:o.tool1));
  const _pico=soloPunta=>{const spr=spritePicoV2(_mineId),sc=s*KS/8;c.save();
   /* Hacia arriba recorto el sprite a su punta y ademas limito el
      dibujo a lo que sobresale por encima de mi cabeza: el mango
      de madera no se ve en ningun cuadro. */
   if(soloPunta){c.beginPath();c.rect(0,0,c.canvas.width,gy+(-38.6+bob2)*s*KS);c.clip()}
   c.translate(Math.round(cx+mGx*s*KS),Math.round(gy+mGy*s*KS));c.rotate(Math.round(Math.atan2(mNy,mNx)/0.03)*0.03);c.imageSmoothingEnabled=true;
   if(soloPunta)c.drawImage(spr,200,0,40,192,112*sc,-96*sc,40*sc,192*sc);
   else c.drawImage(spr,-88*sc,-96*sc,240*sc,192*sc);
   c.restore()};
  if(d===0){
   /* Hacia arriba: primero el pico, despues mi cabeza tapa su
      base y al final ambos brazos por delante de la cabeza,
      solo la manga: no se ven las manos. */
   _pico(true);
   cabezaV2(c,cx,gy,s,TX,lx+mineK*((o.mineDx||0)>=0?4:-4),bob2,skin,skinD,d,sq8,lean8);
   dibujarPeloV2(c,cx,gy,s,o,d,TX,lx+mineK*((o.mineDx||0)>=0?4:-4),bob2,sq8);
   _a0=brazoFijo(0,_h0[0],_h0[1],false,true);
   _a1=brazoFijo(1,_h1[0],_h1[1],false,true);
  }else{
   _a0=brazoFijo(0,_h0[0],_h0[1],brazoLejos(0));
   _a1=brazoFijo(1,_h1[0],_h1[1],brazoLejos(1));
   _pico();
   manoV2(c,cx,gy,s,TX,_a0[0],_a0[1],skin,skinD);manoV2(c,cx,gy,s,TX,_a1[0],_a1[1],skin,skinD);
  }
  window._v2MineDbg={grip:[mGx,mGy],head:[mHx,mHy],hands:[_a0,_a1],
   armLen:10,dir:d,ph:minePh,id:_mineId||null,color:PICO_COL_V2[_mineId]||null,
   headPx:(()=>{const d=spritePicoV2(_mineId).getContext('2d').getImageData(216,96,1,1).data;return[d[0],d[1],d[2]]})()};
 }
 if(axeOn){const ap=axePose,Gx=ap.gx+lx,Gy=ap.gy+bob2;
  const h1x=Gx-ap.ux*3.4,h1y=Gy-ap.uy*3.4,h2x=Gx+ap.ux*3.4,h2y=Gy+ap.uy*3.4;
  const shLx=-6.4+lx+ap.leanX,shRx=6.4+lx+ap.leanX,shY=-24.8+bob2+ap.leanY;
  /* ambos brazos agarran el mango, haya lo que haya en la otra mano */
  const _hacha=soloHoja=>{const spr=spriteHachaV2(o.axeId||'hachaPiedra'),sc=s*KS/8;
   c.save();
   /* Hacia arriba recorto el sprite a la hoja con un pedacito
      muy pequeno de mango y limito el dibujo a lo que sobresale
      por encima de mi cabeza: la hoja no flota, queda unida al
      borde superior de mi cabeza sin verse el mango largo. */
   if(soloHoja){c.beginPath();c.rect(0,0,c.canvas.width,gy+(-38.6+bob2+ap.leanY)*s*KS);c.clip()}
   c.translate(Math.round(cx+TX(Gx,Gy)*s*KS),Math.round(gy+Gy*s*KS));c.rotate(ap.phi);
   c.imageSmoothingEnabled=true;
   if(soloHoja)c.drawImage(spr,86,0,202,160,10*sc,-80*sc,202*sc,160*sc);
   else c.drawImage(spr,-76*sc,-80*sc,288*sc,160*sc);
   c.restore();return sc};
  let sc;
  if(d===0){
   /* Talando hacia arriba con cualquier hacha: primero el hacha,
      despues mi cabeza tapa parte de ella y al final ambos
      brazos por delante de la cabeza, solo la manga, sin manos. */
   sc=_hacha(true);
   cabezaV2(c,cx,gy,s,TX,lx+ap.leanX,bob2+ap.leanY,skin,skinD,d,sq8,lean8);
   dibujarPeloV2(c,cx,gy,s,o,d,TX,lx+ap.leanX,bob2+ap.leanY,sq8);
   brazoFijo(0,ap.afx>=0?h1x:h2x,ap.afx>=0?h1y:h2y,false,true);
   brazoFijo(1,ap.afx>=0?h2x:h1x,ap.afx>=0?h2y:h1y,false,true);
  }else{
   brazoFijo(0,ap.afx>=0?h1x:h2x,ap.afx>=0?h1y:h2y,brazoLejos(0));
   brazoFijo(1,ap.afx>=0?h2x:h1x,ap.afx>=0?h2y:h1y,brazoLejos(1));
   sc=_hacha();
   manoV2(c,cx,gy,s,TX,h1x,h1y,skin,skinD);manoV2(c,cx,gy,s,TX,h2x,h2y,skin,skinD);
  }
  window._v2AxeDbg=_v2AxeDbg={t:axeT,th:Math.round(ap.th),phi:Math.round(ap.phi*180/Math.PI),
   grip:[Math.round(Gx*10)/10,Math.round(Gy*10)/10],
   head:[Math.round((Gx+ap.ux*21)*10)/10,Math.round((Gy+ap.uy*21)*10)/10],
   lenPx:224*sc,id:o.axeId||'hachaPiedra'};
 }}
/* El jugador muerto, acostado (tumbado de lado, sin moverse). */
function muertoV2(sx,sy){const o=(typeof myChar!=='undefined'&&myChar)?myChar:FIJO_V2;
 const skL=tonoV2(o.skin,.25),skD=tonoV2(o.skin,-.3),shL=tonoV2(o.shirt,.25),shD=tonoV2(o.shirt,-.35),paL=tonoV2(o.pants,.25);
 RV2(sx-14,sy-2,28,5,'rgba(0,0,0,.35)');
 RV2(sx-17,sy-6,4,7,'#4a2f16');RV2(sx-17,sy-6,4,2,'#7a5a3a'); /* botas */
 RV2(sx-14,sy-6,16,7,o.pants);RV2(sx-14,sy-6,16,2,paL);RV2(sx-14,sy-3,16,1,paL);
 R(sx+2,sy-6,14,8,o.shirt);R(sx+2,sy-6,14,2,shL);R(sx+2,sy-1,14,1,shD);R(sx+6,sy-4,4,3,shD);
 if((typeof eqArmor!=='undefined'&&eqArmor)||(typeof eqPechera!=='undefined'&&eqPechera)){const _pc=coloresPechera();R(sx+2,sy-6,14,8,_pc.base);R(sx+2,sy-6,14,2,_pc.luz);R(sx+2,sy-1,14,1,_pc.borde);R(sx+6,sy-4,4,3,_pc.sombra)} /* mi pechera o chaleco tambien se me ve muerto */
 R(sx+1,sy-6,2,8,'#2a2018');R(sx+5,sy-2,9,3,shD);R(sx+13,sy-2,3,3,o.skin); /* cinturon y brazo */
 R(sx+16,sy-7,8,8,o.skin);R(sx+16,sy-7,8,2,skL);R(sx+16,sy-7,8,3,(typeof eqCasco!=='undefined'&&eqCasco)?ARMADURAS[eqCasco].col:o.hair);if(typeof eqCasco!=='undefined'&&eqCasco)R(sx+15,sy-4,10,1,ARMADURAS[eqCasco].sombra);
 R(sx+20,sy-4,2,1,'#111');R(sx+17,sy-2,3,1,skD)}
/* Caido boca arriba por una explosion: de frente al cielo, brazos a
   los lados; ojos abiertos si me voy a levantar, cerrados si mori. */
function caidoV2(sx,sy,ojosCerrados){const o=(typeof myChar!=='undefined'&&myChar)?myChar:FIJO_V2;
 const skD=tonoV2(o.skin,-.3),shL=tonoV2(o.shirt,.25),shD=tonoV2(o.shirt,-.35),paL=tonoV2(o.pants,.25),paD=tonoV2(o.pants,-.3);
 /* Tumbado de verdad: giro mi cuerpo boca arriba en el suelo. */
 X.save();X.translate(sx,sy-14);X.rotate(Math.PI/2);X.scale(.75,.75);X.translate(-sx,-(sy-14)); /* mismo factor .75 de mi sprite caminando: caido no sale mas grande */
 X.fillStyle='rgba(0,0,0,.32)';X.beginPath();X.ellipse(sx,sy-26,18,30,0,0,7);X.fill();
 X.save();X.translate(sx,0);X.scale(.72,1);X.translate(-sx,0); /* mi cuerpo estrecho tambien caido */
 /* piernas y botas hacia abajo */
 R(sx-10,sy-26,9,21,paD);R(sx+1,sy-26,9,21,paD);
 R(sx-9,sy-26,7,20,o.pants);R(sx+2,sy-26,7,20,o.pants);
 R(sx-9,sy-26,2,20,paL);R(sx+2,sy-26,2,20,paL);
 R(sx-10,sy-6,9,6,'#3a2812');R(sx+1,sy-6,9,6,'#3a2812');
 R(sx-10,sy-6,9,2,'#8a6a42');R(sx+1,sy-6,9,2,'#8a6a42'); /* suelas mirando al cielo */
 /* brazos caidos a los lados, mangas y manos */
 R(sx-17,sy-42,6,15,shD);R(sx+11,sy-42,6,15,shD);
 R(sx-16,sy-42,4,10,o.shirt);R(sx+12,sy-42,4,10,o.shirt);
 R(sx-16,sy-29,4,7,o.skin);R(sx+12,sy-29,4,7,o.skin);
 /* torso boca arriba con cinturon y chaleco si lo llevo */
 R(sx-11,sy-44,22,19,shD);R(sx-10,sy-44,20,18,o.shirt);R(sx-10,sy-44,20,3,shL);
 R(sx-1,sy-41,2,12,shD);R(sx-10,sy-27,20,3,'#2a2018');R(sx-2,sy-27,4,3,'#d9b13b');
 if((typeof eqArmor!=='undefined'&&eqArmor)||(typeof eqPechera!=='undefined'&&eqPechera)){const _pc=coloresPechera();R(sx-10,sy-44,20,17,_pc.base);R(sx-10,sy-44,20,3,_pc.luz);R(sx-8,sy-38,6,6,_pc.sombra);R(sx+2,sy-38,6,6,_pc.sombra);R(sx-10,sy-28,20,2,_pc.borde)}
 X.restore();
 /* cabeza mirando al cielo */
 if(o.sex==='F'){R(sx-10,sy-56,4,17,o.hair);R(sx+6,sy-56,4,17,o.hair)}
 R(sx-8,sy-56,16,14,skD);R(sx-7,sy-56,14,13,o.skin);
 R(sx-8,sy-56,16,5,o.hair);R(sx-8,sy-52,3,7,o.hair);R(sx+5,sy-52,3,7,o.hair);
 if(ojosCerrados){R(sx-5,sy-48,3,1,'#141210');R(sx+2,sy-48,3,1,'#141210')}
 else{R(sx-5,sy-49,2,2,'#141210');R(sx+3,sy-49,2,2,'#141210')}
 R(sx-1,sy-47,2,3,skD);R(sx-2,sy-44,4,1,'#8a5a38');
 if(o.beard){R(sx-6,sy-45,12,4,o.hair);R(sx-2,sy-44,4,1,o.skin)}X.restore()}
function durmiendoV2(cx,cy){const s=sleepSeq;if(!s)return;const b=s.bed;const x=Math.round(b.tx*T-cx),y=Math.round(b.ty*T-cy);const o=(typeof myChar!=='undefined'&&myChar)?myChar:FIJO_V2;
 /* No dibujo un personaje nuevo para dormir: cojo exactamente mi
    sprite de siempre, con su misma medida (escala 1), lo reubico
    sobre mi cama y dejo mi mitad inferior debajo de la
    sabana azul que mi cama ya trae, separada por capas. Solo
    se me ven la cabecita y parte del pecho. */
 const cierre=s.phase==='lie'?Math.max(0,Math.min(1,s.t/1.2)):s.phase==='wake'?Math.max(0,Math.min(1,1-s.t)):1;
 const figura=(fx,gy)=>{dibujarFiguraV2(X,fx,gy,1,{dir:2,ph:0,dm:{}},{...o,dir8:4,lean:0,squash:1,gun:0,pl:1,idle:1,t:0,tool0:null,tool1:null,armor:((typeof eqArmor!=='undefined'&&eqArmor)||(typeof eqPechera!=='undefined'&&eqPechera))?1:0,activeHand:1});
  /* Mis ojitos se van cerrando en el acto de acostarme y se
     abren al despertar: parpado de mi piel sobre mis ojos. */
  if(cierre>0){RV2(fx-3,gy-25,2,Math.max(1,Math.round(2*cierre)),o.skin);RV2(fx+1,gy-25,2,Math.max(1,Math.round(2*cierre)),o.skin);
   if(cierre>.55){RV2(fx-3,gy-24,2,1,'#141210');RV2(fx+1,gy-24,2,1,'#141210')}}};
 /* Mi mitad inferior queda debajo de la sabana azul que mi cama
    ya trae: recorto mi sprite a mi cama y redibujo encima solo la
    franja de esa sabana existente, sin pintar nada nuevo. */
 X.save();X.beginPath();
 if(b.rot){X.rect(x+2,y+3,28,58);X.clip();figura(x+16,y+37)}
 else{X.rect(x+3,y+2,58,28);X.clip();X.translate(x+32,y+16);X.rotate(-Math.PI/2);figura(0,6)}
 X.restore();
 if(typeof drawBedBlanketLayer==='function')drawBedBlanketLayer(b,cx,cy)}
function retratoV2(cv,ch){if(!cv)return;ch={...FIJO_V2,...(ch||{})};const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,360,540);c.translate(180,540);c.scale(1.32,1.04);c.translate(-180,-540);const U=3;const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*U,y*U,w*U,h*U)};const P=(pts,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0]*U,pts[0][1]*U);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]*U,pts[i][1]*U);c.closePath();c.fill()};
 const skin=ch.skin,skinL=tonoV2(skin,.22),skinD=tonoV2(skin,-.3),shirt=ch.shirt,shirtL=tonoV2(shirt,.28),shirtD=tonoV2(shirt,-.35),shirtO=tonoV2(shirt,-.55),pants=ch.pants,pantsL=tonoV2(pants,.28),pantsD=tonoV2(pants,-.35),hair=ch.hair,hairL=tonoV2(hair,.3),hairD=tonoV2(hair,-.35);
 /* sombra suave bajo los pies */
 c.fillStyle='rgba(74,47,20,.18)';c.beginPath();c.ellipse(180,512,86,13,0,0,Math.PI*2);c.fill();
 /* Mi cuerpo estrecho al 72 % en el retrato; mi cabeza, mi pelo
    y mi armadura se dibujan despues a su ancho de siempre. */
 c.save();c.translate(180,0);c.scale(.72,1);c.translate(-180,0);
 /* prenda inferior según estilo */
 const bs=ch.bottomStyle||0;
 if(bs===3){R(43,112,13,50,skinD);R(64,112,13,50,skinD);R(45,114,9,46,skin);R(66,114,9,46,skin);P([[40,104],[80,104],[86,128],[34,128]],pantsD);P([[42,106],[78,106],[83,126],[37,126]],pants);R(44,108,10,16,pantsL);R(52,112,2,12,pantsD);R(66,112,2,12,pantsD)}
 else if(bs===1){R(44,104,13,58,pantsD);R(63,104,13,58,pantsD);R(46,106,9,54,pants);R(65,106,9,54,pants);R(47,108,2,48,pantsL);R(66,108,2,48,pantsL)}
 else if(bs===2){R(39,104,19,58,pantsD);R(62,104,19,58,pantsD);R(41,106,15,54,pants);R(64,106,15,54,pants);R(41,108,2,48,'#f0e8d8');R(77,108,2,48,'#f0e8d8');R(39,152,19,8,pantsD);R(62,152,19,8,pantsD)}
 else{R(41,104,17,58,pantsD);R(62,104,17,58,pantsD);R(43,106,13,54,pants);R(64,106,13,54,pants);R(48,108,3,48,pantsL);R(69,108,3,48,pantsL);R(40,122,8,15,pantsD);R(72,122,8,15,pantsD);R(41,124,6,3,pantsL);R(73,124,6,3,pantsL);R(41,155,17,6,pantsD);R(62,155,17,6,pantsD);R(43,155,13,2,pantsL);R(64,155,13,2,pantsL)}
 const shoeC=ch.shoes||PALETTE.brown700;
 const bootC=eqBoots?PALETTE.brown500:shoeC,bootL=eqBoots?PALETTE.skinDark:tonoV2(shoeC,.3),bootD=eqBoots?PALETTE.ink:tonoV2(shoeC,-.45);
 R(39,160,20,9,bootD);R(61,160,20,9,bootD);R(39,160,20,4,bootC);R(61,160,20,4,bootC);R(37,167,23,5,bootC);R(60,167,23,5,bootC);R(37,171,23,3,PALETTE.brown900);R(60,171,23,3,PALETTE.brown900);R(46,162,7,2,bootL);R(67,162,7,2,bootL);R(44,166,11,1,bootD);R(65,166,11,1,bootD);
 /* brazos: el hombro baja en pendiente desde el torso hasta la
    manga enrollada, como en el mundo; antes la manga era un bloque
    rectangular suelto bajo el hombro y se leia como charretera */
 P([[44,65],[35,67],[30,72],[30,102],[44,102]],shirtD);
 P([[76,65],[85,67],[90,72],[90,102],[76,102]],shirtD);
 P([[43,67],[36,69],[32,73],[32,100],[43,100]],shirt);
 P([[77,67],[84,69],[88,73],[88,100],[77,100]],shirt);
 R(30,96,12,6,shirtL);R(78,96,12,6,shirtL);
 /* antebrazo y mano con los mismos tonos y el mismo ancho: sin
    costura horizontal cruzando la muneca, que se leia como pulsera */
 R(31,102,9,33,skinD);R(80,102,9,33,skinD);R(32,103,7,32,skin);R(81,103,7,32,skin);
 R(33,131,1,4,skinD);R(36,131,1,4,skinD);R(83,131,1,4,skinD);R(86,131,1,4,skinD);
 /* torso con cuello, botones, bolsillos y pliegues */
 torsoRetratoV2(c,shirtD,shirt);R(42,66,12,40,shirtL);R(68,66,8,40,shirtD);
 P([[54,64],[66,64],[60,76]],skin);P([[52,64],[58,64],[60,76],[54,70]],shirtD);P([[68,64],[62,64],[60,76],[66,70]],shirtD);
 R(59,79,2,2,shirtO);R(59,87,2,2,shirtO);R(59,95,2,2,shirtO);R(59,102,2,2,shirtO);
 R(45,82,10,9,shirtD);R(65,82,10,9,shirtD);R(46,83,8,2,shirtL);R(66,83,8,2,shirtL);
 R(50,92,2,12,shirtD);R(70,92,2,12,shirtD);
 if(bs===0&&ch.sex==='M'){R(41,106,38,6,PALETTE.brown700);R(57,107,6,4,PALETTE.staminaGold);R(59,108,2,2,PALETTE.brown300)}
 if(eqArmor&&!(typeof imgArmadura==='function'&&imgArmadura('arm'))){/* Chaleco antibalas verde oliva militar, como el icono de su ranura: correas de hombro con hebilla, panel MOLLE en el pecho y dos bolsillos grandes con tapa. Antes lo pintaba azul acero y no se parecia al icono. */
  P([[39,62],[81,62],[79,108],[41,108]],'#2e2f1a');P([[41,64],[79,64],[77,106],[43,106]],'#5c5d3a');
  R(41,64,13,42,'#76774a');R(68,64,9,42,'#434424');R(59,64,2,6,'#36371e');
  R(46,70,28,13,'#2e2f1a');R(47,71,26,11,'#6b6c42');R(47,71,26,2,'#8f905e');
  R(53,71,2,11,'#434424');R(59,71,2,11,'#434424');R(65,71,2,11,'#434424');R(47,76,26,2,'#434424');
  R(43,88,15,17,'#2e2f1a');R(62,88,15,17,'#2e2f1a');
  R(44,89,13,15,'#6b6c42');R(63,89,13,15,'#5c5d3a');
  R(44,89,13,6,'#76774a');R(63,89,13,6,'#6b6c42');R(44,89,13,2,'#8f905e');R(63,89,13,2,'#76774a');
  R(48,95,5,4,'#2e2f1a');R(67,95,5,4,'#2e2f1a');R(49,96,3,2,'#8f905e');R(68,96,3,2,'#76774a');
  R(59,84,2,4,'#36371e');R(41,104,36,3,'#36371e');
  P([[46,62],[36,64],[33,68],[33,75],[46,75]],'#434424');P([[74,62],[84,64],[87,68],[87,75],[74,75]],'#36371e');
  P([[46,62],[36,64],[34,66],[46,65]],'#76774a');P([[74,62],[84,64],[86,66],[74,65]],'#5c5d3a');
  R(36,68,5,5,'#2e2f1a');R(79,68,5,5,'#2e2f1a');R(37,69,3,3,'#8f905e');R(80,69,3,3,'#76774a')} /* correas en pendiente sobre la manga, con su hebilla, no rectangulos sueltos */
 c.restore();
 /* cuello y cabeza */
 R(54,52,12,13,skinD);R(55,52,10,11,skin);
 R(42,36,4,10,skin);R(74,36,4,10,skinD);
 cabezaRetratoV2(c,skin,skinD);R(47,26,10,28,skinL);R(71,26,2,28,skinD);
 R(50,38,6,4,PALETTE.parchmentLight);R(64,38,6,4,PALETTE.parchmentLight);R(52,39,3,3,ch.eyes||PALETTE.brown900);R(66,39,3,3,ch.eyes||PALETTE.brown900);R(53,40,1,1,PALETTE.brown900);R(67,40,1,1,PALETTE.brown900);R(49,35,8,2,hairD);R(63,35,8,2,hairD);R(59,42,2,6,skinD);R(56,51,8,2,PALETTE.brown300);
 if(ch.sex==='F'){R(49,37,2,1,PALETTE.ink);R(69,37,2,1,PALETTE.ink);R(57,51,6,1,'#b85a6a')}
 if(ch.beard){P([[47,46],[73,46],[70,58],[50,58]],hairD);R(56,50,8,3,skin);R(57,51,6,1,PALETTE.brown300)}
 if(ch.glasses){R(48,36,10,1,PALETTE.ink);R(62,36,10,1,PALETTE.ink);R(48,36,1,7,PALETTE.ink);R(57,36,1,7,PALETTE.ink);R(62,36,1,7,PALETTE.ink);R(71,36,1,7,PALETTE.ink);R(58,38,4,1,PALETTE.ink)}
 /* pelo según estilo, con volumen y mechones */
 if(!eqArmor&&ch.shirtStyle===1){R(59,66,2,40,shirtO);P([[52,64],[60,72],[68,64],[64,64],[60,69],[56,64]],shirtD)}else if(!eqArmor&&ch.shirtStyle===2){P([[50,64],[70,64],[66,58],[54,58]],shirtD);R(52,94,16,9,shirtD);R(52,94,16,2,shirtO)}
 if(typeof eqCasco!=='undefined'&&eqCasco==='cascoMilitar'){c.save();recortarPeloRetratoCascoMilitar(c,U,ch.hairStyle)}
 /* Mi retrato usa los mismos aspectos del creador, con curvas:
    largo ondulado, media melena, coleta, Corto 1 y Corto 2. */
 const B=(fn,col,w)=>{c.save();c.scale(U,U);c.lineCap='round';c.lineJoin='round';if(w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();fn();c.stroke()}else{c.fillStyle=col;c.beginPath();fn();c.closePath();c.fill()}c.restore()};
 const espejoR=fn=>{fn(1);fn(-1)};
 if(ch.sex==='F'&&ch.hairStyle===1){/* largo ondulado: raya central,
    masas gruesas con ondas y puntas con gancho sobre el pecho */
  espejoR(sg=>{
   B(()=>{c.moveTo(60,8);c.bezierCurveTo(60+sg*9,7,60+sg*18,11,60+sg*20,18);
    c.bezierCurveTo(60+sg*22,24,60+sg*18,29,60+sg*21,35);
    c.bezierCurveTo(60+sg*23,41,60+sg*18,46,60+sg*20,53);
    c.bezierCurveTo(60+sg*22,61,60+sg*17,68,60+sg*18,76);
    c.bezierCurveTo(60+sg*19,84,60+sg*15,91,60+sg*12,89);
    c.bezierCurveTo(60+sg*10,87,60+sg*13,81,60+sg*12,73);
    c.bezierCurveTo(60+sg*11,65,60+sg*14,59,60+sg*12,51);
    c.bezierCurveTo(60+sg*10,43,60+sg*13,37,60+sg*11,30);
    c.bezierCurveTo(60+sg*8,25,60+sg*4,23,60,22)},hair);
   B(()=>{c.moveTo(60+sg*3,12);c.bezierCurveTo(60+sg*10,12,60+sg*16,16,60+sg*17,22);
    c.bezierCurveTo(60+sg*18,28,60+sg*15,33,60+sg*17,39);
    c.bezierCurveTo(60+sg*19,46,60+sg*15,52,60+sg*16,60);
    c.bezierCurveTo(60+sg*17,69,60+sg*14,78,60+sg*14,86)},hairD,1.1);
   B(()=>{c.moveTo(60+sg*3,10.5);c.bezierCurveTo(60+sg*9,10,60+sg*15,13,60+sg*18,17)},hairL,1.6);
  });
  B(()=>{c.moveTo(60,8);c.bezierCurveTo(60.2,13,59.8,18,60,22)},hairD,1);
 }else if(ch.sex==='F'&&ch.hairStyle===0){/* media melena: una sola
    masa que abraza la cara y termina en curva hacia adentro */
  B(()=>{c.moveTo(47,76);c.bezierCurveTo(41,74,38,68,38,56);
   c.bezierCurveTo(38,40,40,24,46,16);c.bezierCurveTo(51,9,69,9,74,16);
   c.bezierCurveTo(80,24,82,40,82,56);c.bezierCurveTo(82,68,79,74,73,76);
   c.bezierCurveTo(75,70,75,62,74,54);c.bezierCurveTo(73,44,73,34,74,27);
   c.bezierCurveTo(69,21,51,21,46,27);c.bezierCurveTo(47,34,47,44,46,54);
   c.bezierCurveTo(45,62,45,70,47,76)},hair);
  espejoR(sg=>{
   B(()=>{c.moveTo(60+sg*17,22);c.bezierCurveTo(60+sg*19,34,60+sg*19,50,60+sg*17,63);
    c.bezierCurveTo(60+sg*16,69,60+sg*14,73,60+sg*12,75)},hairD,1);
   B(()=>{c.moveTo(60+sg*14,25);c.bezierCurveTo(60+sg*15,38,60+sg*15,54,60+sg*15,65);
    c.bezierCurveTo(60+sg*15,70,60+sg*13,73,60+sg*12,74)},hairL,.8);
  });
  B(()=>{c.moveTo(48,17);c.bezierCurveTo(54,12,66,12,72,17)},hairL,1.2);
 }else if(ch.sex==='F'&&ch.hairStyle===4){/* coleta curvada */
  B(()=>{c.moveTo(74,15);c.bezierCurveTo(82,16,85,24,84,36);
   c.bezierCurveTo(83,48,84,58,80,66);c.bezierCurveTo(76,59,75,48,76,36);
   c.bezierCurveTo(77,26,76,19,74,15)},hair);
  B(()=>{c.moveTo(41,30);c.bezierCurveTo(40,17,48,8,60,8);
   c.bezierCurveTo(72,8,80,17,79,30);c.bezierCurveTo(73,24,66,21,58,22);
   c.bezierCurveTo(50,23,44,26,41,30)},hair);
  c.save();c.scale(U,U);c.translate(76,16);c.rotate(-.35);c.fillStyle='#c02818';
  c.beginPath();c.ellipse(0,0,3.4,2.2,0,0,Math.PI*2);c.fill();c.restore();
  B(()=>{c.moveTo(81,24);c.bezierCurveTo(82,36,81,50,79,61)},hairD,1);
 }else if(ch.hairStyle===3){P([[43,24],[45,13],[60,9],[75,13],[77,24]],PALETTE.hpRed);R(46,13,20,3,PALETTE.warning);R(40,23,40,4,PALETTE.brown500);R(44,27,4,9,ch.hairUnder||hairD);R(72,27,4,9,ch.hairUnder||hairD)}
 else if(ch.sex==='M'&&ch.hairStyle===2){/* Corto 2 texturizado */
  B(()=>{c.moveTo(41,31);c.bezierCurveTo(40,22,43,15,48,12);
   c.bezierCurveTo(49,8,53,10,55,7);c.bezierCurveTo(58,11,61,7,64,10);
   c.bezierCurveTo(67,7,70,11,73,10);c.bezierCurveTo(79,13,81,21,79,31);
   c.bezierCurveTo(75,26,71,29,67,25);c.bezierCurveTo(63,29,59,24,55,28);
   c.bezierCurveTo(51,24,46,29,41,31)},hair);
  [[48,15,52,20],[57,13,60,19],[66,14,69,20],[73,17,75,23]].forEach(q=>
   B(()=>{c.moveTo(q[0],q[1]);c.bezierCurveTo(q[0]+1,q[1]+3,q[2]-1,q[3]-2,q[2],q[3])},hairL,.9));
  R(42,27,4,10,hair);R(74,27,4,10,hair);
 }else{/* Corto 1 lateral: barrido diagonal con punta y muesca */
  B(()=>{c.moveTo(41,31);c.bezierCurveTo(40,18,47,9,58,8);
   c.bezierCurveTo(62,8,63,11,67,10);c.bezierCurveTo(76,11,81,18,80,28);
   c.bezierCurveTo(79,33,75,34,71,31);c.bezierCurveTo(63,24,52,22,44,27);
   c.bezierCurveTo(42,28,41,30,41,31)},hair);
  B(()=>{c.moveTo(47,14);c.bezierCurveTo(56,11,68,13,76,20)},hairL,1.5);
  B(()=>{c.moveTo(45,23);c.bezierCurveTo(54,19,65,21,73,28)},hairD,.9);
  R(42,27,4,10,hair);R(74,27,4,10,hair);
 }
 if(typeof eqCasco!=='undefined'&&eqCasco==='cascoMilitar')c.restore();
 retratoArmadura(R,P,c,U,ch.hair)}
/* Soy el unico personaje del juego: me expongo con un solo nombre
   para mundo, retrato, ventana, miniaturas, muerto y durmiendo. */
window.PersonajeV2={dibujar:dibujarFiguraV2,retrato:retratoV2,muerto:muertoV2,caido:caidoV2,durmiendo:durmiendoV2,fijo:FIJO_V2};
})();
