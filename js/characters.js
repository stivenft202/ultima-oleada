/* characters.js — Mi creador de personajes.
   Al empezar partida nueva creo mi personaje con el creador
   nuevo en la isla, sin pestañas: el creador anterior ya no se
   ofrece. El dibujo clasico se queda solo para cargar partidas
   viejas hechas con el, que el portero sigue dejando dibujar
   segun la marca guardada (myChar.sistema). Una partida vieja
   sin marca carga con el clasico, como siempre. */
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
const HAIR_STYLES={M:[{id:0,n:'Corto 1'},{id:2,n:'Corto 2'}],F:[{id:1,n:'Largo'},{id:4,n:'Coleta'},{id:0,n:'Media melena'}]};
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
  c.sex=c.sex==='F'?'F':'M';
  if(!BOTTOM_STYLES[c.sex].some(b=>b.id===c.bottomStyle))c.bottomStyle=BOTTOM_STYLES[c.sex][0].id;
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
/* ---------- Ventana del creador nuevo, sin pestañas ---------- */
let charDraftNuevo=null,charCreateAnim=0;
/* Si escribo el nombre a mano en esta sesion de creacion, cambiar
   de sexo no me lo pisa; si no, al cambiar de sexo se coloca un
   nombre al azar de ese genero. */
let ccNameManual=false;
function ccRandomName(sex,actual){const arr=sex==='F'?NAMES_F:NAMES_M;
 let n=arr[(Math.random()*arr.length)|0];
 if(arr.length>1){let guard=0;while(n===actual&&guard++<8)n=arr[(Math.random()*arr.length)|0]}
 return n}
