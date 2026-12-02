/* core.js — Constantes, canvas y utilidades base. Define los globales de arranque que usa todo lo demás.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
const $=id=>document.getElementById(id),cv=$('c'),X=cv.getContext('2d'),T=32;let MW=84,MH=64,VW=640,VH=360;
function fitView(){const w=$('wrap');if(!w||!w.clientWidth||!w.clientHeight)return;const a=w.clientWidth/w.clientHeight;VW=Math.max(480,Math.min(960,Math.round(360*a)));VH=360;cv.width=VW;cv.height=VH;try{lightC.width=VW;lightC.height=VH}catch(e){}}
X.imageSmoothingEnabled=false;
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rr=(a,b)=>a+Math.random()*(b-a);
const hs=(x,y,s)=>{let h=(x*374761393+y*668265263+s*982451653)>>>0;h=((h^(h>>>13))*1274126177)>>>0;return(h&1023)/1023};