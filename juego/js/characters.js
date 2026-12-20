/* characters.js — Mi creador con dos pestañas.
   Al empezar partida nueva elijo CREADOR CLASICO (el de siempre,
   completo, con barba y lentes) o CREADOR NUEVO (el personaje
   nuevo con el catalogo completo, sin barba ni lentes). Al dar
   LISTO, ese sistema es mi personaje y el otro queda
   completamente deshabilitado para esa partida: el portero solo
   deja dibujar al elegido y la eleccion se guarda en la partida.
   Una partida vieja sin marca carga con el clasico, como siempre. */
/* ---------- Catalogo clasico completo (el de siempre) ---------- */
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
const HAIR_STYLES={M:[{id:0,n:'Corto'},{id:2,n:'Puntas'}],F:[{id:1,n:'Largo'},{id:4,n:'Coleta'},{id:0,n:'Corto'}]};
const SHOE_COLORS=['#4a2f16','#141414','#6b4423','#8a5f30','#a02828','#2a5a9a','#e8e8e8','#3a4a2a'];
const BOTTOM_STYLES={M:[{id:0,n:'Pantalón'},{id:1,n:'Leggin'}],F:[{id:3,n:'Falda'},{id:0,n:'Pantalón'},{id:1,n:'Leggin'}]};
const NAMES_M=['Marco','Diego','Luis','Carlos','Juan','Pedro','Andrés','Felipe','Santiago','Mateo','Lucas','Daniel','Gabriel','Rafael','Tomás'];
const NAMES_F=['María','Ana','Laura','Sofía','Valentina','Camila','Lucía','Elena','Carmen','Rosa','Isabel','Paula','Marta','Julia','Sara'];
const SHIRT_STYLES=['Camiseta','Chaqueta','Buzo'];
/* ---------- Catalogo nuevo completo, sin barba ni lentes.
   Igualo al clasico en cantidad de opciones: piel 4, cabello
   M2/F3, color de cabello 8, ojos 8, camisa 3 tipos x 8 colores,
   prenda inferior M2/F3 x 6 colores y zapatos 8. Uso las mismas
   paletas y estilos del clasico para que nunca se descuadren. */
const NUEVO={
 piel:SKIN_TONES,
 cabello:HAIR_STYLES,
 colorCabello:HAIR_COLORS,
 ojos:EYE_COLORS,
 camisa:SHIRT_STYLES.map((n,id)=>({id,n})),
 colorCamisa:SHIRT_COLORS,
 prenda:BOTTOM_STYLES,
 colorPrenda:PANTS_COLORS,
 zapatos:SHOE_COLORS
};
function presetToChar(i){const p=CHAR_PRESETS[Math.max(0,Math.min(CHAR_PRESETS.length-1,i|0))];return{name:p.n,sistema:'clasico',sex:p.sex,skin:p.skin,hairStyle:p.hairStyle===3?0:p.hairStyle,hair:p.hair,hairUnder:p.hairUnder,eyes:'#3a2a1c',shirtStyle:0,shirt:p.shirt,pants:p.pants,bottomStyle:0,shoes:'#4a2f16',beard:false,glasses:false}}
function nuevoPorDefecto(){return{name:'Dante',sistema:'nuevo',sex:'M',skin:'#f0c8a0',hairStyle:0,hair:'#141414',eyes:'#3a2a1c',shirtStyle:0,shirt:'#5a6b4a',pants:'#2f3e56',bottomStyle:0,shoes:'#4a2f16',beard:false,glasses:false}}
/* Saneo al cargar: el sistema manda. Sin marca = clasico de
   siempre; con marca nuevo, solo valen opciones del catalogo
   completo y nunca barba ni lentes. */