let charCreateInGame=false;
function borradorActivo(){return charDraftNuevo}
function openCharCreate(inGame){
 charCreateInGame=!!inGame;
 /* Borrador siempre del creador nuevo: si mi personaje anterior
    era clasico, conservo nombre, sexo y colores saneados al
    catalogo nuevo, sin barba ni lentes. */
 charDraftNuevo=charFromSave({...myChar,sistema:'nuevo'});
 ccNameManual=false;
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
/* La vista previa la dibuja el personaje nuevo, solo dentro
   del creador; al confirmar, el portero bloquea ese sistema. */
/* Mi creador tipo Terraria: muestro todos mis selectores de
   todas mis capas al mismo tiempo, alineados en filas con mis
   flechitas < >, sin pestanas que me escondan nada. Mi personaje
   grande va a la izquierda siempre de frente en idle sutil y mi
   unico selector de colores a la derecha pinta la capa de color
   que toque. Detras de mi panel de cuero se ve mi isla del juego
   en mi punto inicial, no la imagen de mi menu principal. */
let ccColorLayer='piel',ccDir8=4,ccAnimActual='idle';
const CC_SELECTORS=[
 {id:'nombre',n:'Nombre'},
 {id:'sexo',n:'Sexo'},
 {id:'piel',n:'Piel',campo:'skin',paleta:()=>NUEVO.piel},
 {id:'cabello',n:'Cabello',campo:'hair',paleta:()=>NUEVO.colorCabello},
 {id:'colorCabello',n:'Color cabello',campo:'hair',paleta:()=>NUEVO.colorCabello},
 {id:'ojos',n:'Ojos',campo:'eyes',paleta:()=>NUEVO.ojos},
 {id:'camisa',n:'Camisa',campo:'shirt',paleta:()=>NUEVO.colorCamisa},
 {id:'colorCamisa',n:'Color camisa',campo:'shirt',paleta:()=>NUEVO.colorCamisa},
 {id:'prenda',n:'Prenda inferior',campo:'pants',paleta:()=>NUEVO.colorPrenda},
 {id:'colorPrenda',n:'Color prenda',campo:'pants',paleta:()=>NUEVO.colorPrenda},
 {id:'zapatos',n:'Zapatos',campo:'shoes',paleta:()=>NUEVO.zapatos}];
function drawCharCreatePreviews(t){
 const d=borradorActivo(),sys=window.PersonajeV2,cv=$('ccFigure');
 if(!cv||!d)return;
 const c=cv.getContext('2d');c.imageSmoothingEnabled=false;
 c.clearRect(0,0,320,480);
 /* Mi sombra suave bajo los pies, dentro de mi rectangulo claro. */
 c.fillStyle='rgba(74,47,20,.28)';c.beginPath();c.ellipse(160,458,80,14,0,0,Math.PI*2);c.fill();
 /* Dejo a mi personaje siempre de frente en idle: solo respira
    un poquito, sin girar, caminar, correr ni sonreir exagerado. */
 const respiro=Math.sin(t*1.7);
 sys.dibujar(c,160,455+respiro*1.2,15,{ph:0,dir:2},{...d,gun:0,prev:1,hit:false,pl:1,idle:1,run:0,t,dir8:4,lean:0,squash:1+respiro*.004});
}
function ccTexto(box,texto,sel,onClick,clase){
 const b=document.createElement('button');
 b.className='cc-texto '+(clase||'')+(sel?' sel':'');b.textContent=texto;
 b.onclick=onClick;box.appendChild(b);return b;
}
function ccFila(box,selector){
 /* Cada capa tiene su fila fija: mi etiqueta a la izquierda y
    mi selector con flechitas siempre en la misma columna. */
 const fila=document.createElement('div');
 fila.className='cc-row cc-selector-row'+(ccColorLayer===selector.id?' activa':'');
 fila.dataset.selector=selector.id;
 const etiqueta=document.createElement('div');
 etiqueta.className='cc-label cc-selector-label';etiqueta.textContent=selector.n;
 if(selector.campo){
  etiqueta.title='Ver estos colores a la derecha';
  etiqueta.onclick=()=>{ccColorLayer=selector.id;renderCharCreate()};
 }
 fila.appendChild(etiqueta);box.appendChild(fila);
 return fila;
}
function ccFlechitas(fila,selector,lista,actual,onChange,valor){
 /* Muestro una sola opcion a la vez entre mis flechitas < >,
    pero dejo visibles a la vez los selectores de todas mis capas. */
 const control=document.createElement('div');control.className='cc-arrow-row';
 const mover=(paso)=>{
  if(selector.campo)ccColorLayer=selector.id;
  const i=lista.findIndex(op=>op.id===actual);
  const n=i<0?(paso>0?lista[0]:lista[lista.length-1])
   :lista[(i+paso+lista.length)%lista.length];
  onChange(n);
 };
 const izq=ccTexto(control,'<',false,()=>mover(-1),'cc-arrow');
 izq.dataset.selector=selector.id;izq.dataset.arrow='prev';
 izq.setAttribute('aria-label','Anterior: '+selector.n);
 if(valor)control.appendChild(valor);
 else{
  const texto=document.createElement('div');texto.className='cc-arrow-value';
  const op=lista.find(x=>x.id===actual);texto.textContent=op?op.n:'';
  control.appendChild(texto);
 }
 const der=ccTexto(control,'>',false,()=>mover(1),'cc-arrow');
 der.dataset.selector=selector.id;der.dataset.arrow='next';
 der.setAttribute('aria-label','Siguiente: '+selector.n);
 fila.appendChild(control);
}
function ccValorColor(color){
 /* En mis filas de color muestro la muestra elegida entre mis
    flechitas, para ver todas mis capas sin abrir nada. */
 const valor=document.createElement('div');valor.className='cc-arrow-value cc-color-value';
 const muestra=document.createElement('span');muestra.className='cc-color-chip';
 muestra.style.background=color;muestra.title=color;
 valor.appendChild(muestra);return valor;
}
function renderCharCreate(){
 const box=$('ccRows'),cols=$('ccColors');
 if(!box||!cols)return;
 const d=borradorActivo();
 box.innerHTML='';cols.innerHTML='';
 CC_SELECTORS.forEach(selector=>{
  const fila=ccFila(box,selector);
  if(selector.id==='nombre'){
   const nombres=(d.sex==='F'?NAMES_F:NAMES_M).map(n=>({id:n,n}));
   const i=document.createElement('input');i.id='ccName';i.maxLength=14;i.value=d.name;
   i.setAttribute('aria-label','Nombre');
   i.oninput=()=>{d.name=i.value;ccNameManual=i.value.trim().length>0};
   ccFlechitas(fila,selector,nombres,d.name,op=>{
    d.name=op.id;ccNameManual=false;renderCharCreate();
   },i);
  }else if(selector.id==='sexo'){
   const cambiarSexo=(sex)=>{if(d.sex===sex)return;d.sex=sex;
    d.hairStyle=NUEVO.cabello[sex][0].id;d.bottomStyle=NUEVO.prenda[sex][0].id;
    if(!ccNameManual)d.name=ccRandomName(sex,d.name);
    renderCharCreate()};
   ccFlechitas(fila,selector,[{id:'M',n:'Masculino'},{id:'F',n:'Femenino'}],
    d.sex,op=>cambiarSexo(op.id));
  }else if(selector.id==='cabello'||selector.id==='camisa'||selector.id==='prenda'){
   const lista=selector.id==='cabello'?NUEVO.cabello[d.sex]
    :selector.id==='camisa'?NUEVO.camisa:NUEVO.prenda[d.sex];
   const campo=selector.id==='cabello'?'hairStyle'
    :selector.id==='camisa'?'shirtStyle':'bottomStyle';
   ccFlechitas(fila,selector,lista,d[campo],op=>{d[campo]=op.id;renderCharCreate()});
  }else{
   const lista=selector.paleta().map(col=>({id:col,n:col}));
   ccFlechitas(fila,selector,lista,d[selector.campo],op=>{
    d[selector.campo]=op.id;renderCharCreate();
   },ccValorColor(d[selector.campo]));
  }
 });
 /* Mi unico selector de colores, siempre a la derecha: pinta la
    ultima capa de color que toque con flechitas o etiqueta. */
 const activa=CC_SELECTORS.find(x=>x.id===ccColorLayer&&x.campo)
  ||CC_SELECTORS.find(x=>x.id==='piel');
 activa.paleta().forEach(col=>{
  const b=document.createElement('button');
  b.className='cc-swatch'+(d[activa.campo]===col?' sel':'');
  b.style.background=col;b.dataset.color=col;b.dataset.selector=activa.id;
  b.setAttribute('aria-label','Color '+activa.n+' '+col);
  b.onclick=()=>{d[activa.campo]=col;renderCharCreate()};
  cols.appendChild(b);
 });
}
function charCreateRandom(){
 const d=borradorActivo(),pick=a=>a[(Math.random()*a.length)|0];
 d.skin=pick(NUEVO.piel);d.hairStyle=pick(NUEVO.cabello[d.sex]).id;
 d.hair=pick(NUEVO.colorCabello);d.eyes=pick(NUEVO.ojos);
 d.shirtStyle=pick(NUEVO.camisa).id;d.shirt=pick(NUEVO.colorCamisa);
 d.pants=pick(NUEVO.colorPrenda);d.bottomStyle=pick(NUEVO.prenda[d.sex]).id;
 d.shoes=pick(NUEVO.zapatos);d.beard=false;d.glasses=false;
 renderCharCreate();
}
/* LISTO: mi personaje es el del creador nuevo y el portero
   bloquea ese sistema para esta partida. */
function charCreateDone(){
 const d=borradorActivo();
 d.name=(d.name||'').trim().slice(0,14)||'Sin nombre';
 if(!NUEVO.prenda[d.sex].some(b=>b.id===d.bottomStyle))d.bottomStyle=NUEVO.prenda[d.sex][0].id;
 myChar={...d,sistema:'nuevo',beard:false,glasses:false};
 PersonajePortero.fijar('nuevo');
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
