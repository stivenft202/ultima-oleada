/* gore.js — Sangre, desmembramientos y muerte.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- GORE ---------- */
/* Manchas de sangre persistentes (antes se pintaban en el lienzo stC del
   mapa entero): ahora son una lista (x, y, radio, color, semilla); el
   render las dibuja solo si están en pantalla. Cada mancha regenera sus
   gotas de forma determinista a partir de su semilla (mismo aspecto en
   cada cuadro, sin parpadeo). Tope 2000 (se descarta la más vieja). */
let decals=[];
const STAMP_NEGRAS=['#1c1c1c','#2a2a2a','#333333','#24211c','#33302a'];
function stamp(x,y,r,col){
 /* Grieta negra de explosion solo en suelo: si el centro cae en
    agua (mar, rio, lago) no se estampa nada. */
 if(STAMP_NEGRAS.includes(col)&&typeof waterPx==='function'&&waterPx(x,y))return;
 if(decals.length>=2000)decals.shift();
 decals.push({x:Math.round(x),y:Math.round(y),r:r,col:col,s:(Math.random()*2147483646|0)+1})}
/* Gotitas de sangre sobre el jugador cuando lo atacan (realismo). */
function playerDroplets(){for(let i=0;i<5;i++)Pa.push({x:P.x+rr(-6,6),y:P.y-12+rr(-8,4),vx:rr(-15,15),vy:rr(10,50),l:rr(.25,.5),c:i%2?'#c0283a':'#8a1020',s:2})}
const _paFree=[];function paNew(x,y,vx,vy,l,c,s,k){const p=_paFree.pop()||{};p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.l=l;p.c=c;p.s=s;p.k=k;return p}
function blood(x,y,vx,vy,n,chunk){if(!gore)n=Math.ceil(n/3);n=Math.max(1,Math.round(n*fxQ));for(let i=0;i<n&&Pa.length<350*fxQ;i++){const a=rnd()*6.28,s=rr(20,120);Pa.push(paNew(x,y,vx*.4+Math.cos(a)*s,vy*.4+Math.sin(a)*s,rr(.2,.55),i%3?'#8a1020':'#5e0a14',2))}
 if(chunk&&gore)for(const c of ['#8fa87a','#8a1020','#4b5d6a','#8fa87a'])Pa.push({x,y:y-8,vx:vx*.3+rr(-90,90),vy:vy*.3+rr(-120,40),l:rr(.35,.6),c,s:4})}
/* Objetos que caen al suelo (vida, munición, dinero). */
function dropPickup(x,y,crate){const q=Math.random();let kind=crate&&q>=.82?'coffee':q<.4?'hp':q<.7?'ammo':'money';
 /* En supervivencia no hay dinero: ese hueco del sorteo cae como
    municion. En oleadas sigue cayendo dinero como siempre. */
 if(kind==='money'&&typeof gameMode!=='undefined'&&gameMode==='supervivencia')kind='ammo';
 /* Si viene de una caja lo marco: en el suelo se dibuja como
    montoncito de sprites, que una sola bala plana entre la hierba
    parecia caja vacia y solo se veia la E. */
 Pk.push({x,y,kind:kind,crate:crate?1:0})}
function barrelBoom(tx,ty){const x=tx*T+16,y=ty*T+16;M[ty][tx]=0;paintTile(tx,ty);
 for(const z of Z){if(!z.dead&&Math.hypot(z.x-x,z.y-y)<80){sGrowlHurt(z.t);const d=Math.hypot(z.x-x,z.y-y);z.hp-=120;dmgNum(z.x,z.y-12,120,z);z.f=.15;if(z.hp<=0){z.dead=1;z.lastW=1;z.kb={vx:(z.x-x)*3,vy:(z.y-y)*3}}else if(d<40)tryDismemberZombie(z,1,true);else tryDismemberZombie(z,1,false)}}
 /* El jugador también puede ser desmembrado por la explosión: muy raro,
    pero más probable si tiene poca salud. La explosión no le quita vida. */
 if(!godMode&&!P.dead&&!P.dying&&Math.hypot(P.x-x,P.y-y)<80){const p=P.hp<30?0.25:0.06;if(Math.random()<p)startDismemberDeath(Math.random()<0.5?'arm':'leg')}
 for(let i=0;i<Math.round(22*fxQ);i++){const a=rr(0,6.28),s=rr(30,160);Pa.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-60,l:rr(.3,.7),c:['#ffd166','#e8742c','#c0283a','#ff9a3a'][i%4],s:rr(3,6),k:'f'})}
 for(let i=0;i<Math.round(12*fxQ);i++)Pa.push({x:x+rr(-14,14),y:y+rr(-10,10),vx:rr(-15,15),vy:rr(-40,-15),l:rr(.8,1.6),c:['#5a5a5a','#7a7a7a','#3a3a3a','#8a8a8a'][i%4],s:rr(4,7),k:'s'});
 /* Fuego de la explosión contra muros cercanos: la madera sufre,
    la piedra no arde, el hierro casi inmune (factor en WALL_MAT). */
 if(typeof damageWall==='function')for(let wy=ty-2;wy<=ty+2;wy++)for(let wx=tx-2;wx<=tx+2;wx++){const wd=Math.hypot(wx-tx,wy-ty);if(wd<=2.2)damageWall(wx,wy,90*(1-wd/3),'fuego')}
 blood(x,y,0,0,20,1);stamp(x,y,20,'#8a1020');shake=12;sBoom();flashLight(x,y,130)}