function charFromSave(v){
 if(typeof v==='number')return presetToChar(v);
 if(v&&typeof v==='object'){
  if(v.sistema==='nuevo'){
   const c={...nuevoPorDefecto(),...v,sistema:'nuevo',beard:false,glasses:false,
    name:(v.name||'Dante').toString().slice(0,14)};
   c.sex=c.sex==='F'?'F':'M';
   if(!NUEVO.piel.includes(c.skin))c.skin=NUEVO.piel[0];
   if(!NUEVO.cabello[c.sex].some(h=>h.id===c.hairStyle))c.hairStyle=NUEVO.cabello[c.sex][0].id;
   if(!NUEVO.colorCabello.includes(c.hair))c.hair=NUEVO.colorCabello[0];
   if(!NUEVO.ojos.includes(c.eyes))c.eyes=NUEVO.ojos[0];
   if(!NUEVO.camisa.some(s=>s.id===c.shirtStyle))c.shirtStyle=0;
   if(!NUEVO.colorCamisa.includes(c.shirt))c.shirt=NUEVO.colorCamisa[0];
   if(!NUEVO.prenda[c.sex].some(b=>b.id===c.bottomStyle))c.bottomStyle=NUEVO.prenda[c.sex][0].id;
   if(!NUEVO.colorPrenda.includes(c.pants))c.pants=NUEVO.colorPrenda[0];
   if(!NUEVO.zapatos.includes(c.shoes))c.shoes=NUEVO.zapatos[0];
   return c;
  }
  const d=presetToChar(0);
  const c={...d,...v,sistema:'clasico',name:(v.name||d.name).toString().slice(0,14)};
  if(c.hairStyle===3)c.hairStyle=c.sex==='F'?1:0;
  if(c.sex!=='F'&&c.hairStyle===1)c.hairStyle=0;
  if(c.bottomStyle===undefined||c.bottomStyle===2)c.bottomStyle=c.bottomStyle===2?1:0;
  if(!c.shoes)c.shoes='#4a2f16';
  return c;
 }
 return presetToChar(0);
}
let myChar=nuevoPorDefecto(),charIdx=0;
function loadChar(){try{if(typeof localStorage==='undefined')return;const s=localStorage.getItem('ultima_oleada_mychar');if(s){myChar=charFromSave(JSON.parse(s));return}const old=localStorage.getItem('ultima_oleada_char');if(old!==null){myChar=presetToChar(parseInt(old,10)||0);saveChar()}}catch(e){}}
function saveChar(){try{if(typeof localStorage!=='undefined')localStorage.setItem('ultima_oleada_mychar',JSON.stringify(myChar))}catch(e){}}
function drawCharPreview(cv){const c=cv.getContext('2d');if(!c)return;c.imageSmoothingEnabled=false;c.clearRect(0,0,48,64);PersonajePortero.dibujar(c,24,58,1.8,{ph:0,dir:2},{...myChar,gun:0,prev:1,hit:false,pl:1})}
function renderCharSel(){const c=$('charSel');if(!c){syncContinueBtn();return}c.innerHTML='';const d=document.createElement('div');d.className='char-opt sel';const cv=document.createElement('canvas');cv.width=48;cv.height=64;d.appendChild(cv);drawCharPreview(cv);const nm=document.createElement('span');nm.textContent=myChar.name;d.appendChild(nm);c.appendChild(d);syncContinueBtn()}
/* ---------- Ventana del creador con dos pestañas ---------- */
let ccTab='nuevo',charDraftClasico=null,charDraftNuevo=null,charCreateAnim=0;
/* Si escribo el nombre a mano en esta sesion de creacion, cambiar
   de sexo no me lo pisa; si no, al cambiar de sexo se coloca un
   nombre al azar de ese genero. Lo sigo por pestaña. */
let ccNameManual={clasico:false,nuevo:false};
function ccRandomName(sex,actual){const arr=sex==='F'?NAMES_F:NAMES_M;
 let n=arr[(Math.random()*arr.length)|0];
 if(arr.length>1){let guard=0;while(n===actual&&guard++<8)n=arr[(Math.random()*arr.length)|0]}
 return n}
