/* ui/inventory-ui.js — Inventario, barra rápida, descarte y pestaña Personaje.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- INVENTARIO 4x4 + MANOS + BARRA RÁPIDA ---------- */
/* El inventario guarda los objetos (16 ranuras). La barra inferior solo
   guarda accesos rápidos: las ranuras 1 y 2 son las manos (solo armas y
   herramientas como la linterna) y las 3-6 son accesos a consumibles.
   El puño ya no vive en la barra: golpeo con la mano seleccionada si está vacía. */
const HB_N=8,INV_N=30; /* barra rápida de 8 ranuras: 1-2 manos, 3-8 accesos; la ruedita recorre las 8 aunque estén vacías */
let hotbar=Array(HB_N).fill(null),inv=Array(INV_N).fill(null),sel=1,activeHand=1;
let eqArmor=false,eqBoots=false,invTab='inventario',charSub='equipo',charCtxKey=null;
const HBW=['pistol','esc','smg','rif','fist','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta']; /* ids de armas por índice (wi) */
const hbWi=id=>HBW.indexOf(id);
const isWeaponId=id=>id==='pistol'||id==='esc'||id==='smg'||id==='rif'||id==='revolver'||id==='fusilCaza'||id==='ametralladora'||id==='bengalas'||id==='recortada'||id==='lanzallamas'||id==='lanzacohetes'||id==='ballesta';
const isMeleeId=id=>['machete','bate','hachaCombate','katana','cuchilloCaza','cuchilloPiedra'].includes(id);
/* Manos que exige un arma (1 o 2). Las herramientas viejas no se tocan. */
function handsOf(id){const wi=hbWi(id);if(wi>=0&&wi!==4)return (typeof WP!=='undefined'&&WP[wi].hands)||1;if(isMeleeId(id))return (typeof MELEE_HANDS!=='undefined'&&MELEE_HANDS[id])||1;return 1}
function needsBothHands(id){return handsOf(id)===2}
const hbIsWep=id=>isWeaponId(id);
const isToolId=id=>id==='lamp'||id==='martillo'||id==='martilloPiedra'||id==='hachaPiedra'||id==='hachaHierro'||id==='hachaAcero'||id==='picoCobre'||id==='picoHierro'||id==='antorcha'||id==='picoPiedra'||id==='picoPlata'||id==='picoAcero'||id==='picoOro'||id==='picoCristal'||id==='granada'||id==='dinamita'||id==='mechero';
const isHandId=id=>isWeaponId(id)||isToolId(id)||isMeleeId(id);
const hbStackable=id=>(typeof COCINA_IDS!=='undefined'&&COCINA_IDS.includes(id))||id==='med'||id==='med2'||id==='antidoto'||id==='telarana'||id==='venenoArana'||id==='carneSerpiente'||id==='pielSerpiente'||id==='carneRata'||id==='colaRata'||id==='carneEscorpion'||id==='aguijon'||id==='pluma'||id==='coffee'||id==='log'||id==='tablon'||id==='piedra'||id==='menaCobre'||id==='menaHierro'||id==='puerta'||id==='muro'||(typeof WALL_ITEM_MAT!=='undefined'&&(WALL_ITEM_MAT[id]||DOOR_ITEM_MAT[id]))||id==='manzana'||id==='pera'||id==='naranja'||id==='limon'||id==='mango'||id==='cereza'||id==='coco'||id==='platano'||id==='frutaLunar'||id==='arena'||id==='cemento'||id==='bloqueMarmol'||id==='bloqueArcilla'||id==='bloqueTierra'||id==='baldosaMadera'||id==='baldosaCemento'||id==='baldosaMarmol'||id==='baldosaCeramica'||id==='yesca'||id==='resina'||id==='carbon'||id==='menaPlata'||id==='menaAcero'||id==='menaOro'||id==='cristalCuarzo'||id==='obsidiana'||id==='diamante'||id==='fibra'||id==='tela'||id==='antorcha'||id==='cama'||id==='balasPistola'||id==='cartuchosEscopeta'||id==='balasSubfusil'||id==='balasRifle'||id==='balasRevolver'||id==='balasCaza'||id==='balasLMG'||id==='bengala'||id==='cartuchosRecortada'||id==='combustible'||id==='cohete'||id==='flechas'||id==='ceramica'||id==='mesaTrabajo'||id==='yunque'||id==='ladrillo'||id==='muroPiedra'||id==='muroLadrillo'||id==='muroHierro'||id==='puertaPiedra'||id==='puertaLadrillo'||id==='puertaHierro'||id==='granada'||id==='key'||id==='dinamita'||id==='llaveBunker'||id==='tarjetaAcceso'||id==='fogata'||id==='paloMadera'||id==='barraHierro'||id==='barraAcero'||id==='barraCobre'||id==='barraPlata'||id==='barraOro'||id==='barraCristal'||id==='barraObsidiana'||id==='hornoPiedra'||id==='banderaBase'||id==='caja'||id==='cofre'||id==='botellaVacia'||id==='botellaAgua'||id==='antiRads'||id==='trapo'||id==='trapo_sucio';
/* Unico de verdad: arma de fuego (own/mag por indice), chaleco y
   botas (flags de equipo). Herramientas y cuerpo a cuerpo NO son
   unicos (2026-12-13): se puede fabricar/tener una segunda hacha de
   piedra, pico o martillo; cada copia ocupa su propia ranura. La
   linterna sigue sin duplicarse en tienda/recogida (chequeo propio). */
const isUniqueId=id=>isWeaponId(id)||id==='boots'||id==='arm';
const FRUIT_EAT={limon:[7,2],cereza:[8,2],pera:[9,2],manzana:[10,3],naranja:[11,3],platano:[12,3],mango:[13,4],coco:[14,4],frutaLunar:[15,6]};
/* En oleadas no hay hambre: el fruto cura salud con su valor principal. */
const fruitFx=id=>{const fe=FRUIT_EAT[id];return gameMode==='oleadas'?'Salud +'+fe[0]:'Hambre +'+fe[0]+' · Salud +'+fe[1]};
/* En los tooltips coloreo solo el numerito segun lo que cura: hambre
   en verde, salud en rojo y radiacion en amarillo, siempre en negrita.
   El texto de la descripcion queda tal cual. */
function itemDescHTML(d){return (d||'')
 .replace(/(Hambre\s*)(\+\d+%?)/gi,'$1<b class="tip-hambre">$2</b>')
 .replace(/(Salud\s*)(\+\d+%?)/gi,'$1<b class="tip-salud">$2</b>')
 .replace(/(Cura(?: el)?\s*)(\d+%?)/gi,'$1<b class="tip-salud">$2</b>')
 .replace(/(radiaci[oó]n[^0-9]*?)(\d+%?)/gi,'$1<b class="tip-radiacion">$2</b>')}
const hbItem=id=>{if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id])return COCINA_ITEMS[id];const wi=hbWi(id);if(wi>=0){if(wi===4)return{n:'PUÑO',d:'Cuerpo a cuerpo · Daño 7 · Sin munición'};return{n:WP[wi].n,d:WP[wi].kind==='flame'?'Daño 12 · Depósito '+(P?effMag(wi):WP[wi].mag)+' · Combustible':'Daño '+Math.round(P?effDmg(wi):WP[wi].dmg)+' · Cargador '+(P?effMag(wi):WP[wi].mag),hands:WP[wi].hands===2?'Dos manos':'Una mano'}};if(id==='machete')return{n:'MACHETE',d:'Cuerpo a cuerpo · Daño 30 · Puede mutilar',hands:'Una mano'};
if(id==='bate')return{n:'BATE DE BÉISBOL',d:'Cuerpo a cuerpo · Daño 22',hands:'Dos manos'};
if(id==='hachaCombate')return{n:'HACHA DE COMBATE',d:'Cuerpo a cuerpo · Daño 38',hands:'Dos manos'};
if(id==='katana')return{n:'KATANA',d:'Cuerpo a cuerpo · Daño 34 · Puede mutilar',hands:'Una mano'};
if(id==='cuchilloCaza')return{n:'CUCHILLO DE CAZA',d:'Cuerpo a cuerpo · Daño 26',hands:'Una mano'};
if(id==='cuchilloPiedra')return{n:'CUCHILLO DE PIEDRA',d:'Cuerpo a cuerpo · Daño 14',hands:'Una mano'};
if(id==='balasRevolver')return{n:'BALAS DE REVÓLVER',d:'Munición para el revólver'};
if(id==='balasCaza')return{n:'BALAS DE CAZA',d:'Munición para el fusil de caza'};
if(id==='balasLMG')return{n:'BALAS DE AMETRALLADORA',d:'Munición para la ametralladora ligera'};
if(id==='bengala')return{n:'BENGALAS',d:'Munición para la pistola de bengalas'};
if(id==='cartuchosRecortada')return{n:'CARTUCHOS RECORTADOS',d:'Munición para la escopeta recortada'};
if(id==='combustible')return{n:'COMBUSTIBLE',d:'Combustible para el lanzallamas'};
if(id==='cohete')return{n:'COHETES',d:'Munición para el lanzacohetes'};
if(id==='flechas')return{n:'VIROTES DE BALLESTA',d:'Virotes para la ballesta'};if(id==='log')return{n:'TRONCO',d:'Madera de un árbol talado.'};if(id==='tablon')return{n:'TABLONES DE MADERA',d:'Material para fabricar muros y baldosas'};if(id==='piedra')return{n:'PIEDRA',d:'Material de fabricación'};if(id==='menaCobre')return{n:'MENA DE COBRE',d:'Material de fabricación'};if(id==='menaHierro')return{n:'MENA DE HIERRO',d:'Material de fabricación'};if(id==='martilloCualquiera')return{n:'MARTILLO DE PIEDRA O DE HIERRO',d:'Cualquiera de los dos'};if(id==='martilloPiedra')return{n:'MARTILLO DE PIEDRA',d:'Construir · Reparar y desmontar muros de madera y piedra · Daño 8'};if(id==='martillo')return{n:'MARTILLO DE HIERRO',d:'Construir · Reparar y desmontar cualquier muro · Daño 14'};if(id==='puerta')return{n:'PUERTA DE MADERA',d:'Colócala en una baldosa vacía o sobre una valla'};if(id==='muro')return{n:'MURO DE MADERA',d:'Muro poco resistente. Colócalo en tu base.'};
 if(id==='ladrillo')return{n:'LADRILLO',d:'Material de construcción'};
 if(id==='muroPiedra')return{n:'MURO DE PIEDRA',d:'Vida 300 · No arde · Martillo equipado y clic en su ranura para colocarlo'};
 if(id==='muroLadrillo')return{n:'MURO DE LADRILLO',d:'Vida 450 · Resiste mejor que el muro de piedra'};
 if(id==='muroHierro')return{n:'MURO REFORZADO DE HIERRO',d:'Vida 700 · Resiste mejor que el muro de ladrillo'};
 if(id==='puertaPiedra')return{n:'PUERTA DE PIEDRA',d:'Vida 260 · Colócala en una baldosa vacía o sobre una valla'};
 if(id==='puertaLadrillo')return{n:'PUERTA DE LADRILLO',d:'Vida 380 · Colócala en una baldosa vacía o sobre una valla'};
 if(id==='puertaHierro')return{n:'PUERTA DE HIERRO',d:'Vida 600 · Colócala en una baldosa vacía o sobre una valla'};
 if(id==='key')return{n:'LLAVE DE COBRE',d:'Abre cofres de madera cerrados de las cuevas'};
 if(id==='dinamita')return{n:'DINAMITA',d:'Equípala en una mano y clic en el suelo para colocarla · Enciende la mecha con E.'};
 if(id==='mechero')return{n:'MECHERO'+((typeof P!=='undefined'&&P&&P.mecheroOn)?' · ENCENDIDO':' · APAGADO'),d:'Encender fuentes o iluminar entorno.<br>Clic en su ranura en mano para encenderlo o apagarlo'};
 if(id==='llaveCabana')return{n:'LLAVE OXIDADA',d:'Abre la trampilla de la cabaña del cazador.'};
 if(id==='bloqueTierra')return{n:'BLOQUE DE TIERRA',d:'Tierra excavada de la cueva.'};
 if(id==='llaveBunker')return{n:'LLAVE DE LA CERCA',d:'Abre la puerta de metal de la cerca al norte del búnker militar.'};
 if(id==='tarjetaAcceso')return{n:'TARJETA DE ACCESO',d:'Abre la armería del búnker militar.'};
 if(id==='antiRads')return{n:'ANTI-RADS',d:'Reduce el nivel de radiación en 80 puntos'};
 if(id==='antidoto')return{n:'ANTÍDOTO',d:'Cura completamente el veneno'};
 if(id==='telarana')return{n:'TELARAÑA',d:'Material de araña. Hilos pegajosos y resistentes.'};
 if(id==='venenoArana')return{n:'VENENO DE ARAÑA',d:'Material de araña. Vial con veneno concentrado.'};
 if(id==='carneSerpiente')return{n:'CARNE DE SERPIENTE',d:'Carne de serpiente de jungla o pantano. Para cocinar.'};
 if(id==='pielSerpiente')return{n:'PIEL DE SERPIENTE',d:'Piel escamosa y resistente. Material de fabricación.'};
 if(id==='carneRata')return{n:'CARNE DE RATA',d:'Carne de rata de cueva. Para cocinar.'};
 if(id==='colaRata')return{n:'COLA DE RATA',d:'Cola larga de rata. Material de fabricación.'};
 if(id==='carneEscorpion')return{n:'CARNE DE ESCORPIÓN',d:'Carne de escorpión del desierto. Para cocinar.'};
 if(id==='aguijon')return{n:'AGUIJÓN',d:'Aguijón de escorpión con veneno. Material de fabricación.'};
 if(id==='pluma')return{n:'PLUMA',d:'Pluma de paloma gris. Material de fabricación.'};
 if(id==='granada')return{n:'GRANADA VERDE',d:'Equípala en una mano · Clic para apuntar y luego disparar.'};
 if(id==='balasPistola')return{n:'BALAS DE PISTOLA',d:'Munición para la pistola'};
 if(id==='cartuchosEscopeta')return{n:'CARTUCHOS DE ESCOPETA',d:'Munición para la escopeta'};
 if(id==='balasSubfusil')return{n:'BALAS DE SUBFUSIL',d:'Munición para el subfusil'};
 if(id==='balasRifle')return{n:'BALAS DE RIFLE',d:'Munición para el rifle'};
 if(id==='trapo')return{n:'TRAPO',d:'Permite remover y limpiar sangre o desperdicios.'};
 if(id==='trapo_sucio')return{n:'TRAPO SUCIO',d:'Lávalo en el barril recolector con 1 litro de agua.'};
 if(id==='ceramica')return{n:'CERÁMICA',d:'Material de fabricación'};
 if(id==='fogata')return{n:'FOGATA PREFABRICADA',d:'Cocina alimentos o ilumina el entorno'};
 if(id==='mesaTrabajo')return{n:'MESA DE TRABAJO',d:'Mesa de trabajo básica · Clic en la barra para colocarla en tu base.'};
 if(id==='yunque')return{n:'YUNQUE',d:'Fabrica algunas armas, armaduras o equipo útil'};
 if(typeof ARMADURAS!=='undefined'&&ARMADURAS[id])return{n:ARMADURAS[id].n,d:descArmadura(id)};
 if(id==='manzana')return{n:'MANZANA',d:'Fruta de árbol frutal · '+fruitFx('manzana')};
 if(id==='pera')return{n:'PERA',d:'Fruta de árbol frutal · '+fruitFx('pera')};
 if(id==='naranja')return{n:'NARANJA',d:'Fruta de árbol frutal · '+fruitFx('naranja')};
 if(id==='limon')return{n:'LIMÓN',d:'Fruta de árbol frutal · '+fruitFx('limon')};
 if(id==='mango')return{n:'MANGO',d:'Fruta de árbol frutal · '+fruitFx('mango')};
 if(id==='cereza')return{n:'CEREZA',d:'Fruta de árbol frutal · '+fruitFx('cereza')};
 if(id==='coco')return{n:'COCO',d:'De las palmeras · '+fruitFx('coco')};
 if(id==='platano')return{n:'PLÁTANO',d:'De las plataneras · '+fruitFx('platano')};
 if(id==='frutaLunar')return{n:'FRUTA LUNAR',d:'Fruta rara de árbol frutal · '+fruitFx('frutaLunar')};if(id==='arena')return{n:'ARENA',d:'Material de fabricación'};if(id==='cemento')return{n:'CEMENTO AGLUTINANTE',d:'Material de fabricación'};if(id==='bloqueMarmol')return{n:'BLOQUE DE MÁRMOL',d:'Material de fabricación'};if(id==='bloqueArcilla')return{n:'BLOQUE DE ARCILLA',d:'Material de fabricación'};if(id==='baldosaMadera')return{n:'BALDOSA DE MADERA',d:'Piso de madera · Clic en la barra y en el suelo'};if(id==='baldosaCemento')return{n:'BALDOSA DE CEMENTO',d:'Piso de cemento · Clic en la barra y en el suelo'};if(id==='baldosaMarmol')return{n:'BALDOSA DE MÁRMOL',d:'Piso de mármol · Clic en la barra y en el suelo'};if(id==='baldosaCeramica')return{n:'BALDOSA DE CERÁMICA',d:'Piso de cerámica · Clic en la barra y en el suelo'};if(id==='resina')return{n:'RESINA',d:'Material para fabricar antorchas'};if(id==='yesca')return{n:'YESCA',d:'Material para fabricar antorchas'};if(id==='antorcha')return{n:'ANTORCHA',d:'ilumina en tu mano o colócala en una pared'};if(id==='carbon')return{n:'CARBÓN',d:'Combustible para producir lingotes.'};if(id==='menaPlata')return{n:'MENA DE PLATA',d:'Material de fabricación · Mina de plata'};if(id==='menaAcero')return{n:'MENA DE ACERO',d:'Material de fabricación'};if(id==='menaOro')return{n:'MENA DE ORO',d:'Material valioso'};if(id==='cristalCuarzo')return{n:'CRISTAL DE CUARZO',d:'Cristal raro'};if(id==='obsidiana')return{n:'OBSIDIÁNA',d:'Roca negra muy rara'};if(id==='diamante')return{n:'DIAMANTE',d:'Gema legendaria'};if(id==='picoPiedra')return{n:'PICO DE PIEDRA',d:'Extrae mineral de cobre'};if(id==='picoPlata')return{n:'PICO DE PLATA',d:'Extrae también hierro y acero'};if(id==='picoAcero')return{n:'PICO DE ACERO',d:'Extrae también plata y oro'};if(id==='picoOro')return{n:'PICO DE ORO',d:'Extrae también acero y cristal'};if(id==='picoCristal')return{n:'PICO DE CRISTAL',d:'Extrae cualquier mineral menos diamante'};if(id==='fibra')return{n:'FIBRA',d:'De plantitas y arbustos · Para hacer tela'};if(id==='tela')return{n:'ROLLO DE TELA',d:'Tejida con fibra · Para fabricar la cama'};if(id==='cama')return{n:'CAMA',d:'Para descansar y pasar el tiempo.'};if(id==='hachaPiedra')return{n:'HACHA DE PIEDRA',d:'Tala árboles pero muy débil en combate'};if(id==='hachaHierro')return{n:'HACHA DE HIERRO',d:'Tala árboles. Buena en combate.'};if(id==='hachaAcero')return{n:'HACHA DE ACERO',d:'Tala árboles y muy eficaz en combate.'};if(id==='banderaBase')return{n:'BANDERA DE BASE',d:'Permite establecer un punto de referencia para tu base.'};if(id==='paloMadera')return{n:'PALO DE MADERA',d:'Material de fabricación'};if(id==='barraHierro')return{n:'BARRA DE HIERRO',d:'Material de fabricación'};if(id==='barraAcero')return{n:'BARRA DE ACERO',d:'Material de fabricación'};if(id==='hornoPiedra')return{n:'HORNO DE PIEDRA',d:'Funde minerales de todo tipo. Requiere carbón.'};if(id==='barrilRecolector')return{n:'BARRIL RECOLECTOR',d:'Recolecta agua de lluvia'};if(id==='armario')return{n:'ARMARIO',d:'Permite cambiarse de ropa'};if(id==='botellaVacia')return{n:'BOTELLA VACÍA',d:'Puedes llenarla con agua'};if(id==='botellaAgua')return{n:'BOTELLA CON AGUA',d:'1 litro de agua para diferentes usos'};if(id==='caja')return{n:'CAJA',d:'Guarda tus objetos · 3×3 ranuras'};if(id==='cofre')return{n:'COFRE',d:'Guarda tus objetos · 4×4 ranuras'};if(id==='barraCobre')return{n:'BARRA DE COBRE',d:'Material de fabricación'};if(id==='barraPlata')return{n:'BARRA DE PLATA',d:'Material de fabricación'};if(id==='barraOro')return{n:'BARRA DE ORO',d:'Material de fabricación'};if(id==='barraCristal')return{n:'BARRA DE CRISTAL',d:'Material de fabricación'};if(id==='barraObsidiana')return{n:'BARRA DE OBSIDIANA',d:'Material de fabricación'};if(id==='picoCobre')return{n:'PICO DE COBRE',d:'Extrae mineral de hierro y cobre'};if(id==='picoHierro')return{n:'PICO DE HIERRO',d:'Extrae cobre, hierro y plata'};return SHOP.find(s=>s.id===id)};