/* Botin de cajas destruibles de madera (4), las unicas que dejo.
   El Word CONTENEDORES_E_ITEMS.docx no define estas cajas (su Tabla
   1 trae cofres, caja fuerte, maletin, costal, bolsa, caneca,
   colocables y cajas de comida/pescados), asi que esta tabla es
   mia, sobre el botin de siempre (venda/municion/cafe) mas manzana,
   y con caja vacia: madera 35 % vacia. El contenido ya viene
   asignado por la semilla en el plan de cada caja; al romperla solo
   lo dejo caer al suelo, no lo sorteo en ese momento. Metal y
   militar quedan como estaban. */
function crateLoot(t,x,y,plan){
 const loot=plan?plan.loot:(typeof crateLootSeeded==='function'
  ?crateLootSeeded(t,caveRng((((typeof contentSeed!=='undefined'?contentSeed:7)^Math.imul(Math.floor(x/T)+1,2654435761)^Math.imul(Math.floor(y/T)+1,40503))>>>0)))
  :null);
 if(!loot)return 0; /* caja vacia: ningun texto, solo se rompe */
 let n=0;
 const drop=(kind,id,nn)=>{Pk.push({x:x+rr(-6,6),y:y+rr(-2,6),kind:kind,id:id,n:nn||1,crate:1});n++};
 if(loot.kind==='res'){for(let i=0;i<(loot.n||1);i++)drop('res',loot.id,1)}
 else drop(loot.kind,loot.id,loot.n||1);
 return n;
}
function breakCrate(tx,ty,t){const x=tx*T+16,y=ty*T+16;
 const plan=t===4&&typeof cratePlanAt==='function'?cratePlanAt(tx,ty):null;
 if(plan&&typeof crateState!=='undefined')crateState[plan.key]={dead:1};
 M[ty][tx]=plan?plan.base:((typeof inCave!=='undefined'&&inCave)?82:0);paintTile(tx,ty);
 if(t===10){for(let i=0;i<14;i++)Pa.push({x,y,vx:rr(-140,140),vy:rr(-160,20),l:rr(.3,.6),c:['#5a6a7a','#7a8a9a','#8a9aab','#3a4a5a'][i%4],s:rr(2,4)});for(let i=0;i<6;i++)Pa.push({x,y,vx:rr(-200,200),vy:rr(-140,60),l:.18,c:'#ffe9a0',s:2});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});if(Math.random()<.5)dropPickup(x,y,true)}
 else if(t===18){for(let i=0;i<14;i++)Pa.push({x,y,vx:rr(-150,150),vy:rr(-160,30),l:rr(.35,.7),c:['#3a4a2a','#5a6a3a','#2a3a1a','#6a7a4a'][i%4],s:rr(2,4)});for(let i=0;i<6;i++)Pa.push({x,y,vx:rr(-200,200),vy:rr(-140,60),l:.18,c:'#ffe9a0',s:2});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});if(Math.random()<.7)dropPickup(x,y,true)}
 else{for(let i=0;i<16;i++)Pa.push({x,y,vx:rr(-150,150),vy:rr(-170,30),l:rr(.35,.7),c:['#7a2b2b','#9a3b3b','#5a3a1a','#8a5a2e','#6b4a2a'][i%5],s:rr(2,4)});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#a88a5a',s:rr(4,6),k:'s'});crateLoot(t,x,y,plan)}}
/* Durabilidad de objetos: vida por tile. Caja de madera 34: son 5
   punos de 7 de dano, y las armas blancas tardan menos segun su
   dano (hacha de piedra 11 = 4 golpes, machete 30 = 2, hacha de
   acero 37 = 1). Una sola bala basta para la madera (las balas
   llegan con 99 contra ella). Metal 4, militar 6 y barril 5 quedan
   como estaban: bala de 2, barril explota con bala y con el puno
   se destruye sin explotar. */
const TILE_HP={4:34,10:4,9:5,18:6};
let crateDestroySoundI=0;
function playCrateDestroySound(){
 /* Alterno en orden fijo: candidato 2, candidato 3 y el
    destroy_wood1 que deje en Drive; asi se oyen los tres por
    turnos y ninguno se repite dos veces seguidas. */
 const keys=['cajaDestruccion2','cajaDestruccion3','cajaDestruccion'];
 playAU(keys[crateDestroySoundI++%keys.length]);
}
let crateHitT={};
function crateNearTarget(){
 /* Caja de madera pegada a mi (1 tile, tambien diagonal):
    manda el cursor sobre la caja, o la del arco de apuntado. */
 if(typeof P==='undefined'||!P)return null;
 const ptx=Math.floor(P.x/T),pty=Math.floor(P.y/T);let bt=null,btd=1e9;
 const mwx=(typeof mx!=='undefined'?mx+camX:NaN),mwy=(typeof my!=='undefined'?my+camY:NaN);
 for(let ty=pty-1;ty<=pty+1;ty++)for(let tx=ptx-1;tx<=ptx+1;tx++){
  if(tx<0||ty<0||tx>=MW||ty>=MH)continue;const t=M[ty][tx];if(t!==4)continue;
  if(dev==='kb'&&mwx>=tx*T&&mwx<tx*T+T&&mwy>=ty*T-6&&mwy<ty*T+T)return[tx,ty];
  const dx=tx*T+16-P.x,dy=ty*T+16-P.y,d=Math.hypot(dx,dy);
  let da=Math.abs(Math.atan2(dy,dx)-aim);if(da>Math.PI)da=2*Math.PI-da;
  if(da<1.4&&d<btd){btd=d;bt=[tx,ty]}}
 return bt;
}
function hitCrate(tx,ty,dmg,kind){
 const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 if(t!==4)return false;
 const k=tx+','+ty,x=tx*T+16,y=ty*T+16;
 const plan=typeof cratePlanAt==='function'?cratePlanAt(tx,ty):null;
 const st=plan&&typeof crateState!=='undefined'?crateState[plan.key]:null;
 if(!(k in tileHp))tileHp[k]=(st&&st.hp>0)?st.hp:TILE_HP[t];
 tileHp[k]-=dmg;crateHitT[k]=performance.now();
 if(plan&&typeof crateState!=='undefined'&&tileHp[k]>0)crateState[plan.key]={hp:tileHp[k]};
 const cols=['#8a5a2e','#6b4a2a','#a8763a'];
 for(let i=0;i<6;i++)Pa.push({x:x+rr(-10,10),y:y+rr(-8,6),vx:rr(-90,90),vy:rr(-110,10),l:rr(.25,.5),c:cols[i%3],s:rr(2,3.5)});
 if(tileHp[k]<=0){delete tileHp[k];delete crateHitT[k];
  playCrateDestroySound();
  breakCrate(tx,ty,t);return true}
 playAU(kind==='puno'?'cajaPuno':'cajaArma');
 return true;
}
function breakBarrelQuiet(tx,ty){const x=tx*T+16,y=ty*T+16;M[ty][tx]=0;paintTile(tx,ty);
 for(let i=0;i<12;i++)Pa.push({x,y,vx:rr(-140,140),vy:rr(-150,30),l:rr(.3,.6),c:['#a02020','#c04040','#7a1010','#5a1010'][i%4],s:rr(2,4)});
 for(let i=0;i<4;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});
 if(Math.random()<.5)dropPickup(x,y)}
function hitTileDmg(tx,ty,dmg){const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 if(t!==4&&t!==9&&t!==10&&t!==18)return false;
 if(t===9&&dmg>=2){barrelBoom(tx,ty);delete tileHp[tx+','+ty];return true}
 if(t===4)return hitCrate(tx,ty,dmg,'bala');
 const k=tx+','+ty;
 if(!(k in tileHp))tileHp[k]=TILE_HP[t];
 tileHp[k]-=dmg;
 if(tileHp[k]<=0){delete tileHp[k];
  if(t===9)breakBarrelQuiet(tx,ty);else breakCrate(tx,ty,t);return true}
 Pa.push({x:tx*T+16,y:ty*T+16,vx:rr(-40,40),vy:rr(-40,40),l:.15,c:'#d9b13b',s:2});
 return false}
/* ---------- DESMEMBRAMIENTOS ---------- */
/* Extremidades que salen volando. kind: 'arm'|'leg'|'head'. */