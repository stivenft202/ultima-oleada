/* characters.js — Personajes jugables y selección.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- PERSONAJES (5 sprites distintos) ---------- */
const CHARS=[
 {n:'Dante',shirt:'#5a6b4a',pants:'#2f3e56',skin:'#d9a878',hair:'#3a2a1c',hairStyle:0},
 {n:'Elena',shirt:'#a02828',pants:'#23232c',skin:'#e8b888',hair:'#141414',hairStyle:1},
 {n:'Leo',shirt:'#2a5a9a',pants:'#4a4a52',skin:'#c89868',hair:'#d9b13b',hairStyle:2},
 {n:'Max',shirt:'#e8742c',pants:'#5a3a1a',skin:'#d9a878',hair:'#c02818',hairStyle:3,hairUnder:'#3a2a1c'},
 {n:'Luna',shirt:'#7a3a9a',pants:'#1e1e26',skin:'#b87858',hair:'#e8e8e8',hairStyle:1}];
let charIdx=0;
function loadChar(){try{if(typeof localStorage!=='undefined'){const s=localStorage.getItem('ultima_oleada_char');if(s!==null){const i=parseInt(s,10);if(i>=0&&i<CHARS.length)charIdx=i}}}catch(e){}}
function saveChar(){try{if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_char',String(charIdx))}catch(e){}}
function selectChar(i){if(i!==charIdx)sClick();charIdx=i;saveChar();renderCharSel()}
function drawCharPreview(cv,o){const c=cv.getContext('2d');if(!c)return;c.imageSmoothingEnabled=false;c.clearRect(0,0,48,64);drawPersonFigure(c,24,58,1.8,{ph:0,dir:2},{...o,gun:0,prev:1,hit:false})}
function renderCharSel(){const c=$('charSel');if(!c)return;c.innerHTML='';CHARS.forEach((o,i)=>{const d=document.createElement('div');d.className='char-opt'+(i===charIdx?' sel':'');const cv=document.createElement('canvas');cv.width=48;cv.height=64;d.appendChild(cv);drawCharPreview(cv,o);const nm=document.createElement('span');nm.textContent=o.n;d.appendChild(nm);d.onclick=()=>selectChar(i);c.appendChild(d)});syncContinueBtn()}