let _godBypass=false;
function godHas(id){return typeof godMode!=='undefined'&&godMode&&typeof godInv!=='undefined'&&godInv.some(s=>s&&s.id===id)}
/* Todo lo que pongo en mis ranuras de abajo desde el DIOS entra tambien
   a mi inventario normal: si es apilable completo mi pila hasta 100
   (si ya tenia 4 muros, entran 96 mas y mi ranura marca x100, no x4);
   si ya tengo 100 o mas no agrego nada. Asi el muro y demas objetos
   funcionan igual vengan del DIOS o jugando, y al arrastrarlos de la
   barra al normal nunca desaparecen. */
function respaldoDios(id,n){if(!godHas(id))return true;
 /* Cuento mi inventario normal de verdad, sin el infinito de DIOS:
    con el contador infinito parecia que ya lo tenia y mi casco o
    pechera equipados desde DIOS nunca entraban al normal. */
 let real=0;for(const s of inv)if(s&&s.id===id)real+=s.n;
 const meta=Math.max(1,n||1);
 if(real>=meta)return true;
 const bypass=_godBypass;_godBypass=false;
 try{return invAdd(id,meta-real)}finally{_godBypass=bypass}}
function godStackN(id){const s=typeof godInv!=='undefined'&&godInv.find(x=>x&&x.id===id);return hbStackable(id)?Math.max(100,s?s.n:100):1}
function invCount(id){let n=0;for(const s of inv)if(s&&s.id===id)n+=s.n;if(_godBypass&&godHas(id))return Math.max(n,999);return n}
function invHas(id){return invCount(id)>0}
const INV_IDS=['pistol','esc','smg','rif','med','med2','coffee','lamp','boots','arm','log','tablon','piedra','menaCobre','menaHierro','martilloPiedra','martillo','hachaPiedra','cuchilloPiedra','picoCobre','picoHierro','puerta','muro','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','arena','cemento','bloqueMarmol','bloqueArcilla','bloqueTierra','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','yesca','resina','antorcha','carbon','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','picoPiedra','picoPlata','picoAcero','picoOro','picoCristal','fibra','tela','cama','balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','trapo','trapo_sucio','ceramica','mesaTrabajo','ladrillo','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro','granada','key','dinamita','mechero','llaveBunker','llaveCabana','tarjetaAcceso','machete','bate','hachaCombate','katana','cuchilloCaza','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas','fogata','paloMadera','barraHierro','barraAcero','hachaHierro','hachaAcero','hornoPiedra','banderaBase','caja','cofre','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana','antiRads','antidoto','telarana','venenoArana','carneSerpiente','pielSerpiente','carneRata','colaRata','carneEscorpion','aguijon','pluma','barrilRecolector','botellaVacia','botellaAgua','armario','yunque',...ARMADURA_IDS,...COCINA_IDS];
function invCanAdd(id){if(!INV_IDS.includes(id))return false;if(isUniqueId(id)&&invHas(id))return true;if((hbStackable(id)||id==='log')&&inv.some(s=>s&&s.id===id))return true;return inv.some(s=>!s)}
/* Agregar n unidades: apilables suman en su ranura; NO apilables
   (herramientas, cuerpo a cuerpo) ocupan UNA ranura por unidad.
   TRAPO y TRAPO SUCIO son APILABLES (2026-12-16, segunda vuelta del
   bug): pedir 4 trapos en DIOS con el inventario casi lleno daba 1
   porque cada trapo exigia su propia ranura y solo quedaba un hueco.
   Ahora los 4 viven en UNA ranura como TRAPO x4 (u = usos del trapo
   en uso, 3 por trapo; al gastarse uno pasa a sucio y sigue el
   siguiente). Si no caben todas las no apilables, entran las que
   quepan y se avisa. Unicos (arma de fuego, chaleco, botas): solo 1. */
function invAdd(id,n){n=n||1;if(!INV_IDS.includes(id))return false;if(isUniqueId(id)){if(invHas(id))return true;const i=inv.findIndex(s=>!s);if(i<0)return false;inv[i]={id,n:1};syncInv();return true}if(hbStackable(id)||id==='log'){const ex=inv.find(s=>s&&s.id===id);if(ex){ex.n+=n;if(id==='trapo'&&ex.u===undefined)ex.u=3;syncInv();return true}const i=inv.findIndex(s=>!s);if(i<0)return false;inv[i]=id==='trapo'?{id,n,u:3}:{id,n};syncInv();return true}let added=0;for(let k=0;k<n;k++){const i=inv.findIndex(s=>!s);if(i<0)break;inv[i]={id,n:1};added++}if(added)syncInv();return added>0}
function invRemove(id,n){if(_godBypass&&godHas(id))return n;let left=n;for(let i=INV_N-1;i>=0&&left>0;i--){const s=inv[i];if(s&&s.id===id){const take=Math.min(s.n,left);s.n-=take;left-=take;if(s.n<=0)inv[i]=null}}syncInv();return n-left}
let _syncInvBusy=false;
function syncInv(){
 if(_syncInvBusy)return;_syncInvBusy=true;
 try{
 /* Regla general: todo lo que tengo en mis ranuras de abajo o
    equipado y solo existia en mi DIOS infinito entra a mi
    inventario normal nada mas ponerlo ahi, sea el objeto que sea.
    Asi al apagar DIOS nada desaparece de mi barra ni de mi equipo. */
 if(typeof godMode!=='undefined'&&godMode){
  for(const s of hotbar)if(s)respaldoDios(s.id,Math.max(1,s.n||1));
  if(eqArmor)respaldoDios('arm',1);
  if(eqBoots)respaldoDios('boots',1);
  if(eqCasco)respaldoDios(eqCasco,1);
  if(eqPechera)respaldoDios(eqPechera,1);
 }
 /* Ítems que ya no existen (p. ej. el hacha genérica retirada): si una
    partida vieja los trae, la ranura queda limpia en vez de fantasma. */
 for(let i=0;i<inv.length;i++)if(inv[i]&&!INV_IDS.includes(inv[i].id))inv[i]=null;
 /* Partidas viejas con trapos sueltos en varias ranuras: se juntan en
    una sola pila (se conserva el u mas gastado, el trapo en uso). */
 for(const _tid of['trapo','trapo_sucio','bloqueTierra']){let _first=-1;for(let i=0;i<inv.length;i++){const s=inv[i];if(!s||s.id!==_tid)continue;if(_first<0){_first=i;if(_tid==='trapo'&&s.u===undefined)s.u=3}else{inv[_first].n+=s.n;if(_tid==='trapo')inv[_first].u=Math.min(inv[_first].u===undefined?3:inv[_first].u,s.u===undefined?3:s.u);inv[i]=null}}}
 if(P){if(!P.keys)P.keys={};P.keys.llave_cobre=invCount('key')} /* llave visible en inventario = contador que abre cofres (2026-12-10) */
 if(!invHas('arm')&&!godHas('arm'))eqArmor=false;
 if(eqCasco&&!invHas(eqCasco)&&!godHas(eqCasco))eqCasco=null;
 if(eqPechera&&!invHas(eqPechera)&&!godHas(eqPechera))eqPechera=null;if(!invHas('boots')&&!godHas('boots'))eqBoots=false;
 if(P){for(let wi=0;wi<WP.length;wi++)P.own[wi]=(invHas(HBW[wi])||godHas(HBW[wi]))?1:0;P.own[4]=1;P.arm=eqArmor?1:0;P.boots=eqBoots?1:0}
 for(let i=0;i<HB_N;i++){const s=hotbar[i];if(!s)continue;if(invCount(s.id)<=0&&!godHas(s.id)){hotbar[i]=null;continue}if(i<2&&!isHandId(s.id)){hotbar[i]=null;continue}if(i>=2&&isHandId(s.id)){hotbar[i]=null;continue} /* antorcha solo en manos  */s.n=hbStackable(s.id)?Math.max(1,invCount(s.id)):1}
 /* Arma de dos manos: ocupa AMBAS manos a la vez. El mismo objeto vive
    en hotbar[0] y hotbar[1] (espejo): si quedó sola en una mano (p. ej.
    partida vieja), se espeja en la otra; si la otra mano tiene otro
    objeto distinto, ese objeto se suelta. Va DESPUÉS de la limpieza de
    arriba, en DOS fases: primero se sueltan los conflictos y LUEGO se
    espeja; en una sola pasada, soltar la pistola dejaba la mano vacía
    sin rellenarla hasta la siguiente llamada. */
 for(let _h=0;_h<2;_h++){const _s=hotbar[_h];if(_s&&needsBothHands(_s.id)&&hotbar[1-_h]&&hotbar[1-_h].id!==_s.id)hotbar[1-_h]=null}
 for(let _h=0;_h<2;_h++){const _s=hotbar[_h];if(_s&&needsBothHands(_s.id)&&!hotbar[1-_h])hotbar[1-_h]={id:_s.id,n:1}}
 syncWeapon();if(P){P.lamp=(hotbar[0]&&hotbar[0].id==='lamp')||(hotbar[1]&&hotbar[1].id==='lamp')?1:0;if(P.lamp&&P.lampOn===undefined)P.lampOn=1}
 renderHotbar();if(invOpen)renderInventory();if(typeof updateConstructBtn==='function')updateConstructBtn();
 }finally{_syncInvBusy=false}
}
function syncWeapon(){if(!P)return;if(P.mag&&P.mag[11]>1)P.mag[11]=1; /* lanzacohetes: cargador 1 también en partidas viejas con mejora */const h=hotbar[activeHand];const wi=h&&isWeaponId(h.id)?hbWi(h.id):4;if(P.wi!==wi){P.mag[P.wi]=P.ammo;P.wi=wi;P.ammo=wi===4?0:P.mag[wi];P.rl=0;P.rlEndT=0}if(P.wi===11&&P.ammo>1)P.ammo=1}
function hbCanAdd(id){return invCanAdd(id)}
function hbAdd(id){const ok=invAdd(id);return ok}
function equipToHand(id,hand){if(!isHandId(id)||(!invHas(id)&&!godHas(id)))return false;if(!respaldoDios(id,1)){sErr();toast('Inventario lleno');return false}const other=1-hand;
 /* Intercambio rapido: aunque mis manos esten ocupadas, lo nuevo entra
    y lo que salga vuelve solito a mi inventario, donde ya vivia. Si lo
    nuevo es de dos manos ocupa ambas; si lo que sale era de dos manos,
    se van sus dos iconos y mi otra mano queda libre. */
 if(needsBothHands(id)){hotbar[0]={id,n:1};hotbar[1]={id,n:1}}
 else{
  if(hotbar[other]&&needsBothHands(hotbar[other].id)){hotbar[0]=null;hotbar[1]=null}
  else if(hotbar[other]&&hotbar[other].id===id&&invCount(id)<2&&!godHas(id))hotbar[other]=null;
  hotbar[hand]={id,n:1}}
 activeHand=hand;sel=hand;syncInv();if(typeof sEquip==='function')sEquip();return true}
