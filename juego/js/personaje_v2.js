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
 c.strokeStyle=OUT_V2;c.lineWidth=.34;c.beginPath();
 if(atras)c.ellipse(0,0,rx,ry,0,-2.35,2.35,false);
 else c.ellipse(0,0,rx,ry,0,Math.PI*1.25,-Math.PI*.25,true);
 c.stroke()}
/* mano cerrada sobre el agarre: palma elipse y deditos curvos */
function manoV2(c,cx,gy,s,TX,x,y,skin,skinD){
 const [px,py]=PV2(cx,gy,s,TX,x,y),k=s*KS_V2;
 c.save();c.translate(px,py);c.scale(k,k);c.lineCap='round';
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
 c.save();c.translate(px,py);c.scale(k,k);c.lineCap='round';
 palmaV2(c,1.55,1.85,skin,false);
 for(let i=0;i<4;i++){const fx=sgn*(-.95+i*.63),fl=1.25-(i===0||i===3?.4:0);
  c.strokeStyle=skin;c.lineWidth=.92;c.beginPath();
  c.moveTo(fx,1.0);c.lineTo(fx+sgn*.08,1.0+fl);c.stroke();
  if(i<3){c.strokeStyle=OUT_V2;c.lineWidth=.22;c.beginPath();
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
 c.save();c.translate(px,py);c.scale(k,k);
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
let _v2PickSpr=null;
function spritePicoV2(){if(_v2PickSpr)return _v2PickSpr;const cv=document.createElement('canvas');cv.width=240;cv.height=192;const g=cv.getContext('2d');g.fillStyle='#7a5a34';g.fillRect(24,84,192,24);g.fillStyle='#e8e8f0';g.fillRect(204,28,24,136);g.fillStyle='#ffffff';g.fillRect(204,28,6,136);g.fillStyle='#9a9aa2';g.fillRect(204,28,24,16);g.fillRect(204,148,24,16);_v2PickSpr=cv;return cv}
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
function dibujarPeloV2(c,cx,gy,s,o,d,TX,ox,oy,sq){const KS=0.75;const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x+ox,y+oy)*s*KS),Math.round(gy+(y+oy)*s*KS),Math.max(1,Math.round(w*sq*s*KS)),Math.max(1,Math.round(h*s*KS)))};const hs=o.hairStyle||0,hair=o.hair,hairL=tonoV2(hair,o.pl?.24:.35),hairD=tonoV2(hair,o.pl?-.3:-.4),zm=o.zm?1:0;
 if(zm){/* pelo escaso de zombi: mechones sueltos y calvas */
  R2(-6.2,-38.4,12.4,1.7,hairD);R2(-5.4,-38.6,2,2.6,hairD);R2(-0.8,-38.8,1.7,2.4,hairD);R2(3.4,-38.5,2,2.8,hairD);R2(-6.4,-36.8,1.4,2.6,hairD);R2(4.8,-35.4,1.4,2,hairD);return}
 if(hs===3){/* GORRA: cúpula con luz, botón, visera según la dirección y pelo por debajo */
  R2(-6.5,-38.6,13,4.8,hairD);R2(-6.5,-38.6,13,3.6,hair);R2(-6.5,-38.6,7,1.6,hairL);R2(-0.6,-39.2,1.4,1.2,hairL);
  if(d===2)R2(-6.5,-34.8,13,1.8,hairD);else if(d===1)R2(2,-35.4,7,1.8,hairD);else if(d===3)R2(-9,-35.4,7,1.8,hairD);
  R2(-6.5,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');R2(4.7,-34.6,1.8,3.4,o.hairUnder||'#3a2a1c');return}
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
const _v2TorchImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='assets/images/antorcha_mano.webp';return im})():null;
/* Mi bate sostenido es el mismo archivo del icono, no una imitacion
   por codigo: madera clara con vetas, mango negro acanalado y pomo.
   Lo giro para que el eje quede vertical en coordenadas locales y
   anclo el origen en el centro del mango negro; el giro de la
   direccion y del golpe lo sigue haciendo quien me dibuja, y las
   dos manos se pintan despues sobre ese mango. */