let charCreateInGame=false;
function borradorActivo(){return ccTab==='nuevo'?charDraftNuevo:charDraftClasico}
function openCharCreate(inGame){
 charCreateInGame=!!inGame;
 charDraftClasico=myChar.sistema==='clasico'?{...myChar}:presetToChar(0);
 charDraftNuevo=myChar.sistema==='nuevo'?{...myChar}:nuevoPorDefecto();
 ccNameManual={clasico:false,nuevo:false};
 ccTab=myChar.sistema==='clasico'?'clasico':'nuevo';
 $('charCreate').classList.toggle('in-game',charCreateInGame);
 $('charCreate').classList.toggle('en-isla',
  charCreateInGame&&typeof gameMode!=='undefined'&&gameMode==='supervivencia');
 document.body.classList.toggle('cine-creator',charCreateInGame);
 $('charCreate').hidden=false;
 if(!charCreateInGame)$('menu').hidden=true;
 renderCharCreate();
 cancelAnimationFrame(charCreateAnim);
 const tick=(t)=>{if($('charCreate').hidden)return;drawCharCreatePreviews(t/1000);charCreateAnim=requestAnimationFrame(tick)};
 charCreateAnim=requestAnimationFrame(tick);
}
function closeCharCreate(){$('charCreate').hidden=true;$('charCreate').classList.remove('in-game','en-isla');document.body.classList.remove('cine-creator');cancelAnimationFrame(charCreateAnim);if(charCreateInGame){charCreateInGame=false;if(typeof window!=='undefined')window.__hidePlayer=false;$('wrap').focus();if(typeof gameMode!=='undefined'&&gameMode==='oleadas'){startWave(1);showWaveIntro()}else{st='play';toast('DÍA 1')}}else{$('menu').hidden=false;renderCharSel()}}
/* La vista previa de cada pestaña la dibuja su propio sistema,
   solo dentro del creador; al confirmar, el portero bloquea. */