function equipHandAuto(id){let hand=activeHand;if(hotbar[hand]&&hotbar[hand].id!==id&&!hotbar[1-hand])hand=1-hand;return equipToHand(id,hand)}
function isEquipableId(id){return isHandId(id)||esArmadura(id)||id==='arm'||id==='boots'||id==='barrilRecolector'||id==='armario'||hbStackable(id)||id==='trapo'||id==='trapo_sucio'}
function equipQuickAuto(id){if(id==='antorcha'||isHandId(id))return false;if((!hbStackable(id)&&id!=='barrilRecolector'&&id!=='armario'&&id!=='trapo'&&id!=='trapo_sucio')||(!invHas(id)&&!godHas(id)))return false;let slot=hotbar.findIndex((s,i)=>i>=2&&s&&s.id===id);if(slot<0)slot=hotbar.findIndex((s,i)=>i>=2&&!s);if(slot<0){sErr();toast('Barra rápida llena');return false}if(!respaldoDios(id,godStackN(id))){sErr();toast('Inventario lleno');return false}hotbar[slot]={id,n:Math.max(1,invCount(id))};if(id==='trapo'||id==='trapo_sucio'){const ii=inv.findIndex(s=>s&&s.id===id);if(ii>=0)hotbar[slot].invIdx=ii}sel=slot;syncInv();return true}
function isEquippedId(id){return hotbar.some(s=>s&&s.id===id)||(id==='arm'&&eqArmor)||(id==='boots'&&eqBoots)||eqCasco===id||eqPechera===id}
function unequipId(id,slot){let changed=false;if(typeof slot==='number'){if(hotbar[slot]&&hotbar[slot].id===id){hotbar[slot]=null;changed=true;if(slot<2&&needsBothHands(id)){hotbar[1-slot]=null;changed=true} /* dos manos: se vacían ambas */}}else{for(let i=0;i<HB_N;i++)if(hotbar[i]&&hotbar[i].id===id){hotbar[i]=null;changed=true}if(id==='arm'&&eqArmor){eqArmor=false;changed=true}if(id==='boots'&&eqBoots){eqBoots=false;changed=true}if(desequiparArmadura(id))changed=true}if(changed){syncInv();toast('Desequipado')}return changed}
function equipFromInventory(id){if((!invHas(id)&&!godHas(id))||!isEquipableId(id))return false;if(isHandId(id)){const ok=equipHandAuto(id);if(ok)toast(hbItem(id).n+' equipada');return ok}if(esArmadura(id))return equiparArmadura(id);
 if(id==='arm'){respaldoDios(id,1);eqArmor=true;eqPechera=null;syncInv();if(typeof sEquip==='function')sEquip();toast('Chaleco equipado');return true}if(id==='boots'){respaldoDios(id,1);eqBoots=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Calzado equipado');return true}if(hbStackable(id)||id==='trapo'||id==='trapo_sucio'){const ok=equipQuickAuto(id);if(ok)toast(hbItem(id).n+' en la barra rápida');return ok}return false}
function hbSelect(i,fromClick){if(i<0||i>=HB_N)return;if(typeof P!=='undefined'&&P&&P.boaT>0&&!P.dead)return; /* enroscado: no cambio de arma */sel=i;const id=hotbar[i]&&hotbar[i].id;if(typeof constructMode!=='undefined'&&constructMode&&fromClick&&id&&((i<2&&(isWeaponId(id)||isMeleeId(id)))||id==='antorcha'||id==='cama'||id==='trapo'||id==='mesaTrabajo'||id==='yunque'||id==='hornoPiedra'||id==='cocina'||id==='caja'||id==='cofre'||id==='puerta'||id==='muro'||(typeof FLOOR_TILE!=='undefined'&&FLOOR_TILE[id])))exitConstructMode();
 /* Los objetos colocables solo se pegan al cursor con clic en su ranura;
    la ruedita y las teclas solo navegan y apagan el modo de colocación. */
 if(typeof torchMode!=='undefined'){if(fromClick&&id==='antorcha'){torchMode=true;torchSlot=i;buildMode=false;doorMode=false;if(typeof floorMode!=='undefined')floorMode=null;if(typeof bedMode!=='undefined')bedMode=false}else torchMode=false}
 if(typeof FLOOR_TILE!=='undefined'&&fromClick&&id&&FLOOR_TILE[id]){floorMode=id;floorLatch=true;floorRot=0;buildMode=false;doorMode=false}else if(typeof floorMode!=='undefined')floorMode=null;
 if(typeof bedMode!=='undefined'){if(fromClick&&id==='cama'){bedMode=true;bedSlot=i;buildMode=false;doorMode=false}else bedMode=false}
 if(typeof trapoMode!=='undefined'){if(fromClick&&id==='trapo'){trapoMode=true;buildMode=false;doorMode=false}else trapoMode=false}
 if(typeof mesaMode!=='undefined'){if(fromClick&&(id==='mesaTrabajo'||id==='yunque')){mesaMode=true;mesaSlot=i;buildMode=false;doorMode=false}else mesaMode=false}
 if(typeof hornoMode!=='undefined'){if(fromClick&&id==='hornoPiedra'){hornoMode=true;hornoSlot=i;buildMode=false;doorMode=false}else hornoMode=false}
 if(typeof cocinaMode!=='undefined'){if(fromClick&&id==='cocina'){cocinaMode=true;cocinaSlot=i;buildMode=false;doorMode=false}else cocinaMode=false}
 if(typeof storageMode!=='undefined'){if(fromClick&&(id==='caja'||id==='cofre')){storageMode=id;storageSlot=i;storageLatch=true;buildMode=false;doorMode=false}else storageMode=null}
 if(typeof barrilMode!=='undefined'){if(id==='barrilRecolector'&&(fromClick||dev!=='pad')){barrilMode=true;barrilSlot=i;barrilLatch=!!(typeof md!=='undefined'&&md);buildMode=false;doorMode=false}else barrilMode=false} /* mi barril se coloca desde su ranura seleccionada, no solo con clic en ella */
 if(typeof armarioMode!=='undefined'){if(id==='armario'&&(fromClick||dev!=='pad')){armarioMode=true;armarioSlot=i;armarioLatch=!!(typeof md!=='undefined'&&md);buildMode=false;doorMode=false}else armarioMode=false} /* mi armario se coloca desde su ranura seleccionada */
 if(typeof banderaMode!=='undefined'){if(fromClick&&id==='banderaBase'&&i>=2){banderaMode=true;banderaSlot=i;banderaFromInv=false;banderaLatch=true;buildMode=false;doorMode=false}else if(!banderaFromInv)banderaMode=false}
 if(typeof fogataMode!=='undefined'){if(fromClick&&id==='fogata'){fogataMode=true;fogataSlot=i;fogataFromInv=false;fogataLatch=true;buildMode=false;doorMode=false}else if(!fogataFromInv)fogataMode=false}
 if(fromClick&&id==='trapo_sucio'&&typeof showSign==='function')showSign('Trapo ensangrentado, debes lavarlo',P.x,P.y-44);
 if(i<2){if(i!==activeHand&&typeof grenadeAim!=='undefined')grenadeAim=false;activeHand=i;syncWeapon()}
 if(gameMode==='supervivencia'){if(fromClick&&id&&typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[id]){if(typeof constructMode!=='undefined'&&!constructMode&&typeof enterConstructMode==='function')enterConstructMode();buildItem=id;buildMode=true;if(typeof grenadeAim!=='undefined')grenadeAim=false}else buildMode=false}
 if(fromClick&&id&&typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[id]){if(typeof constructMode!=='undefined'&&!constructMode&&typeof enterConstructMode==='function')enterConstructMode();doorItem=id;doorMode=true;doorLatch=true;buildMode=false;if(typeof grenadeAim!=='undefined')grenadeAim=false}else if(typeof doorMode!=='undefined')doorMode=false;
 renderHotbar()}
function hbSlotOfWeapon(wi){return hotbar.findIndex(s=>s&&s.id===HBW[wi])}
try{$('hotbar').addEventListener('wheel',e=>{if(st!=='play')return;e.preventDefault();const d=e.deltaY>0?1:-1;/* Con cualquier objeto rotable pegado a mi cursor, mi ruedita lo gira tambien sobre la barra, sin cambiar de ranura: muro, mesa, cama, puerta y baldosa. */if((typeof mesaMode!=='undefined'&&mesaMode)||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='mesa')){mesaRot=1-mesaRot;return}if((typeof bedMode!=='undefined'&&bedMode)||(typeof moveObj!=='undefined'&&moveObj&&moveObj.kind==='bed')){bedRot=1-bedRot;return}if(typeof doorMode!=='undefined'&&doorMode){doorRot=(doorRot+d+3)%3;if(typeof doorRotManual!=='undefined'){doorRotManual=true;const[_gtx,_gty]=buildTileAtMouse();doorGhostTile=_gtx+','+_gty}return}if(typeof buildMode!=='undefined'&&buildMode&&typeof cycleBuildRot==='function'){cycleBuildRot(d);return}if(typeof floorMode!=='undefined'&&floorMode){floorRot=(floorRot+(d>0?1:4))%5;return}hbSelect((sel+d+HB_N)%HB_N)},{passive:false})}catch(e){}
function useItem(id){
 if(isWeaponId(id)||isToolId(id)||isMeleeId(id)){if(equipHandAuto(id))toast(hbItem(id).n+' equipada');return}
 if(id==='med'||id==='med2'){
  if(invCount(id)<=0)return;
  if(P.hp>=100&&!(id==='med2'&&((P.rad||0)>0||P.poisonT>0))){sErr();toast('Salud al máximo');return}
  if(id==='med')P.hp=Math.min(100,P.hp+30); /* la venda no cura el veneno */
  else{P.hp=100;P.rad=0;P.radMax=0; /* mi botiquin grande deja la radiacion en cero y es el unico que cura el veneno */
   if(P.poisonT>0){P.poisonT=0;const _hb=document.getElementById('hpb');if(_hb&&_hb.parentElement)_hb.parentElement.classList.remove('poison-flash')}}
  invRemove(id,1);P.useT=.5;P.useKind='med';toast(hbItem(id).n+' usado');sRel();return}
 if(id==='antiRads'){
  if(invCount(id)<=0)return;
  if((P.rad||0)<=1){sErr();toast('No tienes nivel de radiación');return}
  P.rad=Math.max(0,P.rad-80); /* resta 80 puntos, no un porcentaje */
  if(P.rad<50)P.radMax=Math.min(P.radMax||0,49); /* bajo 50 deja de dañar y puede bajar sola */
  invRemove(id,1);P.useT=.5;P.useKind='med';toast('ANTI-RADS usado');sRel();return}
 if(id==='antidoto'){ /* mi antidoto cura todo el veneno de una vez; sin veneno no se gasta */
  if(invCount(id)<=0)return;
  if(!(P.poisonT>0)){sErr();toast('No estás envenenado');return}
  P.poisonT=0;const _hb=document.getElementById('hpb');if(_hb&&_hb.parentElement)_hb.parentElement.classList.remove('poison-flash');
  invRemove(id,1);P.useT=.5;P.useKind='med';toast('ANTÍDOTO usado');sRel();return}
 if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id]&&COCINA_ITEMS[id].poison){if(invCount(id)<=0)return;invRemove(id,1);P.useT=.5;P.useKind='pick';toast(hbItem(id).n+' comido');if(typeof poisonPlayer==='function')poisonPlayer();sPickup(id);return}
 if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id]&&(COCINA_ITEMS[id].hunger||COCINA_ITEMS[id].raw)){if(invCount(id)<=0)return;const _hv=COCINA_ITEMS[id].hunger||COCINA_ITEMS[id].raw;if(gameMode==='supervivencia'&&(P.hunger===undefined?100:P.hunger)>=100){sErr();showSign('HAMBRE AL MÁXIMO',P.x,P.y-44,2600);return}if(gameMode==='oleadas')P.hp=Math.min(100,P.hp+Math.round(_hv/2));else P.hunger=Math.min(100,(P.hunger===undefined?100:P.hunger)+_hv);invRemove(id,1);P.useT=.4;P.useKind='med';toast(COCINA_ITEMS[id].n+' comido');sRel();return}
 if(FRUIT_EAT[id]){if(invCount(id)<=0)return;if(gameMode==='supervivencia'&&P.hp>=100&&(P.hunger===undefined?100:P.hunger)>=100){sErr();showSign('SALUD Y HAMBRE AL MÁXIMO',P.x,P.y-44,2600);return} /* solo bloquea con salud Y hambre al 100%: con hambre llena igual cura (2026-12-13) */const fe=FRUIT_EAT[id];if(gameMode==='oleadas')P.hp=Math.min(100,P.hp+fe[0]);else{P.hunger=Math.min(100,(P.hunger===undefined?100:P.hunger)+fe[0]);P.hp=Math.min(100,P.hp+fe[1])}invRemove(id,1);P.useT=.4;P.useKind='med';toast(hbItem(id).n+' comida');sRel();return}
 if(id==='coffee'){
  if(invCount(id)<=0)return;
  if(P.st>=100){sErr();toast('Estamina al máximo');return}
  P.st=100;invRemove(id,1);P.useT=.5;P.useKind='pick';toast('Termo de café usado');sRel();return}
 if(id==='barrilRecolector'){if(typeof closeInventory==='function')closeInventory();let _bs=hotbar.findIndex(x=>x&&x.id==='barrilRecolector');if(_bs<0&&equipQuickAuto(id))_bs=hotbar.findIndex(x=>x&&x.id==='barrilRecolector');if(_bs>=0)hbSelect(_bs,true);else{barrilMode=true;barrilSlot=-1;barrilLatch=true}toast('Clic en el suelo para colocar el barril');return}
 if(id==='armario'){if(typeof closeInventory==='function')closeInventory();let _as=hotbar.findIndex(x=>x&&x.id==='armario');if(_as<0&&equipQuickAuto(id))_as=hotbar.findIndex(x=>x&&x.id==='armario');if(_as>=0)hbSelect(_as,true);else{armarioMode=true;armarioSlot=-1;armarioLatch=true}toast('Clic en el suelo para colocar el armario');return}
 if(id==='banderaBase'){if(typeof closeInventory==='function')closeInventory();banderaMode=true;banderaFromInv=true;banderaLatch=true;toast('Clic en un lugar libre para colocar la bandera');return}
 if(id==='fogata'){if(typeof closeInventory==='function')closeInventory();fogataMode=true;fogataFromInv=true;fogataLatch=true;toast('Clic en tierra o hierba para colocar la fogata');return}
 if(esArmadura(id)){equiparArmadura(id);return}
 if(id==='arm'){respaldoDios(id,1);eqArmor=true;eqPechera=null;syncInv();if(typeof sEquip==='function')sEquip();toast('Chaleco equipado');return}
 if(id==='boots'){respaldoDios(id,1);eqBoots=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Calzado equipado');return}
}
function hbUse(i){if(typeof P!=='undefined'&&P&&P.boaT>0&&!P.dead)return; /* enroscado: no uso herramientas */const _hid=hotbar[i]&&hotbar[i].id;if(_hid&&typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[_hid]){sel=i;toggleBuildMode(_hid);renderHotbar();return} /* mi ranura del muro queda seleccionada alrededor al pegarse al cursor, igual que mi puerta */if(_hid&&typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[_hid]){sel=i;toggleDoorMode(_hid);renderHotbar();return}if(i<2){if(hotbar[i]&&hotbar[i].id==='lamp'&&P){P.lampOn=P.lampOn===0?1:0;playAU('flashlight');hbSelect(i,true);return}if(hotbar[i]&&hotbar[i].id==='antorcha'&&P&&typeof tryLightTorch==='function'){tryLightTorch();hbSelect(i,true);renderHotbar();return}if(hotbar[i]&&hotbar[i].id==='mechero'&&P){P.mecheroOn=P.mecheroOn?0:1;if(P.mecheroOn)playAU('mechero');hbSelect(i,true);renderHotbar();if(typeof invOpen!=='undefined'&&invOpen)renderInventory();return}hbSelect(i,true);return}const s=hotbar[i];if(!s)return;if(s.id==='antorcha'||s.id==='cama'||s.id==='trapo'||s.id==='mesaTrabajo'||s.id==='yunque'||s.id==='hornoPiedra'||s.id==='cocina'||s.id==='caja'||s.id==='cofre'||s.id==='barrilRecolector'||s.id==='armario'||s.id==='banderaBase'||(typeof FLOOR_TILE!=='undefined'&&FLOOR_TILE[s.id])){hbSelect(i,true);return}sel=i;useItem(s.id);renderHotbar()}
function renderHotbar(){const hb=$('hotbar');if(!hb)return;hb.innerHTML='';hotbar.forEach((s,i)=>{const d=document.createElement('div');d.className='slot'+(i<2?' hand':'')+(i===activeHand&&i<2?' active-hand':'')+(s?'':' empty')+(i===sel?' sel':'');d.dataset.slot=i;const ar=document.createElement('div');ar.className='sel-arrow';d.appendChild(ar);const nm=document.createElement('span');nm.className='slot-num';nm.textContent=String(i+1);d.appendChild(nm);if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);if(s.id==='lamp'&&P&&P.lampOn===0&&typeof drawItemArt==='function'&&drawItemArt(cv,'lampOff',false)){}else if(s.id==='mechero'&&!(P&&P.mecheroOn))drawShopIcon(cv,'mecheroOff');else drawShopIcon(cv,s.id);if(s.n>1){const ct=document.createElement('span');ct.className='hb-count';ct.textContent='x'+s.n;d.appendChild(ct)}}hb.appendChild(d)})}
function handTip(i){return i===0?'MANO IZQ: Disponible para equipar':'MANO DER: Disponible para equipar'}
/* Doble clic en una mano (barra o pestana equipo): lo equipado vuelve
   solito al inventario y la mano queda vacia. El objeto ya vive en el
   inventario y la barra solo lo refleja, asi que no necesita ranura
   nueva ni se pierde aunque el inventario este lleno. Dos manos: sale
   de ambas. Mano vacia: no pasa nada. */
function unequipHandDbl(hand){const s=hotbar[hand];if(!s)return false;const id=s.id;
 if(id==='antorcha'&&typeof torchMode!=='undefined')torchMode=false;
 const ok=unequipId(id,hand);if(ok&&invOpen)renderChar();return ok}
/* En la barra detecto el doble clic yo mismo al soltar sin arrastrar:
   la ranura se redibuja entre clic y clic y el dblclick del navegador
   se pierde con el elemento viejo. Mi ventana general de doble clic
   es de 400 ms. La linterna y el mechero tienen ademas un
   enfriamiento de 1200 ms tras encenderlos o apagarlos: durante ese
   rato un clic mas espaciado que 320 ms solo alterna el encendido y
   no cuenta para desequipar, asi puedo encender, esperar un segundo
   y apagar sin que se vayan al inventario. Si quiero devolverlos al
   inventario hago el doble clic intencional rapido, con 320 ms o
   menos entre clic y clic, y les devuelvo el estado que tenian antes
   del primer clic para que desequiparse no los encienda ni apague. */