const _v2BatImg=(typeof Image!=='undefined')?(()=>{const im=new Image();im.src='assets/items/bate.webp';return im})():null;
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
 const TX=(x,y)=>x*sq8+lean8*Math.max(0,-y)*0.055;
 const R2=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(cx+TX(x,y)*s*KS),Math.round(gy+y*s*KS),Math.max(1,Math.round(w*sq8*s*KS)),Math.max(1,Math.round(h*s*KS)))};
 const Ln2=(x0,y0,x1,y1,col,t)=>{x0=Math.round(cx+TX(x0,y0)*s*KS);y0=Math.round(gy+y0*s*KS);x1=Math.round(cx+TX(x1,y1)*s*KS);y1=Math.round(gy+y1*s*KS);const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let er=dx+dy;for(;;){c.fillStyle=col;c.fillRect(x0,y0,Math.max(1,Math.round(t*s*KS)),Math.max(1,Math.round(t*s*KS)));if(x0===x1&&y0===y1)break;const e2=2*er;if(e2>=dy){er+=dy;x0+=sx}if(e2<=dx){er+=dx;y0+=sy}}};
 /* Sombras suaves para mi personaje: con factores fuertes el pelo
    rubio y la camisa roja se leian como manchas oscuras en el
    sprite pequeno del creador y a tamano de juego. El retrato
    grande conserva su sombreado propio, mas marcado. */
 const skin=o.skin,skinL=tonoV2(skin,pl0?.3:.28),skinD=tonoV2(skin,pl0?-.3:-.28);
 const shirt=hit?'#e85a5a':o.shirt,shirtL=tonoV2(shirt,pl0?.3:.32),shirtD=tonoV2(shirt,pl0?-.28:-.32),shirtO=tonoV2(shirt,pl0?-.45:-.58);
 const pants=o.pants,pantsL=tonoV2(o.pants,pl0?.3:.32),pantsD=tonoV2(o.pants,pl0?-.3:-.32);
 const boot=o.shoes||'#241b12',bootL=tonoV2(boot,.35),bootDv2=tonoV2(boot,-.45),stain='#5c2b20',hairD=tonoV2(o.hair,-.4);
 const pl=o.pl?1:0,rec=pl?(o.rec||0):0,gunSide=(o.gunHand===0?0:1);
 const sw=Math.sin(e.ph),liftAmp=zm?(e.t===1?4.4:3.4):(pl&&o.run?5:3.4),liftL=Math.max(0,sw)*liftAmp,liftR=Math.max(0,-sw)*liftAmp,bob=-Math.abs(sw)*(zm?0.9:(pl&&o.run?1.3:0.9)),hipY=-14+bob;const stride=zm?sw*1.8:0;
 /* Fase 4: inclinación del tronco al moverse (más al correr) y empuje
    hacia atrás al disparar. */
 const hurtK=pl?(o.hurt||0):0,useK=(pl&&o.use>=0&&!(o.axeT>=0&&o.axeT<.52))?Math.sin(o.use*Math.PI):0;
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
 const axeOn=axeT>=0&&axeT<.52&&minePh<0;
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
  let ki=0;while(ki<KT.length-2&&axeT>KT[ki+1])ki++;
  let kk=(axeT-KT[ki])/(KT[ki+1]-KT[ki]);kk=Math.max(0,Math.min(1,kk));
  kk=(ki===3||ki===4)?kk*kk:kk*kk*(3-2*kk);        /* descenso: acelera */
  const L=(arr)=>arr[ki]+(arr[ki+1]-arr[ki])*kk;
  const th=L(KTH);
  const phiX=afx>=0?-th:180+th;
  const phiN=th>=80?-90-(th-80)*.3:(th>=20?-90+(80-th)*.2:-78+(20-th)*.18);
  const phiS=th>=80?-55-(th-80)*.4:(th>=20?-55+(80-th)*1.08:10+(20-th)*1.0);
  const phiY=afy>=0?phiS:phiN;
  const wy=Math.abs(afy)/(Math.abs(afx)+Math.abs(afy)||1);
  let dphi=phiY-phiX;while(dphi>180)dphi-=360;while(dphi<-180)dphi+=360;
  const phi=(phiX+dphi*wy)*Math.PI/180;
  axePose={th,phi,ux:Math.cos(phi),uy:Math.sin(phi),afx,afy,
   gx:L(KGX)*afx,gy:-23+L(KGY)+L(KGYF)*afy,
   leanX:L(KLX)*afx,leanY:afy*(ki>=5?1.6:0.6),crouch:L(KCR)};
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
 torsoV2(c,cx,gy,s,TX,lx,bob2+(axePose?axePose.leanY:0),shirtO,sq8,lean8,pf?5.3:(d8!==null&&d8%2===1?6.6:7.8));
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
  if(d!==1)hombroV2(c,cx,gy,s,TX,-1,lx,bob2,shirtD,shirt,shirtO,sq8,lean8,pf);
  if(d!==3)hombroV2(c,cx,gy,s,TX,1,lx,bob2,shirt,shirtL,shirtD,sq8,lean8,pf)}
 /* Coraza visible sobre el torso si la lleva equipada. */
 if(pl&&o.armor){/* chaleco verde oliva militar como el icono de su ranura, en las 8 direcciones */
  B(-7.6,-26.8,15.2,11.4,'#2e2f1a');B(-6.8,-26,13.6,10,'#5c5d3a');
  if(d===2){B(-6.8,-26,4.6,10,'#76774a');B(3,-26,3.8,10,'#434424');
   B(-5.6,-24.6,11.2,2.6,'#6b6c42');B(-5.6,-24.6,11.2,.8,'#8f905e');B(-2.2,-24.6,.8,2.6,'#434424');B(1.4,-24.6,.8,2.6,'#434424');
   B(-6.2,-20.4,5.4,3.6,'#2e2f1a');B(.8,-20.4,5.4,3.6,'#2e2f1a');
   B(-5.8,-20,4.6,3,'#6b6c42');B(1.2,-20,4.6,3,'#5c5d3a');B(-5.8,-20,4.6,1.1,'#76774a');B(1.2,-20,4.6,1.1,'#6b6c42')}
  else if(d===0){B(-6.8,-26,2.4,10,'#434424');B(4.4,-26,2.4,10,'#434424');B(-.5,-26,1,10,'#36371e');
   B(-5.6,-23.4,11.2,1,'#434424');B(-5.6,-20.6,11.2,1,'#434424')}
  else{const sg=d===1?1:-1;B(sg>0?2.6:-6.8,-26,4.2,10,'#76774a');B(sg>0?-6.8:3.4,-26,3.4,10,'#434424');
   B(sg>0?3:-6.2,-20.4,3.2,3.4,'#2e2f1a');B(sg>0?3.4:-5.8,-20,2.4,2.8,'#6b6c42')}
  B(-6.8,-21.6,13.6,.9,'#36371e');B(-6.8,-17.4,13.6,1.2,'#36371e')}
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
 else seg(q2,q0,(ph-0.8)/0.2*0.5)}const dx2=Ax-Sx,dy2=Ay-Sy,hl=Math.hypot(dx2,dy2)||1;mNx=dx2/hl;mNy=dy2/hl;mHx=Ax;mHy=Ay;mGx=Ax-mNx*16;mGy=Ay-mNy*16}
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
   cabezaV2(c,cx,gy,s,TX,lx+(axePose?axePose.leanX:0),bob2+(axePose?axePose.leanY:0),skin,skinD,d,sq8,lean8);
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
 if(pl&&minePh>=0){brazoV2(c,cx,gy,s,TX,-6+lx,-24+bob2,mGx,mGy,3.7,shirt,shirtL);brazoV2(c,cx,gy,s,TX,6+lx,-24+bob2,mGx,mGy,3.7,shirt,shirtL);manoV2(c,cx,gy,s,TX,mGx,mGy,skin,skinD);const spr=spritePicoV2(),sc=s*KS/8;c.save();c.translate(Math.round(cx+mGx*s*KS),Math.round(gy+mGy*s*KS));c.rotate(Math.round(Math.atan2(mNy,mNx)/0.03)*0.03);c.imageSmoothingEnabled=true;c.drawImage(spr,-88*sc,-96*sc,240*sc,192*sc);c.restore()}
 if(axeOn){const ap=axePose,Gx=ap.gx+lx,Gy=ap.gy+bob2;
  const h1x=Gx-ap.ux*3.4,h1y=Gy-ap.uy*3.4,h2x=Gx+ap.ux*3.4,h2y=Gy+ap.uy*3.4;
  const shLx=-6.4+lx+ap.leanX,shRx=6.4+lx+ap.leanX,shY=-24.8+bob2+ap.leanY;
  /* ambos brazos agarran el mango, haya lo que haya en la otra mano */
  brazoV2(c,cx,gy,s,TX,shLx,shY,ap.afx>=0?h1x:h2x,ap.afx>=0?h1y:h2y,3.7,shirt,shirtL);
  brazoV2(c,cx,gy,s,TX,shRx,shY,ap.afx>=0?h2x:h1x,ap.afx>=0?h2y:h1y,3.7,shirt,shirtL);
  const spr=spriteHachaV2(o.axeId||'hachaPiedra'),sc=s*KS/8;
  c.save();c.translate(Math.round(cx+TX(Gx,Gy)*s*KS),Math.round(gy+Gy*s*KS));c.rotate(ap.phi);
  c.imageSmoothingEnabled=true;c.drawImage(spr,-76*sc,-80*sc,288*sc,160*sc);c.restore();
  manoV2(c,cx,gy,s,TX,h1x,h1y,skin,skinD);manoV2(c,cx,gy,s,TX,h2x,h2y,skin,skinD);
  _v2AxeDbg={t:axeT,th:Math.round(ap.th),phi:Math.round(ap.phi*180/Math.PI),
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
 if(typeof eqArmor!=='undefined'&&eqArmor){R(sx+2,sy-6,14,8,'#5c5d3a');R(sx+2,sy-6,14,2,'#76774a');R(sx+2,sy-1,14,1,'#36371e');R(sx+6,sy-4,4,3,'#434424')} /* el chaleco verde tambien se me ve muerto */
 R(sx+1,sy-6,2,8,'#2a2018');R(sx+5,sy-2,9,3,shD);R(sx+13,sy-2,3,3,o.skin); /* cinturon y brazo */
 R(sx+16,sy-7,8,8,o.skin);R(sx+16,sy-7,8,2,skL);R(sx+16,sy-7,8,3,o.hair);
 R(sx+20,sy-4,2,1,'#111');R(sx+17,sy-2,3,1,skD)}
/* Caido boca arriba por una explosion: de frente al cielo, brazos a
   los lados; ojos abiertos si me voy a levantar, cerrados si mori. */
function caidoV2(sx,sy,ojosCerrados){const o=(typeof myChar!=='undefined'&&myChar)?myChar:FIJO_V2;
 const skD=tonoV2(o.skin,-.3),shL=tonoV2(o.shirt,.25),shD=tonoV2(o.shirt,-.35),paL=tonoV2(o.pants,.25),paD=tonoV2(o.pants,-.3);
 /* Tumbado de verdad: giro mi cuerpo boca arriba en el suelo. */
 X.save();X.translate(sx,sy-14);X.rotate(Math.PI/2);X.translate(-sx,-(sy-14));
 X.fillStyle='rgba(0,0,0,.32)';X.beginPath();X.ellipse(sx,sy-26,18,30,0,0,7);X.fill();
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
 if(typeof eqArmor!=='undefined'&&eqArmor){R(sx-10,sy-44,20,17,'#5c5d3a');R(sx-10,sy-44,20,3,'#76774a');R(sx-8,sy-38,6,6,'#434424');R(sx+2,sy-38,6,6,'#434424');R(sx-10,sy-28,20,2,'#36371e')}
 /* cabeza mirando al cielo */
 if(o.sex==='F'){R(sx-10,sy-56,4,17,o.hair);R(sx+6,sy-56,4,17,o.hair)}
 R(sx-8,sy-56,16,14,skD);R(sx-7,sy-56,14,13,o.skin);
 R(sx-8,sy-56,16,5,o.hair);R(sx-8,sy-52,3,7,o.hair);R(sx+5,sy-52,3,7,o.hair);
 if(ojosCerrados){R(sx-5,sy-48,3,1,'#141210');R(sx+2,sy-48,3,1,'#141210')}
 else{R(sx-5,sy-49,2,2,'#141210');R(sx+3,sy-49,2,2,'#141210')}
 R(sx-1,sy-47,2,3,skD);R(sx-2,sy-44,4,1,'#8a5a38');
 if(o.beard){R(sx-6,sy-45,12,4,o.hair);R(sx-2,sy-44,4,1,o.skin)}X.restore()}
function durmiendoV2(cx,cy){const s=sleepSeq;if(!s)return;const b=s.bed;const x=Math.round(b.tx*T-cx),y=Math.round(b.ty*T-cy);const o=(typeof myChar!=='undefined'&&myChar)?myChar:FIJO_V2;const open=sleepEyesOpen();const skin=o.skin,skinD=tonoV2(skin,-.3),hair=o.hair;
 if(b.rot){RV2(x+9,y+6,14,13,skinD);RV2(x+10,y+7,12,11,skin);RV2(x+9,y+5,14,5,hair);RV2(x+9,y+9,3,5,hair);RV2(x+20,y+9,3,5,hair);RV2(x+12,y+5,6,2,'#3a3a3a');if(open){RV2(x+13,y+12,2,2,'#141210');RV2(x+18,y+12,2,2,'#141210')}else{RV2(x+12,y+13,3,1,'#141210');RV2(x+18,y+13,3,1,'#141210')}RV2(x+14,y+16,5,2,'#8a5a38');RV2(x+8,y+20,16,7,(typeof eqArmor!=='undefined'&&eqArmor?'#5c5d3a':o.shirt));RV2(x+5,y+26,22,34,'#8a4a3a');RV2(x+5,y+26,22,4,'#a05a48')}
 else{RV2(x+6,y+9,13,14,skinD);RV2(x+7,y+10,11,12,skin);RV2(x+5,y+9,5,14,hair);RV2(x+7,y+8,11,4,hair);RV2(x+9,y+8,5,2,'#3a3a3a');if(open){RV2(x+11,y+14,2,2,'#141210');RV2(x+15,y+14,2,2,'#141210')}else{RV2(x+10,y+15,3,1,'#141210');RV2(x+15,y+15,3,1,'#141210')}RV2(x+12,y+19,5,2,'#8a5a38');RV2(x+20,y+10,7,12,(typeof eqArmor!=='undefined'&&eqArmor?'#5c5d3a':o.shirt));RV2(x+26,y+7,34,18,'#8a4a3a');RV2(x+26,y+7,4,18,'#a05a48')}}
function retratoV2(cv,ch){if(!cv)return;ch={...FIJO_V2,...(ch||{})};const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,360,540);c.translate(180,540);c.scale(1.32,1.04);c.translate(-180,-540);const U=3;const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*U,y*U,w*U,h*U)};const P=(pts,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0]*U,pts[0][1]*U);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]*U,pts[i][1]*U);c.closePath();c.fill()};
 const skin=ch.skin,skinL=tonoV2(skin,.22),skinD=tonoV2(skin,-.3),shirt=ch.shirt,shirtL=tonoV2(shirt,.28),shirtD=tonoV2(shirt,-.35),shirtO=tonoV2(shirt,-.55),pants=ch.pants,pantsL=tonoV2(pants,.28),pantsD=tonoV2(pants,-.35),hair=ch.hair,hairL=tonoV2(hair,.3),hairD=tonoV2(hair,-.35);
 /* sombra suave bajo los pies */
 c.fillStyle='rgba(74,47,20,.18)';c.beginPath();c.ellipse(180,512,86,13,0,0,Math.PI*2);c.fill();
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
 if(eqArmor){/* Chaleco antibalas verde oliva militar, como el icono de su ranura: correas de hombro con hebilla, panel MOLLE en el pecho y dos bolsillos grandes con tapa. Antes lo pintaba azul acero y no se parecia al icono. */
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
 if(ch.hairStyle===4){P([[43,25],[45,13],[60,9],[75,13],[77,25],[72,21],[58,19],[48,22]],hairD);P([[45,23],[47,15],[60,12],[73,15],[75,23],[62,19],[50,21]],hair);R(74,20,6,26,hair);R(73,18,8,4,'#c02818');R(43,24,4,8,hair)}
 else if(ch.hairStyle===3){P([[43,24],[45,13],[60,9],[75,13],[77,24]],PALETTE.hpRed);R(46,13,20,3,PALETTE.warning);R(40,23,40,4,PALETTE.brown500);R(44,27,4,9,ch.hairUnder||hairD);R(72,27,4,9,ch.hairUnder||hairD)}
 else if(ch.hairStyle===1){P([[42,26],[44,13],[60,9],[76,13],[78,26],[77,40],[74,52],[77,64],[72,74],[67,64],[70,50],[69,28],[51,28],[50,50],[53,64],[48,74],[43,64],[46,52],[43,40]],hairD);P([[45,25],[47,15],[60,12],[73,15],[75,25],[74,38],[72,50],[74,62],[71,70],[68,62],[69,48],[68,27],[52,27],[51,48],[52,62],[49,70],[46,62],[48,50],[46,38]],hair);R(46,17,10,3,hairL);R(47,30,2,10,hairL);R(48,42,2,10,hairL);R(47,54,2,8,hairD);R(71,30,2,10,hairD);R(70,42,2,10,hairD);R(71,54,2,8,hairL)}
 else if(ch.hairStyle===2){P([[43,25],[45,13],[62,9],[77,15],[76,25],[70,21],[58,19],[48,22]],hairD);P([[45,23],[47,15],[62,12],[74,17],[73,22],[62,19],[50,21]],hair);R(49,15,12,3,hairL);R(43,24,4,8,hair);R(73,24,4,8,hair)}
 else if(ch.sex==='F'){P([[43,30],[42,17],[49,9],[60,7],[71,9],[78,17],[77,30],[74,44],[69,48],[70,34],[66,28],[60,25],[54,28],[50,34],[51,48],[46,44]],hairD);P([[45,28],[45,18],[51,12],[60,10],[69,12],[75,18],[75,28],[72,42],[69,44],[69,33],[65,26],[60,24],[55,26],[51,33],[51,44],[48,42]],hair);R(49,14,8,3,hairL);R(46,30,2,10,hairL);R(72,30,2,10,hairD)}else{P([[42,30],[41,18],[47,10],[58,7],[70,9],[78,16],[79,26],[75,32],[72,25],[67,30],[61,24],[55,30],[49,25],[44,32]],hairD);P([[44,28],[44,18],[50,12],[59,10],[69,12],[76,18],[76,27],[72,30],[67,25],[61,21],[55,26],[49,23],[46,29]],hair);R(50,14,2,6,hairL);R(66,15,2,5,hairL);R(42,27,5,13,hair);R(73,27,5,13,hair)}}
/* Soy el unico personaje del juego: me expongo con un solo nombre
   para mundo, retrato, ventana, miniaturas, muerto y durmiendo. */
window.PersonajeV2={dibujar:dibujarFiguraV2,retrato:retratoV2,muerto:muertoV2,caido:caidoV2,durmiendo:durmiendoV2,fijo:FIJO_V2};
})();