function drawCharCreatePreviews(t){
 const d=borradorActivo(),sys=ccTab==='nuevo'?window.PersonajeV2:window.PersonajeClasico;
 const cv=$('ccFigure');
 if(cv){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,96,128);c.fillStyle='#f7ecd2';c.fillRect(0,0,96,128);sys.dibujar(c,48,116,3.4,{ph:t*7,dir:2},{...d,gun:0,prev:1,hit:false,pl:1,idle:0,t})}
 const pc=$('ccPortrait');if(pc)sys.retrato(pc,d);
}
function ccRow(label,inner){const r=document.createElement('div');r.className='cc-row';const l=document.createElement('span');l.className='cc-label';l.textContent=label;r.appendChild(l);const box=document.createElement('div');box.className='cc-ctrl';inner(box);r.appendChild(box);return r}
function ccArrows(box,label,onPrev,onNext){const p=document.createElement('button');p.className='cc-arrow';p.textContent='◀';p.onclick=onPrev;const v=document.createElement('span');v.className='cc-value';v.textContent=label;const n=document.createElement('button');n.className='cc-arrow';n.textContent='▶';n.onclick=onNext;box.append(p,v,n)}
function ccSwatches(box,colors,current,onPick){colors.forEach(col=>{const b=document.createElement('button');b.className='cc-swatch'+(col===current?' sel':'');b.style.background=col;b.onclick=()=>onPick(col);box.appendChild(b)})}
function ccToggle(box,on,label,onClick){const b=document.createElement('button');b.className='cc-toggle'+(on?' sel':'');b.textContent=label;b.onclick=onClick;box.appendChild(b)}
function renderCharCreate(){
 const tabs=$('ccTabs');
 if(tabs){tabs.querySelectorAll('button').forEach(b=>{
  b.classList.toggle('sel',b.dataset.tab===ccTab);
  b.onclick=()=>{ccTab=b.dataset.tab;renderCharCreate()}})}
 const box=$('ccRows');if(!box)return;box.innerHTML='';
 const d=borradorActivo(),nuevo=ccTab==='nuevo';
 const cat=nuevo?{piel:NUEVO.piel,cabello:NUEVO.cabello,colorCabello:NUEVO.colorCabello,
   ojos:NUEVO.ojos,camisa:NUEVO.camisa,colorCamisa:NUEVO.colorCamisa,
   prenda:NUEVO.prenda,colorPrenda:NUEVO.colorPrenda,zapatos:NUEVO.zapatos}
  :{piel:SKIN_TONES,cabello:HAIR_STYLES,colorCabello:HAIR_COLORS,ojos:EYE_COLORS,
   camisa:SHIRT_STYLES.map((n,id)=>({id,n})),colorCamisa:SHIRT_COLORS,
   prenda:BOTTOM_STYLES,colorPrenda:PANTS_COLORS,zapatos:SHOE_COLORS};
 box.appendChild(ccRow('Nombre',b=>{const i=document.createElement('input');i.id='ccName';i.maxLength=14;i.value=d.name;i.oninput=()=>{d.name=i.value;ccNameManual[ccTab]=i.value.trim().length>0};b.appendChild(i);const az=document.createElement('button');az.className='cc-toggle cc-random-name';az.textContent='AZAR';az.dataset.tip='Nombre al azar';az.onclick=()=>{d.name=ccRandomName(d.sex,d.name);ccNameManual[ccTab]=false;renderCharCreate()};b.appendChild(az)}));
 box.appendChild(ccRow('Sexo',b=>{
  const cambiarSexo=(sex)=>{if(d.sex===sex)return;d.sex=sex;
   if(sex==='F')d.beard=false;
   d.hairStyle=cat.cabello[sex][0].id;d.bottomStyle=cat.prenda[sex][0].id;
   if(!ccNameManual[ccTab])d.name=ccRandomName(sex,d.name);
   renderCharCreate()};
  ccToggle(b,d.sex==='M','Masculino',()=>cambiarSexo('M'));
  ccToggle(b,d.sex==='F','Femenino',()=>cambiarSexo('F'))}));
 box.appendChild(ccRow('Piel',b=>ccSwatches(b,cat.piel,d.skin,c=>{d.skin=c;renderCharCreate()})));
 const hs=cat.cabello[d.sex];let hi=Math.max(0,hs.findIndex(h=>h.id===d.hairStyle));
 box.appendChild(ccRow('Cabello',b=>ccArrows(b,hs[hi].n,()=>{hi=(hi+hs.length-1)%hs.length;d.hairStyle=hs[hi].id;renderCharCreate()},()=>{hi=(hi+1)%hs.length;d.hairStyle=hs[hi].id;renderCharCreate()})));
 box.appendChild(ccRow('Color cabello',b=>ccSwatches(b,cat.colorCabello,d.hair,c=>{d.hair=c;renderCharCreate()})));
 box.appendChild(ccRow('Ojos',b=>ccSwatches(b,cat.ojos,d.eyes,c=>{d.eyes=c;renderCharCreate()})));
 let si=Math.max(0,cat.camisa.findIndex(s=>s.id===d.shirtStyle));
 box.appendChild(ccRow('Camisa',b=>ccArrows(b,cat.camisa[si].n,()=>{si=(si+cat.camisa.length-1)%cat.camisa.length;d.shirtStyle=cat.camisa[si].id;renderCharCreate()},()=>{si=(si+1)%cat.camisa.length;d.shirtStyle=cat.camisa[si].id;renderCharCreate()})));
 box.appendChild(ccRow('Color camisa',b=>ccSwatches(b,cat.colorCamisa,d.shirt,c=>{d.shirt=c;renderCharCreate()})));
 const bs=cat.prenda[d.sex];let bi=Math.max(0,bs.findIndex(x=>x.id===(d.bottomStyle||0)));
 box.appendChild(ccRow('Prenda inferior',b=>ccArrows(b,bs[bi].n,()=>{bi=(bi+bs.length-1)%bs.length;d.bottomStyle=bs[bi].id;renderCharCreate()},()=>{bi=(bi+1)%bs.length;d.bottomStyle=bs[bi].id;renderCharCreate()})));
 box.appendChild(ccRow('Color prenda',b=>ccSwatches(b,cat.colorPrenda,d.pants,c=>{d.pants=c;renderCharCreate()})));
 box.appendChild(ccRow('Zapatos',b=>ccSwatches(b,cat.zapatos,d.shoes||'#4a2f16',c=>{d.shoes=c;renderCharCreate()})));
 if(!nuevo){
  if(d.sex==='M')box.appendChild(ccRow('Barba',b=>ccToggle(b,d.beard,d.beard?'Con barba':'Sin barba',()=>{d.beard=!d.beard;renderCharCreate()})));
  box.appendChild(ccRow('Lentes',b=>ccToggle(b,d.glasses,d.glasses?'Con lentes':'Sin lentes',()=>{d.glasses=!d.glasses;renderCharCreate()})));
 }
}
function charCreateRandom(){
 const d=borradorActivo(),pick=a=>a[(Math.random()*a.length)|0];
 if(ccTab==='nuevo'){
  d.skin=pick(NUEVO.piel);d.hairStyle=pick(NUEVO.cabello[d.sex]).id;
  d.hair=pick(NUEVO.colorCabello);d.eyes=pick(NUEVO.ojos);
  d.shirtStyle=pick(NUEVO.camisa).id;d.shirt=pick(NUEVO.colorCamisa);
  d.pants=pick(NUEVO.colorPrenda);d.bottomStyle=pick(NUEVO.prenda[d.sex]).id;
  d.shoes=pick(NUEVO.zapatos);d.beard=false;d.glasses=false;
 }else{
  d.skin=pick(SKIN_TONES);d.hairStyle=pick(HAIR_STYLES[d.sex]).id;
  d.hair=pick(HAIR_COLORS);d.eyes=pick(EYE_COLORS);
  d.shirtStyle=(Math.random()*3)|0;d.shirt=pick(SHIRT_COLORS);
  d.pants=pick(PANTS_COLORS);d.bottomStyle=pick(BOTTOM_STYLES[d.sex]).id;
  d.shoes=pick(SHOE_COLORS);d.beard=d.sex==='M'&&Math.random()<.35;
  d.glasses=Math.random()<.25;
 }
 renderCharCreate();
}
/* LISTO: el personaje es el de la pestaña activa y el otro
   sistema queda deshabilitado por el portero para esta partida. */