const _DBL_CLICK_MS=400,_TOGGLE_DBL_MS=320,_TOGGLE_COOLDOWN_MS=1200;
let _lastHandClick={slot:-1,id:null,t:0};
let _lastToggleClick={slot:-1,id:null,t:0};
function hbClickUse(i){if(i<2&&hotbar[i]){const now=performance.now(),id=hotbar[i].id;
  if(id==='lamp'||id==='mechero'){
   const dt=(_lastToggleClick.slot===i&&_lastToggleClick.id===id)?now-_lastToggleClick.t:Infinity;
   if(dt<=_TOGGLE_DBL_MS){_lastToggleClick={slot:-1,id:null,t:0};_lastHandClick={slot:-1,id:null,t:0};
    if(P){if(id==='lamp')P.lampOn=P.lampOn===0?1:0;else P.mecheroOn=P.mecheroOn?0:1}
    unequipHandDbl(i);return}
   /* Con dt entre 320 y 1200 ms estoy en el enfriamiento: este clic
      solo enciende o apaga y renueva el enfriamiento, sin contar
      como mitad de un doble clic de desequipado. */
   _lastToggleClick={slot:i,id,t:now};_lastHandClick={slot:-1,id:null,t:0};hbUse(i);return}
  if(_lastHandClick.slot===i&&_lastHandClick.id===id&&now-_lastHandClick.t<=_DBL_CLICK_MS){
   _lastHandClick={slot:-1,id:null,t:0};unequipHandDbl(i);return}
  _lastHandClick={slot:i,id,t:now}}
 hbUse(i)}
$('hotbar').addEventListener('dblclick',e=>{const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot;if(i<2)e.preventDefault()});
$('charEquip').addEventListener('dblclick',e=>{const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;if(s.dataset.key==='hand0'){e.preventDefault();unequipHandDbl(0)}else if(s.dataset.key==='hand1'){e.preventDefault();unequipHandDbl(1)}});
$('hotbar').addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot,sl=hotbar[i];const tip=$('hbTip');if(discardOpen||($('hbEquipCtx')&&!$('hbEquipCtx').hidden)){tip.hidden=true;return}if(sl){const it=hbItem(sl.id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+(sl.n>1?' x'+sl.n:'')+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(sl.id==='barrilRecolector'?barrilLitrosHTML(inv.find(x=>x&&x.id==='barrilRecolector')):'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');tip.hidden=false}else if(i<2){tip.innerHTML='<span class="hb-tip-title"><b>'+handTip(i)+'</b></span>';tip.hidden=false}else tip.hidden=true});
$('hotbar').addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.slot'):null;if(to!==s)$('hbTip').hidden=true});
/* ---------- PANEL DE INVENTARIO ---------- */
let invOpen=false,invPrevSt='play',invHover=-1,invSel=-1,invCtxIdx=-1;
/* Mi ventana de personaje no redibuja otro retrato: pega el diseno
   entero de mi creador, capa por capa, con la misma escala relativa,
   frente e idle. Asi cualquier ropa o equipo futuro que entre en esas
   capas se refleja igual aqui, sin mantener un segundo dibujo. */
function dibujarPersonajeVentana(cv,ch){if(!cv||!ch)return;const c=cv.getContext('2d');if(!c)return;
 c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);
 const k=cv.width/320;c.fillStyle='rgba(74,47,20,.28)';c.beginPath();
 c.ellipse(160*k,458*k*(cv.height/480),80*k,14*k*(cv.height/480),0,0,Math.PI*2);c.fill();
 PersonajePortero.dibujar(c,160*k,455*(cv.height/480),15*k,{ph:0,dir:2},
  {...ch,gun:0,prev:1,hit:false,pl:1,idle:1,run:0,t:0,dir8:4,lean:0,squash:1,
   armor:((typeof eqArmor!=='undefined'&&eqArmor)||(typeof eqPechera!=='undefined'&&eqPechera))?1:0})}
function drawTabIcon(cv,tab){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,64);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 /* Iconos laterales elegidos de la hoja de alternativas: mochila verde
    militar, martillo y llave cruzados, estrella dorada y barras
    ascendentes, incrustados en iconos_tabs.js. La carita de personaje
    la recorto en vivo del mismo dibujo por capas de mi creador
    (sexo, piel, pelo, ojos, barba, gafas y ropa), no un fijo generico. */
 if(tab==='personaje'&&typeof myChar!=='undefined'&&myChar){const tmp=document.createElement('canvas');tmp.width=360;tmp.height=540;dibujarPersonajeVentana(tmp,myChar);c.imageSmoothingEnabled=true;c.drawImage(tmp,92,18,176,176,1,1,62,62);return}
 const tabImg=(typeof TAB_ICON_IMG!=='undefined')?TAB_ICON_IMG[{inventario:'mochila',crafting:'fabricacion',coleccionables:'estrella',estadisticas:'estadisticas'}[tab]]:null;
 if(tabImg&&tabImg.complete&&tabImg.naturalWidth){c.imageSmoothingEnabled=true;c.drawImage(tabImg,3,3,58,58);return}
 if(tab==='personaje'){R(22,7,20,19,PALETTE.skin);R(22,7,20,6,PALETTE.brown700);R(22,7,6,19,PALETTE.skin);R(27,16,3,3,PALETTE.brown900);R(35,16,3,3,PALETTE.brown900);R(29,22,6,2,PALETTE.brown300);R(14,28,36,22,PALETTE.steelDark);R(14,28,11,22,PALETTE.steel);R(40,28,10,22,PALETTE.steelDark);R(14,48,36,4,PALETTE.brown700);R(17,52,12,9,PALETTE.steelDark);R(35,52,12,9,PALETTE.steelDark);R(8,29,6,16,PALETTE.skin);R(50,29,6,16,PALETTE.skin)}
 else if(tab==='inventario'){R(18,18,28,38,PALETTE.brown300);R(20,20,24,34,PALETTE.goldDark);R(20,20,24,7,PALETTE.staminaGold);R(26,10,12,8,PALETTE.brown300);R(28,12,8,3,PALETTE.staminaGold);R(25,34,14,14,PALETTE.staminaGold);R(25,34,14,3,PALETTE.gold);R(29,40,6,4,PALETTE.brown300);R(13,26,5,20,PALETTE.brown300);R(46,26,5,20,PALETTE.brown300);R(20,52,24,4,PALETTE.brown300)}
 else if(tab==='estadisticas'){R(10,44,10,12,PALETTE.brown300);R(24,32,10,24,PALETTE.staminaGold);R(38,20,10,36,PALETTE.gold);R(8,56,48,3,PALETTE.brown500);R(24,32,10,4,PALETTE.gold);R(38,20,10,4,PALETTE.goldLight)}
 else if(tab==='coleccionables'){c.fillStyle=PALETTE.staminaGold;c.beginPath();c.moveTo(32,6);c.lineTo(39,24);c.lineTo(58,25);c.lineTo(43,37);c.lineTo(48,56);c.lineTo(32,45);c.lineTo(16,56);c.lineTo(21,37);c.lineTo(6,25);c.lineTo(25,24);c.closePath();c.fill();c.fillStyle=PALETTE.gold;c.beginPath();c.moveTo(32,12);c.lineTo(37,25);c.lineTo(50,26);c.lineTo(40,34);c.lineTo(43,47);c.lineTo(32,39);c.lineTo(21,47);c.lineTo(24,34);c.lineTo(14,26);c.lineTo(27,25);c.closePath();c.fill();R(29,18,5,5,PALETTE.goldLight)}
 else{c.save();c.translate(32,32);c.rotate(-.7);R(-22,-20,30,11,PALETTE.disabled);R(-22,-20,30,3,PALETTE.parchment);R(-22,-12,6,6,PALETTE.metal);R(-3,-9,7,34,PALETTE.brown500);R(-3,-9,3,34,PALETTE.skinDark);c.restore();R(34,42,22,6,PALETTE.metal);R(38,48,14,4,PALETTE.steelDark);R(40,52,10,4,PALETTE.brown700)}}
let invCat='all';
const INV_CATS={armas:id=>isWeaponId(id)||isMeleeId(id)||id==='granada'||id==='dinamita'||id==='ammo'||['balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas'].includes(id),comida:id=>(typeof COCINA_FOOD_IDS!=='undefined'&&COCINA_FOOD_IDS.includes(id))||['carneRata','carneEscorpion','carneSerpiente','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','coffee'].includes(id),materiales:id=>['aguijon','colaRata','telarana','venenoArana','pielSerpiente','log','tablon','piedra','menaCobre','menaHierro','arena','cemento','bloqueMarmol','bloqueArcilla','bloqueTierra','muro','puerta','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','fibra','tela','yesca','resina','carbon','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','ceramica','ladrillo','paloMadera','barraHierro','barraAcero','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro'].includes(id),equipo:id=>['antiRads','antidoto','arm','boots','lamp','axe','hachaPiedra','hachaHierro','hachaAcero','martilloPiedra','martillo','picoCobre','picoHierro','picoPiedra','picoPlata','picoAcero','picoOro','picoCristal','antorcha','mechero','llaveBunker','llaveCabana','tarjetaAcceso','key','cama','trapo','trapo_sucio','mesaTrabajo','yunque','hornoPiedra','cocina',...ARMADURA_IDS,'banderaBase','caja','cofre','barrilRecolector','armario','botellaVacia','botellaAgua'].includes(id)};
function invCatOf(id){for(const k in INV_CATS)if(INV_CATS[k](id))return k;return 'varios'}
function renderInventory(){
 if(typeof godMode!=='undefined'&&!godMode)godInvOpen=false;
 syncInvView();
 if(godInvOpen){renderGodInv();if(invTab==='personaje')renderChar();return}
 const g=$('invGrid');if(!g)return;g.innerHTML='';
 const list=invCat==='all'?inv.map((s,i)=>[s,i]):inv.map((s,i)=>[s,i]).filter(([s])=>s&&invCatOf(s.id)===invCat);
 list.forEach(([s,i])=>{const d=document.createElement('div');d.className='inv-slot'+(s?'':' empty')+(i===invHover?' hover':'');d.dataset.inv=i;if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,s.id);if(s.n>1){const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x'+s.n;d.appendChild(ct)}}g.appendChild(d)});
 for(let k=list.length;k<INV_N;k++){const d=document.createElement('div');d.className='inv-slot empty';d.dataset.inv=-1;g.appendChild(d)}
 updateInvPreview();if(invTab==='personaje')renderChar();
}
function updateInvPreview(){const pv=$('invPreviewCv');if(!pv)return;const c=pv.getContext('2d');const W=pv.width,H=pv.height;c.clearRect(0,0,W,H);const s=godInvOpen?(godInvSel>=0?godInv[godInvSel]:null):(invSel>=0?inv[invSel]:null);const _pid=s&&s.id==='mechero'&&P&&!P.mecheroOn?'mecheroOff':s&&s.id;if(s&&!(typeof drawItemArt==='function'&&drawItemArt(pv,_pid,true))){const tmp=document.createElement('canvas');tmp.width=64;tmp.height=40;drawShopIcon(tmp,_pid);c.imageSmoothingEnabled=false;c.drawImage(tmp,0,0,W,H)}}
function setInvHover(i){invHover=i;/* El rectángulo va sobre la ranura de
   ese ÍNDICE REAL del inventario (dataset.inv), no sobre la posición j
   en la rejilla: en una pestaña filtrada la lista visible es más corta
   y j!==i (ese desfase ponía el rectángulo una ranura a la derecha). */
 document.querySelectorAll('.inv-slot').forEach(el=>el.classList.toggle('hover',+el.dataset.inv===i&&i>=0));updateInvPreview()}
/* Litros del barril que llevo en el inventario, pintados de azul en
   el tooltip: cada barril guarda los suyos en u (0 a 20). */
function barrilLitrosHTML(slot){const l=slot?Math.max(0,Math.min(20,+slot.u||0)):0;return '<span class="hb-tip-desc" style="color:#35a7e8;font-weight:700">'+(Math.round(l*10)/10)+' / 20 litros</span>'}
/* Un solo cartel para mi inventario normal y mi inventario DIOS:
   titulo con su cantidad, descripcion, litros si es mi barril y
   manos si las pide. Nada mas: una linea larga extra en DIOS se
   salia del cartel y el texto quedaba flotando fuera de la
   ventana. Compartiendo esta funcion, los dos carteles salen
   identicos siempre. */
function itemTipHTML(s,cantidad){
 const it=hbItem(s.id);
 return '<span class="hb-tip-title"><b>'+it.n+cantidad+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(s.id==='barrilRecolector'?barrilLitrosHTML(s):'')+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'')}
function invTipShow(i,el){const s=inv[i];const tip=$('invTip');if(discardOpen||($('hbEquipCtx')&&!$('hbEquipCtx').hidden)){tip.hidden=true;return}if(!s){tip.hidden=true;return}tip.innerHTML=itemTipHTML(s,s.n>1?' x'+s.n:'');placeItemTip(tip,el,$('inventory'))}
function openInventory(){if(typeof P!=='undefined'&&P&&(P.caidoT>0||P.boaT>0)&&!P.dead)return; /* caido o enroscado: ni inventario */if(typeof barrilWinOpen!=='undefined'&&barrilWinOpen)return; /* con mi barril abierto tampoco */if(typeof armarioWinOpen!=='undefined'&&armarioWinOpen)return; /* con mi armario abierto tampoco */if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return; /* con caja/cofre abierto no se abre el inventario (2026-12-14) */if(typeof hideGameTooltips==='function')hideGameTooltips();else if(typeof hideDismantle==='function')hideDismantle();if(st!=='play'&&st!=='shop')return;invPrevSt=st;st='inventory';invOpen=true;md=0;godInvOpen=typeof godMode!=='undefined'&&godMode;if(godInvOpen)seedGodInvAll();godInvSel=-1;closeDiscard();if(document.querySelectorAll)document.querySelectorAll('[data-caticon]').forEach(cv=>drawItemArt(cv,cv.dataset.caticon,true));if(document.querySelectorAll)document.querySelectorAll('#invTabs .inv-tab').forEach(b=>{const cv=b.querySelector('canvas');if(cv)drawTabIcon(cv,b.dataset.tab)});drawToolIcons();setInvTab(invTab);$('inventory').hidden=false;$('hotbar').hidden=false}
function closeInventory(){if(typeof hideSplitUI==='function')hideSplitUI();closeDiscard(); /* si cierro el inventario con I, el cartel DESCARTAR se oculta con él y no queda flotando */if(!invOpen)return;invOpen=false;godInvOpen=false;$('inventory').hidden=true;$('invTip').hidden=true;$('invCtx').hidden=true;$('charCtx').hidden=true;$('godInvCtx').hidden=true;hbGhostHide();dragId=null;st=invPrevSt||'play';$('wrap').focus()}
function invUseSlot(i){const s=inv[i];if(!s)return;invSel=i;useItem(s.id);if(!inv[i])invSel=-1;renderInventory()}
/* Objetos usables desde el inventario con DOBLE clic: comida, platos
   de cocina, botiquines, cafe, anti-rads, colocables y mis armas,
   herramientas, linterna, mechero y antorcha, que se intercambian
   rapido aunque mis manos esten ocupadas. El clic simple solo
   selecciona y el arrastre sigue igual. Detecto el doble clic yo
   mismo porque la rejilla se redibuja entre clic y clic y el
   dblclick del navegador se pierde, igual que en la barra. */
function invUsableId(id){
 if(isHandId(id))return true;
 if(esArmadura(id))return true;
 if(['med','med2','antiRads','antidoto','coffee','banderaBase','fogata','arm','boots','barrilRecolector','armario'].includes(id))return true;
 if(typeof FRUIT_EAT!=='undefined'&&FRUIT_EAT[id])return true;
 if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id]&&(COCINA_ITEMS[id].hunger||COCINA_ITEMS[id].raw||COCINA_ITEMS[id].poison))return true;
 return false}
let _lastInvClick={idx:-1,id:null,t:0};
function invClickSlot(i){
 const s=inv[i];if(!s){_lastInvClick={idx:-1,id:null,t:0};return}
 const now=performance.now();
 if(_lastInvClick.idx===i&&_lastInvClick.id===s.id&&now-_lastInvClick.t<=_DBL_CLICK_MS&&invUsableId(s.id)){
  _lastInvClick={idx:-1,id:null,t:0};invUseSlot(i);return}
 _lastInvClick={idx:i,id:s.id,t:now};invSel=i;renderInventory()}
/* Con mi mando, A una vez sobre un objeto lo usa: consumible, comida,
   equipable o colocable, igual que mi doble clic de siempre. */
function padInvUseOnce(i){const s=inv[i];if(!s)return false;invSel=i;
 if(invUsableId(s.id)||isEquipableId(s.id)||isWeaponId(s.id)||isToolId(s.id)||isMeleeId(s.id)){invUseSlot(i);return true}
 renderInventory();return false}
/* Con mi mando, A dos veces sobre un objeto lo pasa a mi barra de
   abajo: a una mano o acceso rapido vacio si hay, y si mis manos
   estan ocupadas lo intercambio rapido por lo que llevo en mi mano
   activa. Lo que sale vuelve solito a mi inventario. */
