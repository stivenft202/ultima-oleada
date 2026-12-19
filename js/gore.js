/* gore.js — Sangre, desmembramientos y muerte.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- GORE ---------- */
/* Manchas de sangre persistentes (antes se pintaban en el lienzo stC del
   mapa entero): ahora son una lista (x, y, radio, color, semilla); el
   render las dibuja solo si están en pantalla. Cada mancha regenera sus
   gotas de forma determinista a partir de su semilla (mismo aspecto en
   cada cuadro, sin parpadeo). Tope 2000 (se descarta la más vieja). */
let decals=[];
function stamp(x,y,r,col){if(decals.length>=2000)decals.shift();decals.push({x:Math.round(x),y:Math.round(y),r:r,col:col,s:(Math.random()*2147483646|0)+1})}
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
 Pk.push({x,y,kind:kind})}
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
function breakCrate(tx,ty,t){const x=tx*T+16,y=ty*T+16;M[ty][tx]=0;paintTile(tx,ty);
 if(t===10){for(let i=0;i<14;i++)Pa.push({x,y,vx:rr(-140,140),vy:rr(-160,20),l:rr(.3,.6),c:['#5a6a7a','#7a8a9a','#8a9aab','#3a4a5a'][i%4],s:rr(2,4)});for(let i=0;i<6;i++)Pa.push({x,y,vx:rr(-200,200),vy:rr(-140,60),l:.18,c:'#ffe9a0',s:2});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});if(Math.random()<.5)dropPickup(x,y,true)}
 else if(t===17){for(let i=0;i<10;i++)Pa.push({x,y,vx:rr(-120,120),vy:rr(-140,30),l:rr(.3,.6),c:['#a8804a','#c8a06a','#8a6a3a','#b8905a'][i%4],s:rr(2,4)});for(let i=0;i<4;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#c8a06a',s:rr(4,6),k:'s'});if(Math.random()<.6)dropPickup(x,y,true)}
 else if(t===18){for(let i=0;i<14;i++)Pa.push({x,y,vx:rr(-150,150),vy:rr(-160,30),l:rr(.35,.7),c:['#3a4a2a','#5a6a3a','#2a3a1a','#6a7a4a'][i%4],s:rr(2,4)});for(let i=0;i<6;i++)Pa.push({x,y,vx:rr(-200,200),vy:rr(-140,60),l:.18,c:'#ffe9a0',s:2});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});if(Math.random()<.7)dropPickup(x,y,true)}
 else{for(let i=0;i<16;i++)Pa.push({x,y,vx:rr(-150,150),vy:rr(-170,30),l:rr(.35,.7),c:['#7a2b2b','#9a3b3b','#5a3a1a','#8a5a2e','#6b4a2a'][i%5],s:rr(2,4)});for(let i=0;i<5;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#a88a5a',s:rr(4,6),k:'s'});if(Math.random()<.5)dropPickup(x,y,true)}}
/* Durabilidad de objetos: vida por tile. Madera 2, metal 4, barril 5.
   Una bala hace 2 de daño; un puño hace 1. El barril explota con bala,
   pero con el puño se destruye sin explotar (forma segura de quitarlo). */
const TILE_HP={4:2,10:4,9:5,17:1,18:6};
function breakBarrelQuiet(tx,ty){const x=tx*T+16,y=ty*T+16;M[ty][tx]=0;paintTile(tx,ty);
 for(let i=0;i<12;i++)Pa.push({x,y,vx:rr(-140,140),vy:rr(-150,30),l:rr(.3,.6),c:['#a02020','#c04040','#7a1010','#5a1010'][i%4],s:rr(2,4)});
 for(let i=0;i<4;i++)Pa.push({x,y,vx:rr(-40,40),vy:rr(-30,10),l:rr(.5,.9),c:'#8a8a8a',s:rr(4,6),k:'s'});
 if(Math.random()<.5)dropPickup(x,y)}
function hitTileDmg(tx,ty,dmg){const t=(M[ty]&&M[ty][tx]!==undefined)?M[ty][tx]:0;
 if(t!==4&&t!==9&&t!==10&&t!==17&&t!==18)return false;
 if(t===9&&dmg>=2){barrelBoom(tx,ty);delete tileHp[tx+','+ty];return true}
 const k=tx+','+ty;
 if(!(k in tileHp))tileHp[k]=TILE_HP[t];
 tileHp[k]-=dmg;
 if(tileHp[k]<=0){delete tileHp[k];
  if(t===9)breakBarrelQuiet(tx,ty);else breakCrate(tx,ty,t);return true}
 Pa.push({x:tx*T+16,y:ty*T+16,vx:rr(-40,40),vy:rr(-40,40),l:.15,c:'#d9b13b',s:2});
 return false}
/* ---------- DESMEMBRAMIENTOS ---------- */
/* Extremidades que salen volando. kind: 'arm'|'leg'|'head'. */