function charCreateDone(){
 const d=borradorActivo();
 d.name=(d.name||'').trim().slice(0,14)||'Sin nombre';
 myChar={...d,sistema:ccTab};
 if(ccTab==='nuevo'){myChar.beard=false;myChar.glasses=false}
 PersonajePortero.fijar(ccTab);
 saveChar();sClick();closeCharCreate();
 toast('PERSONAJE: '+myChar.name.toUpperCase());
}
/* Regresar al menu abandona la creacion: no confirmo el borrador,
   no guardo personaje a medias y no empiezo la partida. */
function charCreateBack(){
 $('charCreate').hidden=true;$('charCreate').classList.remove('in-game','en-isla');
 document.body.classList.remove('cine-creator');
 cancelAnimationFrame(charCreateAnim);charCreateInGame=false;
 if(typeof window!=='undefined')window.__hidePlayer=false;
 if(typeof stopAllAU==='function')stopAllAU();
 st='menu';md=0;$('menu').hidden=false;
 renderCharSel();if(typeof renderRec==='function')renderRec();
 if(typeof setMenuMusic==='function')setMenuMusic();
 if(typeof syncGodBadge==='function')syncGodBadge();sClick();
}
/* Botones de la ventana: REGRESAR AL MENÚ, ALEATORIO y LISTO. */
(function(){const r=document.getElementById('ccRandom'),d=document.getElementById('ccDone'),
 b=document.getElementById('ccBack');
 if(b)b.onclick=()=>charCreateBack();
 if(r)r.onclick=()=>charCreateRandom();
 if(d)d.onclick=()=>charCreateDone();})();