function padInvToEmptyHotbar(i){const s=inv[i];if(!s)return false;const id=s.id;invSel=i;
 const existing=hotbar.findIndex(x=>x&&x.id===id);
 if(existing>=0){sel=existing;if(existing<2)activeHand=existing;syncInv();toast(hbItem(id).n+' ya esta en mi barra');return true}
 let slot=-1;
 if(isHandId(id)){
  if(needsBothHands(id)){equipToHand(id,activeHand);toast(hbItem(id).n+' equipada');return true}
  slot=!hotbar[0]?0:!hotbar[1]?1:activeHand;
  equipToHand(id,slot);toast(hbItem(id).n+' equipada');return true;
 }else{
  for(let k=2;k<HB_N;k++)if(!hotbar[k]){slot=k;break}
  if(slot<0){sErr();toast('Barra rapida llena');return false}
  hotbar[slot]={id,n:hbStackable(id)?invCount(id):1};
  if(id==='trapo'||id==='trapo_sucio')hotbar[slot].invIdx=i;
 }
 sel=slot;if(slot<2)activeHand=slot;syncInv();toast(hbItem(id).n+' en la ranura '+(slot+1));return true}

/* ---------- INVENTARIO DIOS INFINITO ----------
   Otra categoria dentro del mismo inventario, solo en modo DIOS:
   rejilla de 6 columnas y 32 filas (192 ranuras: caben todos
   mis objetos del juego y sobra sitio) con barrita vertical. Lo que guardo aqui queda como
   PLANTILLA infinita: sacar copias o usarlo con doble clic nunca
   lo gasta. Lo que obtengo jugando sigue yendo solo al inventario
   normal; lo que agrego desde el catalogo DIOS viejo cae aqui. */
const GOD_INV_COLS=6,GOD_INV_ROWS=32,GOD_INV_N=GOD_INV_COLS*GOD_INV_ROWS;
let godInv=Array(GOD_INV_N).fill(null),godInvOpen=false,godInvSel=-1,godInvCtxIdx=-1;
function syncInvView(){
 const _godOn=typeof godMode!=='undefined'&&godMode;
 const btn=$('invGodBtn');if(btn){btn.hidden=!_godOn;btn.classList.toggle('active',godInvOpen)}
 /* Agregar todos tambien solo se ve en DIOS; apagado queda oculto
    pero las plantillas y cantidades se conservan tal cual. */
 const tools=$('invGodTools');if(tools)tools.hidden=true; /* ya no agrego objetos al DIOS: estan todos infinitos */
 const _inv=$('inventory');if(_inv)_inv.classList.toggle('god-on',_godOn);
 const showGod=invTab==='inventario'&&godInvOpen&&typeof godMode!=='undefined'&&godMode;
 const cats=$('invCats');if(cats)cats.hidden=invTab!=='inventario'; /* las mismas 6 categorias tambien en mi inventario DIOS */
 const gg=$('invGodGrid');if(gg)gg.hidden=!showGod;
 const ig=$('invGrid');if(ig)ig.hidden=invTab==='crafting'||showGod;
 if(invTab==='inventario')$('invTitle').textContent=showGod?'INVENTARIO DIOS':'INVENTARIO';
}
/* Con el modo DIOS activo mi inventario DIOS ya trae TODOS los
   objetos del juego, infinitos cada uno: no necesito catalogo ni
   agregar nada. Lo que obtengo jugando sigue yendo solo a mi
   inventario normal. La cantidad guardada solo me sirve para
   agrupar y dividir pilas como en el inventario normal; en la
   ranura siempre se ve el infinito. */
function seedGodInvAll(){
 for(const id of INV_IDS){
  const ex=godInv.find(s=>s&&s.id===id);
  if(ex)continue;
  const i=godInv.findIndex(s=>!s);if(i<0)break;
  godInv[i]={id:id,n:100};
 }
}
function seedBarrilGodTemplates(){seedGodInvAll()}
function toggleGodInvView(){if(typeof godMode==='undefined'||!godMode)return;seedGodInvAll();godInvOpen=!godInvOpen;godInvSel=-1;invSel=-1;$('invTip').hidden=true;$('godInvCtx').hidden=true;syncInvView();renderInventory();if(typeof sClick==='function')sClick()}
function renderGodInv(){seedGodInvAll();
 const g=$('invGodGrid');if(!g)return;const st=g.scrollTop;g.innerHTML='';
 const list=invCat==='all'?godInv.map((s,i)=>[s,i]):godInv.map((s,i)=>[s,i]).filter(([s])=>s&&invCatOf(s.id)===invCat);
 list.forEach(([s,i])=>{const d=document.createElement('div');d.className='inv-slot god-inv-slot'+(s?'':' empty')+(i===godInvSel?' hover':'');d.dataset.godinv=i;
  if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,s.id);
   const ct=document.createElement('span');ct.className='inv-count';ct.textContent='∞';d.appendChild(ct)}
  g.appendChild(d)});
 for(let k=list.length;k<GOD_INV_N;k++){const d=document.createElement('div');d.className='inv-slot god-inv-slot empty';d.dataset.godinv=-1;g.appendChild(d)}
 g.scrollTop=st;updateInvPreview();
}
function depositGodTemplate(id,n,slot,silent){
 /* Ya no guardo plantillas nuevas: con DIOS activo estan todos los
    objetos infinitos. Solo ubico la ranura que ya existe. */
 seedGodInvAll();
 const ex=godInv.findIndex(s=>s&&s.id===id);
 if(ex>=0)godInvSel=ex;
 return ex>=0?ex+1:false;
}
/* Al agregar desde el catalogo DIOS muestro donde cayo la plantilla:
   abro mi inventario en la vista DIOS y llevo la rejilla hasta su
   ranura resaltada. Sin esto la plantilla quedaba guardada pero yo
   abria el inventario normal, no la veia y parecia que no entro. */
function showGodTemplate(i){
 if(i===undefined||i<0)i=godInvSel;
 openInventory();invTab='inventario';godInvOpen=true;godInvSel=i;
 syncInvView();renderInventory();
 const el=document.querySelector('.god-inv-slot[data-godinv="'+i+'"]');
 if(el)el.scrollIntoView({block:'center'});
}
function addAllGodTemplates(){seedGodInvAll();godInvOpen=true;syncInvView();renderInventory();return{total:INV_IDS.length,nuevas:0,actualizadas:INV_IDS.length,sinSitio:0}}
function godGroup(i){const s=godInv[i];if(!s)return;const id=s.id;let total=0;godInv.forEach((x,j)=>{if(x&&x.id===id){total+=x.n;if(j!==i)godInv[j]=null}});godInv[i]={id,n:Math.max(100,total)};godInvSel=i;renderGodInv();toast(hbItem(id).n+' agrupado ∞')}
function useGodTemplate(i){const s=godInv[i];if(!s)return;const id=s.id;
 /* Uso el objeto DIOS sin copiarlo a mi inventario normal: mientras
    dura el uso, mi contador lo ve infinito y nada se consume. */
 _godBypass=true;
 try{
  if(invUsableId(id)||isEquipableId(id))useItem(id);
  else if(isHandId(id)){if(equipHandAuto(id))toast(hbItem(id).n+' equipada')}
  else toast(hbItem(id).n+' ∞');
 }finally{_godBypass=false}
 syncInv();if(godInvOpen)renderGodInv();
}
let _lastGodInvClick={idx:-1,id:null,t:0};
function godInvClickSlot(i){const s=godInv[i];godInvSel=i;
 if(!s){_lastGodInvClick={idx:-1,id:null,t:0};renderGodInv();return}
 const now=performance.now();
 if(_lastGodInvClick.idx===i&&_lastGodInvClick.id===s.id&&now-_lastGodInvClick.t<=_DBL_CLICK_MS){
  _lastGodInvClick={idx:-1,id:null,t:0};useGodTemplate(i);return}
 _lastGodInvClick={idx:i,id:s.id,t:now};renderGodInv()}
function godInvTipShow(i,el){const s=godInv[i];const tip=$('invTip');if(discardOpen||($('hbEquipCtx')&&!$('hbEquipCtx').hidden)){tip.hidden=true;return}if(!s){tip.hidden=true;return}
 /* El mismo cartel del inventario normal, solo cambia mi cantidad
    por el infinito en el titulo. */
 tip.innerHTML=itemTipHTML(s,' ∞');
 placeItemTip(tip,el,$('inventory'))}
function restoreGodInv(d){
 godInv=Array(GOD_INV_N).fill(null);godInvOpen=false;godInvSel=-1;
 const arr=d&&Array.isArray(d.godInv)?d.godInv:[];
 arr.slice(0,GOD_INV_N).forEach((s,i)=>{if(s&&INV_IDS.includes(s.id))godInv[i]={id:s.id,n:Math.max(100,s.n||1)}});seedGodInvAll();
}
function drawGodBtnIcon(){const btn=$('invGodBtn');if(!btn)return;const cv=btn.querySelector('canvas');if(!cv)return;
 const c=cv.getContext('2d');c.clearRect(0,0,64,64);
 /* Mochila con el infinito encima: se entiende sin leer. */
 const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 R(16,20,32,36,PALETTE.brown700);R(19,23,26,30,PALETTE.goldDark);R(19,23,26,8,PALETTE.staminaGold);
 R(24,12,16,10,PALETTE.brown700);R(27,14,10,4,PALETTE.staminaGold);
 R(24,38,16,13,PALETTE.brown700);R(24,38,16,4,PALETTE.gold);R(29,44,6,4,PALETTE.brown300);
 c.strokeStyle=PALETTE.ink;c.lineWidth=7;c.beginPath();
 c.moveTo(32,30);c.bezierCurveTo(24,20,12,24,14,32);c.bezierCurveTo(16,40,26,38,32,30);
 c.bezierCurveTo(38,22,48,24,50,32);c.bezierCurveTo(52,40,40,40,32,30);c.stroke();
 c.strokeStyle=PALETTE.cream;c.lineWidth=3.4;c.beginPath();
 c.moveTo(32,30);c.bezierCurveTo(24,20,12,24,14,32);c.bezierCurveTo(16,40,26,38,32,30);
 c.bezierCurveTo(38,22,48,24,50,32);c.bezierCurveTo(52,40,40,40,32,30);c.stroke();
}

function invGroup(i){const s=inv[i];if(!s)return;const id=s.id;let total=0;inv.forEach((x,j)=>{if(x&&x.id===id){total+=x.n;if(j!==i)inv[j]=null}});inv[i]={id,n:total};syncInv();toast(hbItem(id).n+' agrupado x'+total)}
function sortInv(){if(godInvOpen){const items=godInv.filter(Boolean);godInv=items.concat(Array(GOD_INV_N-items.length).fill(null));godInvSel=items.length?0:-1;renderGodInv();toast('Inventario DIOS ordenado');return}const items=inv.filter(Boolean);inv=items.concat(Array(INV_N-items.length).fill(null));invSel=items.length?0:-1;syncInv();toast('Inventario ordenado')}
function groupInvAll(){const arr=godInvOpen?godInv:inv;const seen={};arr.forEach((s,i)=>{if(!s)return;if(seen[s.id]!==undefined){arr[seen[s.id]].n+=s.n;arr[i]=null}else seen[s.id]=i});if(godInvOpen)renderGodInv();else syncInv();toast('Items agrupados')}
function drawToolIcons(){drawGodBtnIcon();const sc=$('invSortBtn')&&$('invSortBtn').querySelector('canvas');if(sc){const c=sc.getContext('2d');c.clearRect(0,0,48,48);c.fillStyle=PALETTE.ink;c.fillRect(6,8,24,7);c.fillRect(6,20,17,7);c.fillRect(6,32,10,7);c.beginPath();c.moveTo(33,6);c.lineTo(44,6);c.lineTo(38.5,20);c.closePath();c.fill();c.beginPath();c.moveTo(33,42);c.lineTo(44,42);c.lineTo(38.5,28);c.closePath();c.fill()}const gc=$('invGroupBtn')&&$('invGroupBtn').querySelector('canvas');if(gc){const c=gc.getContext('2d');c.clearRect(0,0,48,48);c.fillStyle=PALETTE.ink;c.fillRect(5,27,17,17);c.fillRect(26,27,17,17);c.fillRect(15,5,17,17);c.fillStyle=PALETTE.gold;c.fillRect(20,10,7,7);c.fillRect(10,32,7,7);c.fillRect(31,32,7,7)}}
if(document.querySelectorAll)document.querySelectorAll('#invCats .inv-cat').forEach(b=>{b.onclick=()=>{invCat=b.dataset.cat;document.querySelectorAll('#invCats .inv-cat').forEach(x=>x.classList.toggle('active',x===b));renderInventory()};const _catTip=e=>{const tip=$('invTip');const names={all:'TODO',armas:'ARMAS',comida:'COMIDA',materiales:'FABRICACIÓN',equipo:'EQUIPO',varios:'VARIOS'};tip.innerHTML='<span class="hb-tip-title"><b>'+names[b.dataset.cat]+'</b></span>';tip.style.transform='none';tip.hidden=false;const ir=$('inventory').getBoundingClientRect(),cats=$('invCats').getBoundingClientRect();/* Mi cartel vive en el contenedor general, no dentro de la ventana: convierto contra su contenedor real, igual que placeItemTip. Restarle la ventana lo corria a la izquierda y arriba, lejos de la categoria. Va debajo de toda la fila, centrado en el cursor y recortado a la ventana. */const pr=tip.offsetParent?tip.offsetParent.getBoundingClientRect():{left:0,top:0};let x=(e&&e.clientX!==undefined?e.clientX:b.getBoundingClientRect().left+b.offsetWidth/2)-tip.offsetWidth/2;x=Math.max(ir.left+4,Math.min(x,ir.right-tip.offsetWidth-4));tip.style.left=(x-pr.left)+'px';tip.style.top=(cats.bottom+8-pr.top)+'px'};b.addEventListener('mouseover',_catTip);b.addEventListener('mousemove',_catTip);b.addEventListener('mouseout',()=>{$('invTip').hidden=true})});
$('invSortBtn').onclick=sortInv;
$('invGroupBtn').onclick=groupInvAll;
$('invClose').onclick=closeInventory;
$('invGrid').addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;const i=+s.dataset.inv;if(inv[i]){invSel=i;invTipShow(i,s)}else $('invTip').hidden=true;setInvHover(i)});
$('invGrid').addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.inv-slot'):null;if(to!==s){$('invTip').hidden=true;setInvHover(-1)}});
$('invCtxUnequip').onclick=()=>{$('invCtx').hidden=true;if(invCtxIdx>=0&&inv[invCtxIdx]){unequipId(inv[invCtxIdx].id);renderInventory()}};
$('invCtxEquip').onclick=()=>{$('invCtx').hidden=true;if(invCtxIdx>=0&&inv[invCtxIdx]){invSel=invCtxIdx;equipFromInventory(inv[invCtxIdx].id);renderInventory()}};
$('invCtxDrop').onclick=()=>{$('invCtx').hidden=true;if(invCtxIdx>=0)openDiscardInv(invCtxIdx)};
$('invCtxSplit').onclick=()=>{$('invCtx').hidden=true;if(invCtxIdx>=0&&inv[invCtxIdx]&&inv[invCtxIdx].n>=2){_splitCtx={from:'inv',idx:invCtxIdx};openSplitPop()}};
$('invCtxGroup').onclick=()=>{$('invCtx').hidden=true;if(invCtxIdx>=0)invGroup(invCtxIdx)};
if(document.querySelectorAll)document.querySelectorAll('#invTabs .inv-tab').forEach(b=>{b.addEventListener('mouseover',e=>{const tip=$('invTip');const names={personaje:'PERSONAJE (K)',inventario:'INVENTARIO (I)',coleccionables:'COLECCIONABLES',crafting:'CRAFTING (L)',estadisticas:'ESTADÍSTICAS'};tip.innerHTML='<span class="hb-tip-title"><b>'+names[b.dataset.tab]+'</b></span>';placeItemTip(tip,b,$('inventory'))});b.addEventListener('mouseout',()=>{$('invTip').hidden=true});b.addEventListener('click',()=>{if(b.dataset.tab==='coleccionables')toast('Próximamente');else setInvTab(b.dataset.tab)})});
const CRAFT_LEVEL=1; /* nivel de fabricación DORMIDO (2026-12-13): no se muestra en ninguna interfaz ni bloquea recetas */
const RECIPES=[
 {out:'banderaBase',n:1,lvl:1,req:{paloMadera:2,tela:3}}, /* bandera de base: PRIMER objeto del menú (2026-12-13) */
 {out:'tablon',n:4,lvl:1,req:{log:2}},
 {out:'hachaPiedra',n:1,lvl:1,req:{paloMadera:2,piedra:2}}, /* tabla de hachas (2026-12-13): 2 palos + 2 piedras */
 {out:'cuchilloPiedra',n:1,lvl:1,req:{piedra:2,paloMadera:1}}, /* cuchillo de piedra: piedras x2 + palo x1, daño 14 (2026-12-13) */
 {out:'picoPiedra',n:1,lvl:1,req:{tablon:1,piedra:3}},
 {out:'picoCobre',n:1,lvl:1,req:{tablon:1,menaCobre:4}},
 {out:'picoHierro',n:1,lvl:1,req:{tablon:2,menaHierro:4}},
 {out:'picoPlata',n:1,lvl:1,req:{tablon:2,menaPlata:4}},
 {out:'picoAcero',n:1,lvl:1,req:{tablon:2,menaAcero:4}},
 {out:'picoOro',n:1,lvl:1,req:{tablon:2,menaOro:4}},
 {out:'picoCristal',n:1,lvl:1,req:{tablon:2,cristalCuarzo:4}},
 {out:'hachaHierro',n:1,lvl:1,req:{barraHierro:3,paloMadera:3}},
 {out:'cuchilloCaza',n:1,lvl:1,req:{barraHierro:2,paloMadera:1}}, /* cuchillo de caza: barras de hierro x2 + palo x1, daño 26 */
 {out:'hachaAcero',n:1,lvl:1,req:{barraAcero:3,paloMadera:3}},
 {out:'muro',n:1,lvl:1,station:'mesa',req:{tablon:4}},
 {out:'martilloPiedra',n:1,lvl:1,req:{tablon:2,piedra:3}}, /* martillo de piedra: tablón x2 + piedras x3 (2026-12-13) */
 {out:'martillo',n:1,lvl:1,req:{tablon:2,barraHierro:4}}, /* martillo de hierro */
 {out:'puerta',n:1,lvl:1,station:'mesa',req:{tablon:3}},
 {out:'cemento',n:1,lvl:1,req:{piedra:2,arena:1}},
 {out:'baldosaMadera',n:1,lvl:1,station:'mesa',req:{tablon:2}},
 {out:'baldosaCemento',n:1,lvl:1,station:'mesa',req:{cemento:2,arena:2}},
 {out:'baldosaMarmol',n:1,lvl:1,station:'mesa',req:{bloqueMarmol:2,arena:2}},
 {out:'baldosaCeramica',n:1,lvl:1,station:'mesa',req:{bloqueArcilla:2,arena:3}},
 {out:'antorcha',n:1,lvl:1,req:{paloMadera:2,yesca:1,resina:2}} /* antorcha: palo x2 + yesca + resina x2; ya encendida */,
 {out:'tela',n:1,lvl:1,req:{fibra:4}},
 {out:'cama',n:1,lvl:1,station:'mesa',req:{tela:3,log:4}},
 {out:'ceramica',n:2,lvl:1,req:{bloqueArcilla:2}}, /* cerámica x2 = arcilla x2, fabricación normal (2026-12-12) */
 {out:'ladrillo',n:2,lvl:1,req:{bloqueArcilla:3}}, /* ladrillo x2 = arcilla x3, fabricación normal (2026-12-12) */
 {out:'muroPiedra',n:1,lvl:1,station:'mesa',req:{piedra:4,cemento:1}},
 {out:'muroLadrillo',n:1,lvl:1,station:'mesa',req:{ladrillo:4,cemento:3}},
 {out:'muroHierro',n:1,lvl:1,station:'mesa',req:{piedra:4,menaHierro:4,tablon:2}},
 {out:'puertaPiedra',n:1,lvl:1,station:'mesa',req:{piedra:4,tablon:2}},
 {out:'puertaLadrillo',n:1,lvl:1,station:'mesa',req:{ladrillo:4,tablon:2,cemento:1}},
 {out:'puertaHierro',n:1,lvl:1,station:'mesa',req:{menaHierro:4,tablon:2}},
 {out:'mesaTrabajo',n:1,lvl:1,tool:'martilloCualquiera',req:{tablon:6}} /* mesa básica: cualquier martillo */,
 {out:'cocina',n:1,lvl:1,station:'mesa',req:{barraAcero:10,barraHierro:8,tablon:6}} /* cocina 2x1: acero x10 + hierro x8 + tablón x6, en la mesa básica */,
 {out:'hornoPiedra',n:1,lvl:1,req:{piedra:8,carbon:2,bloqueArcilla:2}} /* horno de piedra: piedra x8 + carbón x2 + bloque de arcilla x2; solo fundir minerales, no cocina */,
 {out:'caja',n:1,lvl:1,req:{tablon:5}} /* caja colocable 3x3, fabricación básica */,
 {out:'cofre',n:1,lvl:1,req:{barraCobre:5,tablon:3}} /* cofre colocable 4x4, fabricación básica */,
 {out:'barrilRecolector',n:1,lvl:1,req:{tablon:5}} /* barril recolector: 5 tablones, fabricacion basica sin mesa */,
 {out:'armario',n:1,lvl:1,station:'mesa',req:{tablon:8,tela:4}} /* mi armario pide 8 tablones y 4 rollos de tela en la mesa de trabajo */,
 {out:'yunque',n:1,lvl:1,station:'mesa',req:{barraHierro:10,barraAcero:8}} /* mi yunque: 10 barras de hierro + 8 barras de acero, en la mesa de trabajo */,
 ...ARMADURA_MINERALES.flatMap(m=>[{out:'casco'+m[0],n:1,lvl:1,station:'yunque',req:{[m[2]]:ARMADURAS['casco'+m[0]].barras}},{out:'pechera'+m[0],n:1,lvl:1,station:'yunque',req:{[m[2]]:ARMADURAS['pechera'+m[0]].barras,tela:ARMADURAS['pechera'+m[0]].tela}}]) /* cascos y pecheras por mineral, solo en mi yunque; mi pechera lleva barras y rollos de tela, y el militar no se fabrica */,
 {out:'fogata',n:1,lvl:1,pre:true,req:{log:3}}]; /* fogata: PRE-FABRICAR sin gastar; los 3 troncos y el mechero/antorcha son para encenderla ya puesta */
