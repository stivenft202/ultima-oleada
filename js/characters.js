/* characters.js — Personajes jugables y selección.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- PERSONAJE PERSONALIZADO ----------
   Antes había 5 personajes fijos; ahora el jugador crea el suyo con capas:
   sexo, piel, cabello, colores, ropa y accesorios. Los 5 antiguos quedan
   solo como equivalencia para migrar partidas guardadas viejas. */
const CHAR_PRESETS=[
 {n:'Dante',sex:'M',shirt:'#5a6b4a',pants:'#2f3e56',skin:'#d9a878',hair:'#3a2a1c',hairStyle:0},
 {n:'Elena',sex:'F',shirt:'#a02828',pants:'#23232c',skin:'#e8b888',hair:'#141414',hairStyle:1},
 {n:'Leo',sex:'M',shirt:'#2a5a9a',pants:'#4a4a52',skin:'#c89868',hair:'#d9b13b',hairStyle:2},
 {n:'Max',sex:'M',shirt:'#e8742c',pants:'#5a3a1a',skin:'#d9a878',hair:'#c02818',hairStyle:3,hairUnder:'#3a2a1c'},
 {n:'Luna',sex:'F',shirt:'#7a3a9a',pants:'#1e1e26',skin:'#b87858',hair:'#e8e8e8',hairStyle:1}];