/* Orden de mis recetas: de lo basico a lo avanzado en mi
   fabricacion normal, mi mesa de trabajo y mi yunque, juntando
   cada tipo de material con lo suyo (muro y puerta de madera
   juntos, y asi con piedra, ladrillo y hierro). */
const CRAFT_ORDER=[
 /* Fabricacion normal: de lo basico a lo avanzado, juntando cada
    material con lo suyo (piedra, cobre, hierro, plata, acero,
    oro y cristal). */
 'tablon','tela','antorcha','fogata','banderaBase','caja','barrilRecolector','cofre',
 'cemento','ladrillo','ceramica','mesaTrabajo','hornoPiedra',
 'martilloPiedra','picoPiedra','hachaPiedra','cuchilloPiedra',
 'picoCobre',
 'picoHierro','martillo','hachaHierro','cuchilloCaza',
 'picoPlata',
 'picoAcero','hachaAcero',
 'picoOro','picoCristal',
 /* Mesa de trabajo: primero mi cama y mi armario, luego cada
    material junto (muro, puerta y baldosa de madera; muro y
    puerta de piedra, ladrillo y hierro), las demas baldosas y
    al final lo avanzado: mi cocina y mi yunque. */
 'cama','armario',
 'muro','puerta','baldosaMadera',
 'muroPiedra','puertaPiedra',
 'muroLadrillo','puertaLadrillo',
 'muroHierro','puertaHierro',
 'baldosaCemento','baldosaMarmol','baldosaCeramica',
 'cocina','yunque',
 /* Yunque: casco y pechera juntos por mineral, del cobre a la
    obsidiana. */
 ...ARMADURA_IDS];
RECIPES.sort((a,b)=>CRAFT_ORDER.indexOf(a.out)-CRAFT_ORDER.indexOf(b.out));
function reqText(req){return Object.keys(req).map(k=>hbItem(k).n+' x'+req[k]).join(' · ')}
let craftQty={};
function craftFreeSlots(r,q){const sim=inv.map(s=>s?{id:s.id,n:s.n}:null);for(const k in r.req){let left=r.req[k]*q;for(let i=INV_N-1;i>=0&&left>0;i--){const s=sim[i];if(s&&s.id===k){const take=Math.min(s.n,left);s.n-=take;left-=take;if(s.n<=0)sim[i]=null}}}return sim}
function canCraft(r,q){q=q||1;if(r.tool&&!(r.tool==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invHas(r.tool)))return false;if(isUniqueId(r.out)&&invHas(r.out))return false;if(!Object.keys(r.req).every(k=>invCount(k)>=r.req[k]*q))return false;const sim=craftFreeSlots(r,q);const need=(hbStackable(r.out)&&sim.some(s=>s&&s.id===r.out))?0:(hbStackable(r.out)?1:r.n*q);return sim.filter(s=>!s).length>=need}
function maxCraft(r){if(r.tool&&!(r.tool==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invHas(r.tool)))return 0;if(isUniqueId(r.out))return canCraft(r,1)?1:0;let m=99;for(const k in r.req)m=Math.min(m,Math.floor(invCount(k)/r.req[k]));m=Math.max(0,m);while(m>0&&!canCraft(r,m))m--;return m}
function doCraft(i){const r=RECIPES[i];if(r&&r.pre){if(!invCanAdd(r.out)){sErr();toast('Inventario lleno');return}invAdd(r.out,r.n);sPickup();toast(hbItem(r.out).n+' prefabricada');const tb2=document.querySelector('#invTabs .inv-tab[data-tab="inventario"]');if(tb2)tb2.click();return}const q=Math.max(1,Math.min(craftQty[i]||1,maxCraft(r)||1));if(!r||!canCraft(r,q)){sErr();if(r&&Object.keys(r.req).every(k=>invCount(k)>=r.req[k]))toast('Inventario lleno');return}for(const k in r.req)invRemove(k,r.req[k]*q);if(hbStackable(r.out))invAdd(r.out,r.n*q);else for(let _c=0;_c<r.n*q;_c++)invAdd(r.out,1);craftQty[i]=1; /* la cantidad vuelve a 1 tras fabricar (2026-12-14): antes quedaba fija aunque se cerrara y reabriera la ventana */sPickup();toast(hbItem(r.out).n+' fabricado');const tb=document.querySelector('#invTabs .inv-tab[data-tab="inventario"]');if(tb){tb.classList.add('glow');setTimeout(()=>tb.classList.remove('glow'),500)}renderCrafting();renderInventory();if(typeof renderWorkbench==='function')renderWorkbench();if(typeof renderYunque==='function')renderYunque()}
function showCraftTip(r,rowEl){const tip=$('craftTip');if(!tip)return;const keys=Object.keys(r.req).concat(r.tool?[r.tool]:[]);const n=Math.min(4,keys.length);tip.className='ct'+n;let h='<div class="craft-tip-title">ITEMS REQUERIDOS</div><div class="craft-tip-grid ct'+n+'">';keys.slice(0,4).forEach(k=>{const need=r.req[k]||1;const ok=k==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invCount(k)>=need;h+='<div class="craft-tip-item'+(ok?'':' lack')+'"><span class="craft-ico"><canvas width="64" height="40" data-icon="'+k+'"></canvas></span><span class="craft-tip-name">'+hbItem(k).n+'</span><span class="craft-tip-qty">'+(r.req[k]!==undefined?'x'+r.req[k]:'requerido')+'</span></div>'});h+='</div>';tip.innerHTML=h;tip.querySelectorAll('canvas[data-icon]').forEach(cv=>drawShopIcon(cv,cv.dataset.icon));const host=rowEl.closest('.wb-panel')||$('inventory');if(tip.parentElement!==host)host.appendChild(tip);const ir=host.getBoundingClientRect(),rr=rowEl.getBoundingClientRect();const btn=rowEl.querySelector('.craft-btn')||rowEl.querySelector('.craft-hint');const br=btn?btn.getBoundingClientRect():rr;tip.hidden=false;let lx=br.right-ir.left+10;if(ir.left+lx+tip.offsetWidth>window.innerWidth-8)lx=rr.left-ir.left-tip.offsetWidth-10;tip.style.left=Math.max(4,Math.min(lx,window.innerWidth-ir.left-tip.offsetWidth-8))+'px';tip.style.top=Math.max(4,Math.min(rr.top-ir.top+rr.height/2-tip.offsetHeight/2,Math.max(4,ir.height-tip.offsetHeight-4)))+'px'}
function hideCraftTip(){const tip=$('craftTip');if(tip)tip.hidden=true}
/* Lista de recetas compartida: sin estación = fabricación normal del
   inventario; station 'mesa' = solo en la ventana de la mesa de trabajo. */
function craftRowsHTML(station){let h='';RECIPES.forEach((r,i)=>{/* lvl dormido: ninguna receta se bloquea por nivel */if((r.station||null)!==(station||null))return;const nm=hbItem(r.out).n+(r.n>1?' x'+r.n:'');h+='<div class="craft-row" data-recipe="'+i+'"><span class="craft-ico"><canvas width="64" height="40" data-icon="'+r.out+'"></canvas></span><div class="craft-info"><b>'+nm+'</b></div>'+'<span class="craft-btnwrap"><button class="craft-btn" data-craft="'+i+'"'+(r.pre||canCraft(r)?'':' disabled')+'>'+(r.pre?'PRE-FABRICAR':'FABRICAR')+'</button>'+(!r.pre&&maxCraft(r)>1?'<span class="craft-cant"><button class="cq-btn" data-q="-1" data-i="'+i+'">&lt;</button><span>CANT. '+(craftQty[i]||1)+'</span><button class="cq-btn" data-q="1" data-i="'+i+'">&gt;</button></span>':'')+'</span>'+'</div>'});return h}
function bindCraftRows(cp,rerender,hoverFn){cp.querySelectorAll('canvas[data-icon]').forEach(cv=>drawShopIcon(cv,cv.dataset.icon));cp.querySelectorAll('[data-craft]').forEach(b=>b.onclick=e=>{e.stopPropagation();doCraft(+b.dataset.craft)});cp.querySelectorAll('.cq-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();const i=+b.dataset.i;const mx=maxCraft(RECIPES[i])||1;let v=(craftQty[i]||1)+(+b.dataset.q);if(v<1)v=mx;if(v>mx)v=1;craftQty[i]=v;rerender()});cp.querySelectorAll('.craft-row').forEach(row=>{const r=RECIPES[+row.dataset.recipe];row.addEventListener('mouseenter',()=>hoverFn(r,row));row.addEventListener('mouseleave',hideCraftTip);row.addEventListener('click',()=>hoverFn(r,row))})}
function renderCrafting(){const cp=$('craftPanel');if(!cp)return;hideCraftTip();cp.innerHTML=craftRowsHTML(null);bindCraftRows(cp,renderCrafting,showCraftTip)}
function renderStats(){const m=$('statMoney'),d=$('statDays'),k=$('statKills'),c=$('statCollect');if(m){m.textContent='$ '+money;if(m.parentElement)m.parentElement.style.display=(typeof gameMode!=='undefined'&&gameMode==='supervivencia')?'none':''} /* sin dinero en supervivencia, tampoco su fila en estadisticas */if(d)d.textContent=String(typeof survDay!=='undefined'&&survDay?survDay:1);if(k)k.textContent=String(kills);if(c)c.textContent='0'}
function setInvTab(t){invTab=t;if(document.querySelectorAll)document.querySelectorAll('#invTabs .inv-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$('invMain').hidden=t!=='inventario'&&t!=='crafting';$('invSide').hidden=t!=='inventario';$('charView').hidden=t!=='personaje';const sv=$('statsView');if(sv)sv.hidden=t!=='estadisticas';const cp=$('craftPanel');if(cp)cp.hidden=t!=='crafting';syncInvView();$('invTitle').textContent=t==='crafting'?'CRAFTING':t==='personaje'?'PERSONAJE':t==='estadisticas'?'ESTADISTICAS':(godInvOpen?'INVENTARIO DIOS':'INVENTARIO');if(t==='personaje')renderChar();else if(t==='crafting')renderCrafting();else if(t==='estadisticas')renderStats();else renderInventory()}
function drawHandIcon(cv,side){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,40);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};const skin=PALETTE.skin,skinD=PALETTE.skinDark,out=PALETTE.ink;
 /* palma con dedos; el pulgar va del lado de la mano */
 R(24,16,16,18,out);R(25,17,14,16,skin);R(25,17,5,16,PALETTE.skin);
 R(24,6,4,12,out);R(25,7,2,10,skin);R(29,4,4,14,out);R(30,5,2,12,skin);R(34,5,4,13,out);R(35,6,2,11,skin);R(38,8,3,10,out);R(39,9,1,8,skin);
 if(side===0){R(18,20,6,10,out);R(19,21,4,8,skin)}else{R(40,20,6,10,out);R(41,21,4,8,skin)}
 R(27,26,10,2,skinD)}
function renderChar(){$('charName').textContent=(myChar.name||'').toUpperCase();dibujarPersonajeVentana($('charCv'),myChar);
 $('charTabEquipo').classList.toggle('active',charSub==='equipo');$('charTabStats').classList.toggle('active',charSub==='stats');
 $('charEquip').hidden=charSub!=='equipo';$('charStats').hidden=charSub!=='stats';
 const slots=[{k:'casco',label:'CASCO',id:eqCasco,own:!!eqCasco},{k:'chaleco',label:'CHALECO',id:eqPechera||(eqArmor?'arm':null),own:invHas('arm')||!!eqPechera},{k:'piernas',label:'PIERNAS',id:null},{k:'calzado',label:'CALZADO',id:eqBoots?'boots':null,own:invHas('boots')},{k:'hand0',label:'MANO IZQ',id:hotbar[0]&&hotbar[0].id,hand:0},{k:'hand1',label:'MANO DER',id:hotbar[1]&&hotbar[1].id,hand:1},{k:'amuleto',label:'AMULETO',id:null,wide:true}];
 const g=$('charEquip');g.innerHTML='';
 slots.forEach(sl=>{const d=document.createElement('div');d.className='char-slot'+(sl.wide?' wide':'')+(sl.id?'':' empty');d.dataset.key=sl.k;d.setAttribute('aria-label',sl.label);if(sl.id){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,sl.id)}else if(sl.hand!==undefined){const cv=document.createElement('canvas');cv.width=64;cv.height=40;cv.className='hand-ico';d.appendChild(cv);drawHandIcon(cv,sl.hand)}g.appendChild(d)});
 const _mid=activeMeleeId();const wname=(typeof activeGrenade==='function'&&activeGrenade())?'GRANADA VERDE':_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n;
 $('charStats').innerHTML='<div><span>Vida</span><b>'+Math.ceil(P.hp)+' / 100</b></div><div><span>Estamina</span><b>'+Math.ceil(P.st)+' / 100</b></div>'+(gameMode==='supervivencia'?'<div><span>Hambre</span><b>'+Math.ceil(Math.max(0,Math.min(100,P.hunger===undefined?100:P.hunger)))+' / 100</b></div>':'')+'<div><span>Arma</span><b>'+wname+(_mid?' · Daño '+MELEE_DMG[_mid]:P.wi===4?'':' · Daño '+effDmg(P.wi))+'</b></div><div><span>Casco</span><b>'+(eqCasco?ARMADURAS[eqCasco].n+' · -'+ARMADURAS[eqCasco].red+'% explosivos'+(ARMADURAS[eqCasco].fuegoArma?' y armas de fuego':''):'sin equipar')+'</b></div><div><span>Chaleco</span><b>'+(eqPechera?ARMADURAS[eqPechera].n+' · -'+ARMADURAS[eqPechera].red+'% cuerpo a cuerpo':P.arm?'ARMADURA · -25% daño':'sin equipar')+'</b></div><div><span>Piernas</span><b>sin equipar</b></div><div><span>Calzado</span><b>'+(P.boots?'BOTAS · +10% vel. · -30% gasto':'sin equipar')+'</b></div><div><span>Amuleto</span><b>sin equipar</b></div><div><span>'+(gameMode==='supervivencia'?'Día':'Oleada')+'</span><b>'+(gameMode==='supervivencia'?survDay:wave)+'</b></div><div><span>Abatidos</span><b>'+kills+'</b></div>'+(gameMode==='supervivencia'?'':'<div><span>Dinero</span><b>$'+money+'</b></div>')}
$('charTabEquipo').onclick=()=>{charSub='equipo';renderChar()};
$('charTabStats').onclick=()=>{charSub='stats';renderChar()};
$('charEquip').addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const k=s.dataset.key;
 if(k==='casco'&&eqCasco){eqCasco=null;syncInv();renderChar();toast('Casco desequipado')}
 else if(k==='chaleco'&&eqPechera){eqPechera=null;syncInv();renderChar();toast('Pechera desequipad'+'a')}
 else if(k==='chaleco'&&invHas('arm')){eqArmor=!eqArmor;syncInv();toast(eqArmor?'Chaleco equipado':'Chaleco desequipado')}
 else if(k==='calzado'&&invHas('boots')){eqBoots=!eqBoots;syncInv();toast(eqBoots?'Calzado equipado':'Calzado desequipado')}
 else if(k==='casco')toast('Equipa un casco desde tu inventario')
 else if(k==='piernas'||k==='amuleto')toast('Ranura vacía por ahora')});
function charSlotItem(k){if(k==='hand0')return hotbar[0]&&hotbar[0].id;if(k==='hand1')return hotbar[1]&&hotbar[1].id;if(k==='casco')return eqCasco;if(k==='chaleco')return eqPechera||(eqArmor?'arm':null);if(k==='calzado')return eqBoots?'boots':null;return null}
function charSlotTip(k){if(k==='hand0')return handTip(0);if(k==='hand1')return handTip(1);return {casco:'CASCO',chaleco:'CHALECO',piernas:'PIERNAS',calzado:'CALZADO',amuleto:'AMULETO'}[k]||''}
$('charEquip').addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.char-slot');const tip=$('invTip');if(!s){tip.hidden=true;return}const id=charSlotItem(s.dataset.key);if(id){const it=hbItem(id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'')}else{tip.innerHTML='<span class="hb-tip-title"><b>'+charSlotTip(s.dataset.key)+'</b></span>'}placeItemTip(tip,s,$('inventory'))});
$('charEquip').addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.char-slot'):null;if(to!==s)$('invTip').hidden=true});
$('charEquip').addEventListener('contextmenu',e=>{e.preventDefault();const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const k=s.dataset.key;const has=(k==='hand0'&&hotbar[0])||(k==='hand1'&&hotbar[1])||(k==='casco'&&eqCasco)||(k==='chaleco'&&(eqArmor||eqPechera))||(k==='calzado'&&eqBoots);if(!has)return;charCtxKey=k;posicionarCtx($('charCtx'),e.clientX,e.clientY,s)});
$('charCtxCancel').onclick=()=>{$('charCtx').hidden=true};
$('charCtxUnequip').onclick=()=>{$('charCtx').hidden=true;if(charCtxKey==='hand0'){const _id=hotbar[0]&&hotbar[0].id;hotbar[0]=null;if(_id&&needsBothHands(_id))hotbar[1]=null}else if(charCtxKey==='hand1'){const _id=hotbar[1]&&hotbar[1].id;hotbar[1]=null;if(_id&&needsBothHands(_id))hotbar[0]=null}else if(charCtxKey==='casco')eqCasco=null;else if(charCtxKey==='chaleco'){eqArmor=false;eqPechera=null}else if(charCtxKey==='calzado')eqBoots=false;charCtxKey=null;syncInv();toast('Desequipado')};
/* ---------- ARRASTRE (inventario <-> barra) ---------- */
let dragId=null,dragFromType=null,dragFromIdx=-1,dragX=0,dragY=0,dragMoved=false;
function hbGhostShow(x,y){const g=$('hbGhost');if(!dragId){g.hidden=true;return}if(!g.firstChild||g.dataset.id!==dragId){g.innerHTML='';const cv=document.createElement('canvas');cv.width=64;cv.height=40;g.appendChild(cv);drawShopIcon(cv,dragId);g.dataset.id=dragId}const r=$('wrap').getBoundingClientRect();g.style.left=(x-r.left)+'px';g.style.top=(y-r.top)+'px';g.hidden=false}
function hbGhostHide(){$('hbGhost').hidden=true;$('hbGhost').innerHTML='';$('hbGhost').dataset.id=''}
function canPlaceQuick(id,slot){if(slot<2)return isHandId(id);return !isHandId(id)} /* antorcha solo mano izq/der */
function dropOnQuick(slot){
 if(!dragId)return;
 if(!canPlaceQuick(dragId,slot)){sErr();toast(dragId==='antorcha'?'La antorcha solo va en la mano izquierda o derecha':slot<2?'Solo armas y herramientas en las manos':'Equípalo en una mano');return}
 const old=hotbar[slot]?hotbar[slot].id:null;
 if(old===dragId&&dragFromType!=='hb'){dragId=null;hbGhostHide();return}
 if(dragFromType==='hb'&&dragFromIdx>=0&&dragFromIdx!==slot){
  if(old&&!canPlaceQuick(old,dragFromIdx)){sErr();toast('No cabe en esa ranura');return}
  /* Arrastrando entre mis ranuras de abajo intercambio las dos. Si
     alguna es de dos manos, sus dos iconos se mueven juntos. */
  if(slot<2&&dragFromIdx<2&&(needsBothHands(dragId)||(old&&needsBothHands(old)))){
   const _from=dragFromIdx,_id=dragId;
   if(needsBothHands(_id)){hotbar[0]={id:_id,n:1};hotbar[1]={id:_id,n:1}}
   else{hotbar[0]=null;hotbar[1]=null;hotbar[slot]={id:_id,n:1}}
   activeHand=slot;sel=slot;
  }else{
   hotbar[slot]={id:dragId,n:slot>=2&&hbStackable(dragId)?invCount(dragId):1};
   hotbar[dragFromIdx]=old?{id:old,n:dragFromIdx>=2&&hbStackable(old)?invCount(old):1}:null;
   if(slot<2){activeHand=slot;sel=slot}
  }
  dragId=null;hbGhostHide();syncInv();return;
 }
 /* Arrastrando desde mi inventario a una ranura ocupada de abajo hago
    intercambio rapido: lo nuevo entra en esa ranura y lo que estaba
    vuelve solito a mi inventario, donde ya vivia, sin quedarse
    pegado a mi cursor. Vale para mis manos ocupadas y para mis
    accesos rapidos. */
 if(slot<2){
  equipToHand(dragId,slot);
 }else{
  hotbar[slot]={id:dragId,n:hbStackable(dragId)?invCount(dragId):1};
  if(dragId==='trapo'||dragId==='trapo_sucio')hotbar[slot].invIdx=dragFromIdx;
  sel=slot;syncInv();
 }
 dragId=null;dragFromType=null;dragFromIdx=-1;hbGhostHide()
}
$('invGrid').addEventListener('mousedown',e=>{if(e.button===2){if(dragId){dragId=null;hbGhostHide()}return}const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;const i=+s.dataset.inv;if(!inv[i])return;dragId=inv[i].id;dragFromType='inv';dragFromIdx=i;dragX=e.clientX;dragY=e.clientY;dragMoved=false;invSel=i;e.preventDefault()});
/* Mi menu de objeto del inventario: equipar o desequipar, descartar,
   agrupar y dividir. Lo abro igual con clic derecho y con Y del mando
   sobre la ranura que tengo enfocada o bajo mi cursor libre. */
/* Pongo mi ventanita de opciones justo debajo de mi cursor y de mi
   ranura, sin taparla: mi ventanita vive en la capa general de la
   pantalla, no dentro del panel del inventario, asi que calculo su
   posicion contra esa capa. Si abajo no cabe, la pongo encima. */
function posicionarCtx(ctx,clientX,clientY,slotEl){
 ctx.hidden=false;
 const pr=(ctx.offsetParent||document.body).getBoundingClientRect();
 const w=ctx.offsetWidth,h=ctx.offsetHeight;
 let left=clientX-pr.left;
 left=Math.max(2,Math.min(pr.width-w-2,left));
 let top;
 if(slotEl){const r=slotEl.getBoundingClientRect();top=r.bottom-pr.top+6;
  if(top+h>pr.height-2)top=r.top-pr.top-h-6}
 else{top=clientY-pr.top+14;
  if(top+h>pr.height-2)top=clientY-pr.top-h-14}
 top=Math.max(2,Math.min(pr.height-h-2,top));
 ctx.style.left=left+'px';ctx.style.top=top+'px'}
function showInvCtx(i,clientX,clientY,slotEl){if(i<0||!inv[i])return false;invCtxIdx=i;invSel=i;const ctx=$('invCtx');const eq=isEquippedId(inv[i].id);$('invCtxSplit').style.display=inv[i].n>=2?'':'none';$('invCtxUnequip').style.display=eq?'':'none';$('invCtxEquip').style.display=!eq&&isEquipableId(inv[i].id)?'':'none';posicionarCtx(ctx,clientX,clientY,slotEl);return true}
$('invGrid').addEventListener('contextmenu',e=>{e.preventDefault();const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;showInvCtx(+s.dataset.inv,e.clientX,e.clientY,s)});
$('hotbar').addEventListener('mousedown',e=>{if(e.button===2){if(dragId){dragId=null;hbGhostHide()}return}const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot;if(dragId&&dragFromType==='carry'){dropOnQuick(i);e.preventDefault();return}if(!hotbar[i])return;dragId=hotbar[i].id;dragFromType='hb';dragFromIdx=i;dragX=e.clientX;dragY=e.clientY;dragMoved=false;e.preventDefault()});

/* Boton circular DIOS y rejilla de plantillas: clic alterna la vista;
   arrastrar un objeto encima del boton lo guarda como plantilla, y
   quedarse encima un instante mientras arrastro cambia de rejilla
   para soltarlo en la ranura que quiero (ida y vuelta). */
$('invGodBtn').onclick=()=>{if(!dragId)toggleGodInvView()};


$('invGodGrid').addEventListener('mouseover',e=>{const sl=e.target.closest&&e.target.closest('.god-inv-slot');if(!sl)return;const i=+sl.dataset.godinv;if(godInv[i]){godInvSel=i;godInvTipShow(i,sl);updateInvPreview()}else $('invTip').hidden=true;
 document.querySelectorAll('.god-inv-slot').forEach(el=>el.classList.toggle('hover',+el.dataset.godinv===i&&!!godInv[i]))});