const SKIN_TONES=['#f0c8a0','#d9a878','#b87858','#7a4a30'];
const HAIR_COLORS=['#141414','#3a2a1c','#6b4423','#d9b13b','#c02818','#e8742c','#e8e8e8','#3a6bc0'];
const EYE_COLORS=['#3a2a1c','#141414','#2a5a9a','#2e7a3a','#7a7a7a','#d9b13b','#7a3a9a','#2a9a8a'];
const SHIRT_COLORS=['#5a6b4a','#a02828','#2a5a9a','#e8742c','#7a3a9a','#d9b13b','#e8e8e8','#23232c'];
const PANTS_COLORS=['#2f3e56','#23232c','#4a4a52','#5a3a1a','#3a4a2a','#6b4423'];
const HAIR_STYLES={M:[{id:0,n:'Corto'},{id:2,n:'Puntas'}],F:[{id:1,n:'Largo'},{id:4,n:'Coleta'},{id:0,n:'Corto'}]}; /* Largo (id 1) solo femenino (2026-12-13) */
const SHOE_COLORS=['#4a2f16','#141414','#6b4423','#8a5f30','#a02828','#2a5a9a','#e8e8e8','#3a4a2a'];
const BOTTOM_STYLES={M:[{id:0,n:'Pantalón'},{id:1,n:'Leggin'}],F:[{id:3,n:'Falda'},{id:0,n:'Pantalón'},{id:1,n:'Leggin'}]};
const NAMES_M=['Marco','Diego','Luis','Carlos','Juan','Pedro','Andrés','Felipe','Santiago','Mateo','Lucas','Daniel','Gabriel','Rafael','Tomás'];
const NAMES_F=['María','Ana','Laura','Sofía','Valentina','Camila','Lucía','Elena','Carmen','Rosa','Isabel','Paula','Marta','Julia','Sara'];
const SHIRT_STYLES=['Camiseta','Chaqueta','Buzo'];
function presetToChar(i){const p=CHAR_PRESETS[Math.max(0,Math.min(CHAR_PRESETS.length-1,i|0))];return{name:p.n,sex:p.sex,skin:p.skin,hairStyle:p.hairStyle===3?0:p.hairStyle,hair:p.hair,hairUnder:p.hairUnder,eyes:'#3a2a1c',shirtStyle:0,shirt:p.shirt,pants:p.pants,bottomStyle:0,shoes:'#4a2f16',beard:false,glasses:false}}
function charFromSave(v){const d=presetToChar(0);if(typeof v==='number')return presetToChar(v);if(v&&typeof v==='object'){const c={...d,...v,name:(v.name||d.name).toString().slice(0,14)};if(c.hairStyle===3)c.hairStyle=c.sex==='F'?1:0;if(c.sex!=='F'&&c.hairStyle===1)c.hairStyle=0; /* migracion: masculino con Largo viejo pasa a Corto */if(c.bottomStyle===undefined||c.bottomStyle===2)c.bottomStyle=c.bottomStyle===2?1:0;if(!c.shoes)c.shoes='#4a2f16';return c}return d}
let myChar=presetToChar(0),charIdx=0;
function loadChar(){try{if(typeof localStorage==='undefined')return;const s=localStorage.getItem('ultima_oleada_mychar');if(s){myChar=charFromSave(JSON.parse(s));return}const old=localStorage.getItem('ultima_oleada_char');if(old!==null){myChar=presetToChar(parseInt(old,10)||0);saveChar()}}catch(e){}}
function saveChar(){try{if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_mychar',JSON.stringify(myChar))}catch(e){}}
function drawCharPreview(cv,o){const c=cv.getContext('2d');if(!c)return;c.imageSmoothingEnabled=false;c.clearRect(0,0,48,64);drawPersonFigure(c,24,58,1.8,{ph:0,dir:2},{...o,gun:0,prev:1,hit:false})}
function renderCharSel(){const c=$('charSel');if(!c){syncContinueBtn();return}c.innerHTML='';const d=document.createElement('div');d.className='char-opt sel';const cv=document.createElement('canvas');cv.width=48;cv.height=64;d.appendChild(cv);drawCharPreview(cv,myChar);const nm=document.createElement('span');nm.textContent=myChar.name;d.appendChild(nm);d.onclick=()=>openCharCreate();c.appendChild(d);const b=document.createElement('button');b.className='menu-btn char-create-btn';b.textContent='CREAR PERSONAJE';b.onclick=()=>openCharCreate();c.appendChild(b);syncContinueBtn()}
/* ---------- Pantalla de creación ---------- */
let charDraft=null,charCreateAnim=0;
let charCreateInGame=false;
function openCharCreate(inGame){charCreateInGame=!!inGame;charDraft={...myChar};if(charDraft.sex!=='F'&&charDraft.hairStyle===1)charDraft.hairStyle=0;$('charCreate').classList.toggle('in-game',charCreateInGame);document.body.classList.toggle('cine-creator',charCreateInGame);$('charCreate').hidden=false;if(!charCreateInGame)$('menu').hidden=true;renderCharCreate();cancelAnimationFrame(charCreateAnim);const tick=(t)=>{if($('charCreate').hidden)return;drawCharCreatePreviews(t/1000);charCreateAnim=requestAnimationFrame(tick)};charCreateAnim=requestAnimationFrame(tick)}
function closeCharCreate(){$('charCreate').hidden=true;$('charCreate').classList.remove('in-game');document.body.classList.remove('cine-creator');cancelAnimationFrame(charCreateAnim);if(charCreateInGame){charCreateInGame=false;if(typeof window!=='undefined')window.__hidePlayer=false;$('wrap').focus();if(typeof gameMode!=='undefined'&&gameMode==='oleadas'){startWave(1);showWaveIntro()}else{st='play';toast('DÍA 1')}}else{$('menu').hidden=false;renderCharSel()}}
function drawCharCreatePreviews(t){const cv=$('ccFigure');if(cv){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,96,128);c.fillStyle='#f7ecd2';c.fillRect(0,0,96,128);drawPersonFigure(c,48,116,3.4,{ph:t*7,dir:2},{...charDraft,gun:0,prev:1,hit:false,pl:1,idle:0,t})}const pc=$('ccPortrait');if(pc&&typeof drawBigCharTo==='function')drawBigCharTo(pc,charDraft)}
function ccRow(label,inner){const r=document.createElement('div');r.className='cc-row';const l=document.createElement('span');l.className='cc-label';l.textContent=label;r.appendChild(l);const box=document.createElement('div');box.className='cc-ctrl';inner(box);r.appendChild(box);return r}
function ccArrows(box,label,onPrev,onNext){const p=document.createElement('button');p.className='cc-arrow';p.textContent='◀';p.onclick=onPrev;const v=document.createElement('span');v.className='cc-value';v.textContent=label;const n=document.createElement('button');n.className='cc-arrow';n.textContent='▶';n.onclick=onNext;box.append(p,v,n)}
function ccSwatches(box,colors,current,onPick){colors.forEach(col=>{const b=document.createElement('button');b.className='cc-swatch'+(col===current?' sel':'');b.style.background=col;b.onclick=()=>onPick(col);box.appendChild(b)})}
function ccToggle(box,on,label,onClick){const b=document.createElement('button');b.className='cc-toggle'+(on?' sel':'');b.textContent=label;b.onclick=onClick;box.appendChild(b)}
function renderCharCreate(){const box=$('ccRows');if(!box)return;box.innerHTML='';const d=charDraft;
 box.appendChild(ccRow('Nombre',b=>{const i=document.createElement('input');i.id='ccName';i.maxLength=14;i.value=d.name;i.oninput=()=>{d.name=i.value};b.appendChild(i);const az=document.createElement('button');az.className='cc-toggle cc-random-name';az.textContent='AZAR';az.dataset.tip='Nombre al azar';az.onclick=()=>{const arr=d.sex==='F'?NAMES_F:NAMES_M;d.name=arr[(Math.random()*arr.length)|0];renderCharCreate()};b.appendChild(az)}));
 box.appendChild(ccRow('Sexo',b=>{ccToggle(b,d.sex==='M','Masculino',()=>{d.sex='M';d.hairStyle=0;d.bottomStyle=0;renderCharCreate()});ccToggle(b,d.sex==='F','Femenino',()=>{d.sex='F';d.beard=false;d.hairStyle=1;d.bottomStyle=3;renderCharCreate()})}));
 box.appendChild(ccRow('Piel',b=>ccSwatches(b,SKIN_TONES,d.skin,c=>{d.skin=c;renderCharCreate()})));
 const hs=HAIR_STYLES[d.sex];let hi=Math.max(0,hs.findIndex(h=>h.id===d.hairStyle));
 box.appendChild(ccRow('Cabello',b=>ccArrows(b,hs[hi].n,()=>{hi=(hi+hs.length-1)%hs.length;d.hairStyle=hs[hi].id;renderCharCreate()},()=>{hi=(hi+1)%hs.length;d.hairStyle=hs[hi].id;renderCharCreate()})));
 box.appendChild(ccRow('Color cabello',b=>ccSwatches(b,HAIR_COLORS,d.hair,c=>{d.hair=c;renderCharCreate()})));
 box.appendChild(ccRow('Ojos',b=>ccSwatches(b,EYE_COLORS,d.eyes,c=>{d.eyes=c;renderCharCreate()})));
 box.appendChild(ccRow('Camisa',b=>ccArrows(b,SHIRT_STYLES[d.shirtStyle],()=>{d.shirtStyle=(d.shirtStyle+2)%3;renderCharCreate()},()=>{d.shirtStyle=(d.shirtStyle+1)%3;renderCharCreate()})));
 box.appendChild(ccRow('Color camisa',b=>ccSwatches(b,SHIRT_COLORS,d.shirt,c=>{d.shirt=c;renderCharCreate()})));
 const bs=BOTTOM_STYLES[d.sex];let bi=Math.max(0,bs.findIndex(x=>x.id===(d.bottomStyle||0)));
 box.appendChild(ccRow('Prenda inferior',b=>ccArrows(b,bs[bi].n,()=>{bi=(bi+bs.length-1)%bs.length;d.bottomStyle=bs[bi].id;renderCharCreate()},()=>{bi=(bi+1)%bs.length;d.bottomStyle=bs[bi].id;renderCharCreate()})));
 box.appendChild(ccRow('Color prenda',b=>ccSwatches(b,PANTS_COLORS,d.pants,c=>{d.pants=c;renderCharCreate()})));
 box.appendChild(ccRow('Zapatos',b=>ccSwatches(b,SHOE_COLORS,d.shoes||'#4a2f16',c=>{d.shoes=c;renderCharCreate()})));
 if(d.sex==='M')box.appendChild(ccRow('Barba',b=>ccToggle(b,d.beard,d.beard?'Con barba':'Sin barba',()=>{d.beard=!d.beard;renderCharCreate()})));
 box.appendChild(ccRow('Lentes',b=>ccToggle(b,d.glasses,d.glasses?'Con lentes':'Sin lentes',()=>{d.glasses=!d.glasses;renderCharCreate()})));
}
function charCreateRandom(){const d=charDraft;const pick=a=>a[(Math.random()*a.length)|0];d.skin=pick(SKIN_TONES);d.hairStyle=pick(HAIR_STYLES[d.sex]).id;d.hair=pick(HAIR_COLORS);d.eyes=pick(EYE_COLORS);d.shirtStyle=(Math.random()*3)|0;d.shirt=pick(SHIRT_COLORS);d.pants=pick(PANTS_COLORS);d.bottomStyle=pick(BOTTOM_STYLES[d.sex]).id;d.shoes=pick(SHOE_COLORS);d.beard=d.sex==='M'&&Math.random()<.35;d.glasses=Math.random()<.25;renderCharCreate()}
function charCreateDone(){if(charDraft.sex!=='F'&&charDraft.hairStyle===1)charDraft.hairStyle=0;charDraft.name=(charDraft.name||'').trim().slice(0,14)||'Sin nombre';myChar={...charDraft};saveChar();sClick();closeCharCreate();toast('PERSONAJE: '+myChar.name.toUpperCase())}