$('invGodGrid').addEventListener('mouseout',e=>{const sl=e.target.closest&&e.target.closest('.god-inv-slot');if(!sl)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.god-inv-slot'):null;if(to!==sl)$('invTip').hidden=true});
$('invGodGrid').addEventListener('mousedown',e=>{
 if(dragId&&dragFromType==='carry'){dragId=null;dragFromType=null;dragFromIdx=-1;hbGhostHide();e.preventDefault();return}
 if(e.button===2){if(dragId){dragId=null;hbGhostHide()}return}
 const sl=e.target.closest&&e.target.closest('.god-inv-slot');if(!sl)return;const i=+sl.dataset.godinv;if(!godInv[i])return;
 dragId=godInv[i].id;dragFromType='godinv';dragFromIdx=i;dragX=e.clientX;dragY=e.clientY;dragMoved=false;godInvSel=i;e.preventDefault()});
$('invGodGrid').addEventListener('contextmenu',e=>{e.preventDefault();const sl=e.target.closest&&e.target.closest('.god-inv-slot');if(!sl)return;const i=+sl.dataset.godinv;if(!godInv[i])return;
 godInvCtxIdx=i;godInvSel=i;posicionarCtx($('godInvCtx'),e.clientX,e.clientY,sl)});
$('godInvCtxCopy').onclick=()=>{$('godInvCtx').hidden=true;if(godInvCtxIdx>=0)godGroup(godInvCtxIdx)};
$('godInvCtxRemove').onclick=()=>{$('godInvCtx').hidden=true;if(godInvCtxIdx>=0&&godInv[godInvCtxIdx]&&godInv[godInvCtxIdx].n>=2){_splitCtx={from:'god',idx:godInvCtxIdx};openSplitPop()}};
$('godInvCtxCancel').onclick=()=>{$('godInvCtx').hidden=true};
let _godSpringTimer=null,_godSpringArmed=true;
function godSpringCheck(e){
 if(!dragId||!dragMoved||!invOpen||typeof godMode==='undefined'||!godMode)return;
 const btn=$('invGodBtn');if(!btn||btn.hidden)return;const r=btn.getBoundingClientRect();
 const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
 if(!inside){_godSpringArmed=true;if(_godSpringTimer){clearTimeout(_godSpringTimer);_godSpringTimer=null}return}
 if(!_godSpringArmed||_godSpringTimer)return;
 _godSpringTimer=setTimeout(()=>{_godSpringTimer=null;_godSpringArmed=false;
  if(dragId&&dragMoved&&invOpen){godInvOpen=!godInvOpen;syncInvView();renderInventory();hbGhostShow(e.clientX,e.clientY)}},350);
}

addEventListener('mousemove',e=>{if(!dragId||dragFromType==='carry')return;if(Math.hypot(e.clientX-dragX,e.clientY-dragY)>6){dragMoved=true;hbGhostShow(e.clientX,e.clientY)}else hbGhostHide();godSpringCheck(e)});
addEventListener('mousemove',e=>{if(dragId&&dragFromType==='carry')hbGhostShow(e.clientX,e.clientY)});
addEventListener('mouseup',e=>{if(!dragId||dragFromType==='carry')return;hbGhostHide();const slotEl=e.target.closest&&e.target.closest('.slot');const invEl=e.target.closest&&e.target.closest('.inv-slot');const godEl=e.target.closest&&e.target.closest('.god-inv-slot');const godBtnEl=e.target.closest&&e.target.closest('#invGodBtn');
 /* Arrastrar del inventario a un contenedor abierto (maletin, caja
    fuerte, cofre de cueva): deposita la pila si hay espacio. */
 if(dragMoved&&dragFromType==='inv'&&typeof miniInv!=='undefined'&&miniInv&&e.target.closest&&e.target.closest('#chestInv')){
  const _cs=e.target.closest('#chestGrid .inv-slot');
  depositToChest(dragFromIdx,_cs?+_cs.dataset.chest:-1);dragId=null;dragFromType=null;dragFromIdx=-1;md=0;return}
 if(godEl&&+godEl.dataset.godinv>=0){const ti=+godEl.dataset.godinv;
  if(dragFromType==='godinv'){if(ti===dragFromIdx&&!dragMoved)godInvClickSlot(dragFromIdx);else if(ti!==dragFromIdx){const _src=godInv[dragFromIdx],_dst=godInv[ti];if(_src&&_dst&&_dst.id===_src.id){_dst.n+=_src.n;godInv[dragFromIdx]=null}else{godInv[ti]=_src;godInv[dragFromIdx]=_dst||null}godInvSel=ti;renderGodInv()}dragId=null}
  else dragId=null /* al DIOS ya no agrego nada: estan todos infinitos */}
 else if(godBtnEl&&dragMoved){dragId=null}
 else if(slotEl&&dragFromType==='godinv'){
  /* Desplazo mi objeto DIOS a las ranuras de abajo igual que desde
     el inventario normal, y de paso entra a mi inventario normal con
     la cantidad de la ranura si no lo tenia de antes. */
  const _slot=+slotEl.dataset.slot;
  if(!canPlaceQuick(dragId,_slot)){sErr();toast(_slot<2?'Solo armas y herramientas en las manos':'Equípalo en una mano')}
  else if(_slot<2){equipToHand(dragId,_slot)}
  else if(!respaldoDios(dragId,godStackN(dragId))){sErr();toast('Inventario lleno')}else{hotbar[_slot]={id:dragId,n:Math.max(1,invCount(dragId))};sel=_slot;syncInv()}
  dragId=null}
 else if(invEl&&dragFromType==='godinv'&&dragMoved){/* Arrastrar del DIOS al inventario normal: mi objeto apilable entra completando mi pila hasta 100, igual que al soltarlo en mis ranuras de abajo; el no apilable entra de a uno. */const _ok=hbStackable(dragId)?respaldoDios(dragId,godStackN(dragId)):invAdd(dragId,1);if(_ok){syncInv();toast(hbItem(dragId).n+' al inventario x'+invCount(dragId))}else{sErr();toast('Inventario lleno')}dragId=null}
 else if(dragFromType==='godinv'&&!dragMoved){godInvClickSlot(dragFromIdx);dragId=null}
 else if(dragFromType==='godinv'&&dragMoved){dragId=null}
 else if(slotEl&&dragFromType==='hb'&&+slotEl.dataset.slot===dragFromIdx&&!dragMoved){hbClickUse(dragFromIdx);dragId=null} /* clic sin arrastre en la misma ranura: usar (linterna on/off) */
 else if(slotEl){dropOnQuick(+slotEl.dataset.slot)}
 else if(invEl&&dragFromType==='hb'){const _slot=hotbar[dragFromIdx],_id=_slot&&_slot.id;/* Mi barra refleja el inventario normal: si el objeto ya vive ahi, arrastrarlo solo lo desequipa y no se duplica. Pero si solo existia en el DIOS infinito, al soltarlo en el normal entra de verdad; antes se borraba de la barra y no aparecia en ningun lado. */if(_id&&invCount(_id)<=0&&!invAdd(_id,Math.max(1,_slot.n||1))){sErr();toast('Inventario lleno');dragId=null}else{hotbar[dragFromIdx]=null;if(_id&&needsBothHands(_id))for(let _h=0;_h<2;_h++)if(hotbar[_h]&&hotbar[_h].id===_id)hotbar[_h]=null; /* dos manos: ambas vacías */syncInv();dragId=null}}
 else if(invEl&&dragFromType==='inv'&&dragMoved){const ti=+invEl.dataset.inv;
  if(ti>=0&&ti!==dragFromIdx&&inv[dragFromIdx]){
   const _src=inv[dragFromIdx],_dst=inv[ti];
   if(_dst&&_dst.id===_src.id){/* mismo objeto: sumo toda la pila arrastrada y la ranura de origen queda vacia */_dst.n+=_src.n;if(_src.id==='trapo')_dst.u=Math.min(_dst.u===undefined?3:_dst.u,_src.u===undefined?3:_src.u);inv[dragFromIdx]=null}
   else{inv[ti]=_src;inv[dragFromIdx]=_dst||null}
   invSel=ti;syncInv()}
  dragId=null}
 else if(!dragMoved){if(dragFromType==='inv'){invClickSlot(dragFromIdx)}else if(dragFromType==='hb')hbClickUse(dragFromIdx);dragId=null}
 else dragId=null;
 dragFromType=dragId?dragFromType:null;if(!dragId)dragFromIdx=-1;md=0});
addEventListener('mousedown',e=>{if(typeof dismantleTarget!=='undefined'&&dismantleTarget&&e.target&&e.target.id!=='dismantleBtn'&&e.target.id!=='paintBtn'&&e.target.id!=='repairWallBtn'&&e.target.id!=='moveBtn'&&e.target.id!=='bedDesignBtn'&&!(e.target.closest&&e.target.closest('#moveBtn'))&&!(e.target.closest&&e.target.closest('#bedDesignBtn'))&&!(e.target.closest&&e.target.closest('#dismantleBtn'))&&!(e.target.closest&&e.target.closest('#paintBtn'))&&!(e.target.closest&&e.target.closest('#repairWallBtn')))hideDismantle()});
addEventListener('contextmenu',e=>{if(typeof wallRepairProc!=='undefined'&&wallRepairProc){cancelWallRepair();return}if(typeof hideRepairSign==='function')hideRepairSign();
 if(typeof moveObj!=='undefined'&&moveObj){cancelMove()}else if(st==='play'&&gameMode==='supervivencia'&&typeof buildTileAtMouse==='function'){const[tx,ty]=buildTileAtMouse();const t=M[ty]&&M[ty][tx];const cheb=Math.max(Math.abs(tx-Math.floor(P.x/T)),Math.abs(ty-Math.floor(P.y/T)));const near=cheb<=1,near2=cheb<=2;const ft=typeof floorAt==='function'?floorAt(tx,ty):0;let onFloor=false;if(ft){const vr=FLOOR_RECTS[floorVar[tx+','+ty]||0]||FLOOR_RECTS[0];const px=mx+camX-tx*T,py=my+camY-ty*T;onFloor=px>=vr[0]&&px<vr[0]+vr[2]&&py>=vr[1]&&py<vr[1]+vr[3]}/* Muro/puerta clicado: la parte alta del sprite cae en el tile de
   arriba, así que si ahí no hay muro se mira el tile de abajo.
   Con martillo equipado el clic derecho desmonta sin modo construir
   (muros nuevos incluidos: piedra/ladrillo/hierro y sus puertas). */
 let _wx=tx,_wy=ty,_wt=t;
 if(!(_wt===90||_wt===91||_wt===92||_wt===93)){const _bt=M[ty+1]&&M[ty+1][tx];if(_bt===90||_bt===91||_bt===92||_bt===93){_wy=ty+1;_wt=_bt}}
 const _wcheb=Math.max(Math.abs(_wx-Math.floor(P.x/T)),Math.abs(_wy-Math.floor(P.y/T)));
 const _isWall=_wt===90||_wt===91||_wt===92||_wt===93; /* 91 caído: reparar lo levanta */
 if(typeof constructMode!=='undefined'&&constructMode){if(near2&&typeof armarioAt==='function'&&armarioAt(tx,ty)>=0&&(invHas('martilloPiedra')||invHas('martillo')))showDismantle(tx,ty,'armario');else if(near2&&typeof barrilAt==='function'&&barrilAt(tx,ty)>=0)showDismantle(tx,ty,'barril');else if(near2&&typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)showDismantle(tx,ty,'mesa');else if(near2&&typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)showDismantle(tx,ty,'horno');else if(near2&&typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)showDismantle(tx,ty,'cocina');else if(near2&&typeof bedAt==='function'&&bedAt(tx,ty)>=0)showDismantle(tx,ty,'bed');else if(near&&ft&&onFloor)showDismantle(tx,ty,'floor');else if(_isWall&&_wcheb<=2)showDismantle(_wx,_wy,'wall');else hideDismantle();if(_isWall&&_wcheb<=2)showPaintBtn(_wx,_wy,'wall');else if(near&&ft&&onFloor)showPaintBtn(tx,ty,'floor',ft);else hidePaintBtn()}
 else if(near2&&typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0){showDismantle(tx,ty,'horno');hidePaintBtn()}
 else if(near2&&typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0){showDismantle(tx,ty,'mesa');hidePaintBtn()}
 else if(near2&&typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0){showDismantle(tx,ty,'cocina');hidePaintBtn()}
 else if(near2&&typeof armarioAt==='function'&&armarioAt(tx,ty)>=0&&(invHas('martilloPiedra')||invHas('martillo'))){showDismantle(tx,ty,'armario');hidePaintBtn()}
 else if(near2&&typeof barrilAt==='function'&&barrilAt(tx,ty)>=0){showDismantle(tx,ty,'barril');hidePaintBtn()}
 else if(near2&&typeof bedAt==='function'&&bedAt(tx,ty)>=0){showDismantle(tx,ty,'bed');hidePaintBtn()}
 else if(_isWall&&_wcheb<=2){dismantleMouseOpts=true;showDismantle(_wx,_wy,'wall');showPaintBtn(_wx,_wy,'wall')} /* mi clic derecho en muro/puerta cercano muestra desmontar y pintar aunque no lleve el martillo equipado, igual que con el mando; reparar y la barrita van justo debajo */
 else if(near&&ft&&onFloor){dismantleMouseOpts=true;showDismantle(tx,ty,'floor');showPaintBtn(tx,ty,'floor',ft)}
 else{hideDismantle();hidePaintBtn()}
 /* Reparar muro deteriorado: icono junto a desmontar (2026-12-13) */
 if(_isWall&&_wcheb<=2&&typeof showRepairWallBtn==='function')showRepairWallBtn(_wx,_wy);
 else if(typeof hideRepairWallBtn==='function')hideRepairWallBtn();
 /* Barrita de estado del muro (2026-12-13): sale con los iconos al
    clic derecho en un muro cercano, también si está intacto (100%). */
 if(_isWall&&_wcheb<=2&&typeof showWallStateBar==='function')showWallStateBar(_wx,_wy);
 else if(typeof hideWallStateBar==='function')hideWallStateBar()}if(buildMode){buildMode=false}if(typeof doorMode!=='undefined')doorMode=false;if(typeof floorMode!=='undefined')floorMode=null;if(typeof bedMode!=='undefined')bedMode=false;/* La antorcha: el clic derecho en el canvas ya lo atiende
   torchRightClick (game.js). Este listener solo cubre el clic derecho
   sobre la INTERFAZ (ranuras, inventario), donde el mousedown del
   canvas no llega: ahí también se cancela el modo antorcha
    pero NO ninguna puesta.
   No hay icono pendiente (colocación directa 2026-12-11). Si el clic
   cayó justo sobre una puesta, torchRightClick ya lo atendió
   (torchRcHandled) y aquí no se toca el modo. */if(typeof mesaMode!=='undefined')mesaMode=false;if(typeof hornoMode!=='undefined')hornoMode=false;if(typeof cocinaMode!=='undefined')cocinaMode=false;if(typeof storageMode!=='undefined')storageMode=null;if(typeof fogataMode!=='undefined'){fogataMode=false;fogataFromInv=false}if(typeof banderaMode!=='undefined'){banderaMode=false;banderaFromInv=false}if(typeof trapoMode!=='undefined'&&!(typeof cleanTarget!=='undefined'&&cleanTarget))trapoMode=false;{const _rcH=typeof torchRcHandled!=='undefined'&&torchRcHandled;if(typeof torchRcHandled!=='undefined')torchRcHandled=false;if(!_rcH&&st==='play'&&typeof torchMode!=='undefined'&&torchMode)torchMode=false}if(dragId){dragId=null;dragFromType=null;hbGhostHide()}});
/* ---------- DESCARTAR OBJETOS ---------- */
let discardSlot=-1,discardQty=1,discardOpen=false,discardSource='hb',discardStage=1;
function discardItem(){if(discardSlot<0)return null;return discardSource==='inv'?inv[discardSlot]:hotbar[discardSlot]}
function discardMax(){const s=discardItem();return s?s.n:0}
function discardPlace(){const pop=$('discardPop');const host=discardSource==='inv'?$('invGrid'):$('hotbar');/* En el inventario filtrado los hijos no van por índice real:
   se busca la ranura por su dataset.inv (misma causa raíz que el
   selector); en la barra rápida el índice sí es el de la ranura. */
 const slotEl=discardSource==='inv'?(host&&[...host.children].find(el=>+el.dataset.inv===discardSlot)):host&&host.children[discardSlot];const w=$('wrap').getBoundingClientRect();const r=slotEl&&slotEl.getBoundingClientRect?slotEl.getBoundingClientRect():{left:w.left+w.width/2,top:w.top+w.height,width:0,height:0};const cx=r.left-w.left+r.width/2;const pw=pop.offsetWidth||0,ww=w.width||640;pop.style.left=Math.max(pw/2+4,Math.min(ww-pw/2-4,cx))+'px';pop.style.top=Math.max((pop.offsetHeight||0)+20,r.top-w.top-6)+'px' /* dejo aire arriba para que la X redonda no se corte */}
function openDiscard(i){const s=hotbar[i];if(!s)return;discardSource='hb';discardSlot=i;discardQty=1;discardStage=1;discardOpen=true;discardSel('ok');$('discardPopName').textContent=hbItem(s.id).n+(s.n>1?' x'+s.n:'');$('discardPopQty').textContent='1';$('discardPopQtyRow').style.display='flex';$('hbTip').hidden=true;const pop=$('discardPop');pop.hidden=false;discardPlace()}
function openDiscardInv(i){const s=inv[i];if(!s)return;discardSource='inv';discardSlot=i;discardQty=1;discardStage=1;discardOpen=true;discardSel('ok');$('discardPopName').textContent=hbItem(s.id).n+(s.n>1?' x'+s.n:'');$('discardPopQty').textContent='1';$('discardPopQtyRow').style.display='flex';$('invTip').hidden=true;const pop=$('discardPop');pop.hidden=false;discardPlace()}
function closeDiscard(){discardSlot=-1;discardStage=1;discardOpen=false;$('discardPop').hidden=true}
function discardQtySet(n){discardQty=Math.max(1,Math.min(discardMax(),n));$('discardPopQty').textContent=''+discardQty}
function discardConfirm(){const s=discardItem();if(!s){closeDiscard();return}/* Elijo la cantidad con las flechitas en el mismo cartel y descarto directo esa cantidad. */const id=s.id;if(discardSource==='inv'){s.n-=discardQty;if(s.n<=0)inv[discardSlot]=null;syncInv()}else{invRemove(id,discardQty)}closeDiscard();playAU('descartar');renderHotbar();if(invOpen)renderInventory()}
$('discardPopMinus').onclick=()=>discardQtySet(discardQty<=1?discardMax():discardQty-1);
$('discardPopPlus').onclick=()=>discardQtySet(discardQty+1);
$('discardPopOk').onclick=discardConfirm;
$('discardPopCancel').onclick=closeDiscard;
$('discardPopX').onclick=closeDiscard;
function discardSel(btn){$('discardPopOk').classList.toggle('sel',btn==='ok');$('discardPopCancel').classList.toggle('sel',btn==='cancel')}
$('discardPopOk').addEventListener('mouseenter',()=>discardSel('ok'));
$('discardPopCancel').addEventListener('mouseenter',()=>discardSel('cancel'));
$('discardPopOk').addEventListener('focus',()=>discardSel('ok'));
$('discardPopCancel').addEventListener('focus',()=>discardSel('cancel'));
/* En mi barra, casco, chaleco y pechera primero me preguntan si
   quiero equipar o descartar. Equipar reemplaza lo que lleve puesto
   y se refleja en mi sprite y en mi ventana de personaje. */
let hbEquipSlot=-1;
function hbEquipCtxEl(){let el=$('hbEquipCtx');if(el)return el;
 el=document.createElement('div');el.id='hbEquipCtx';el.hidden=true;
 el.innerHTML='<button type="button" id="hbEquipBtn">Equipar</button><button type="button" id="hbEquipDiscardBtn">Descartar</button>';
 $('wrap').appendChild(el);
 el.querySelector('#hbEquipBtn').onclick=()=>{const i=hbEquipSlot,s=hotbar[i];el.hidden=true;hbEquipSlot=-1;
  if(!s)return;equipFromInventory(s.id);renderHotbar();if(invOpen)renderInventory()};
 el.querySelector('#hbEquipDiscardBtn').onclick=()=>{const i=hbEquipSlot;el.hidden=true;hbEquipSlot=-1;if(i>=0)openDiscard(i)};
 return el}
function openHbEquipCtx(i,slotEl){const s=hotbar[i];if(!s)return false;
 const esEquipo=s.id==='arm'||(typeof esArmadura==='function'&&esArmadura(s.id));
 if(!esEquipo)return false;
 hbEquipSlot=i;$('hbTip').hidden=true;const el=hbEquipCtxEl();el.hidden=false;
 const w=$('wrap').getBoundingClientRect(),r=slotEl.getBoundingClientRect();
 el.style.left=Math.max(58,Math.min(w.width-58,r.left-w.left+r.width/2))+'px';
 el.style.top=(r.top-w.top-6)+'px';return true}
$('hotbar').addEventListener('contextmenu',e=>{e.preventDefault();if(dragId)return;const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot;if(openHbEquipCtx(i,s))return;openDiscard(i)});
addEventListener('mousedown',e=>{const _ec=$('hbEquipCtx');if(_ec&&!_ec.hidden&&!_ec.contains(e.target)){_ec.hidden=true;hbEquipSlot=-1}if(discardOpen){const pop=$('discardPop');if(pop.contains&&!pop.contains(e.target))closeDiscard()}if(invOpen){const ctx=$('invCtx');if(ctx&&!ctx.hidden&&!ctx.contains(e.target))ctx.hidden=true}});
