/* ui/inventory-ui.js — Inventario, barra rápida, descarte y pestaña Personaje.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- INVENTARIO 4x4 + MANOS + BARRA RÁPIDA ---------- */
/* El inventario guarda los objetos (16 ranuras). La barra inferior solo
   guarda accesos rápidos: las ranuras 1 y 2 son las manos (solo armas y
   herramientas como la linterna) y las 3-6 son accesos a consumibles.
   El puño ya no vive en la barra: sin arma equipada se golpea igual. */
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
const isToolId=id=>id==='lamp'||id==='axe'||id==='martillo'||id==='martilloPiedra'||id==='hachaPiedra'||id==='hachaHierro'||id==='hachaAcero'||id==='picoCobre'||id==='picoHierro'||id==='antorcha'||id==='picoPiedra'||id==='picoPlata'||id==='picoAcero'||id==='picoOro'||id==='picoCristal'||id==='granada'||id==='dinamita'||id==='mechero';
const isHandId=id=>isWeaponId(id)||isToolId(id)||isMeleeId(id);
const hbStackable=id=>(typeof COCINA_IDS!=='undefined'&&COCINA_IDS.includes(id))||id==='med'||id==='med2'||id==='coffee'||id==='log'||id==='tablon'||id==='piedra'||id==='menaCobre'||id==='menaHierro'||id==='puerta'||id==='muro'||(typeof WALL_ITEM_MAT!=='undefined'&&(WALL_ITEM_MAT[id]||DOOR_ITEM_MAT[id]))||id==='manzana'||id==='pera'||id==='naranja'||id==='limon'||id==='mango'||id==='cereza'||id==='coco'||id==='platano'||id==='frutaLunar'||id==='arena'||id==='cemento'||id==='bloqueMarmol'||id==='bloqueArcilla'||id==='baldosaMadera'||id==='baldosaCemento'||id==='baldosaMarmol'||id==='baldosaCeramica'||id==='yesca'||id==='resina'||id==='carbon'||id==='menaPlata'||id==='menaAcero'||id==='menaOro'||id==='cristalCuarzo'||id==='obsidiana'||id==='diamante'||id==='fibra'||id==='tela'||id==='antorcha'||id==='cama'||id==='balasPistola'||id==='cartuchosEscopeta'||id==='balasSubfusil'||id==='balasRifle'||id==='balasRevolver'||id==='balasCaza'||id==='balasLMG'||id==='bengala'||id==='cartuchosRecortada'||id==='combustible'||id==='cohete'||id==='flechas'||id==='ceramica'||id==='lavabo'||id==='mesaTrabajo'||id==='ladrillo'||id==='muroPiedra'||id==='muroLadrillo'||id==='muroHierro'||id==='puertaPiedra'||id==='puertaLadrillo'||id==='puertaHierro'||id==='granada'||id==='key'||id==='dinamita'||id==='llaveBunker'||id==='tarjetaAcceso'||id==='fogata'||id==='paloMadera'||id==='barraHierro'||id==='barraAcero'||id==='barraCobre'||id==='barraPlata'||id==='barraOro'||id==='barraCristal'||id==='barraObsidiana'||id==='hornoPiedra'||id==='banderaBase'||id==='caja'||id==='cofre'||id==='antiRads'||id==='trapo'||id==='trapo_sucio';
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
const hbItem=id=>{if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id])return COCINA_ITEMS[id];const wi=hbWi(id);if(wi>=0){if(wi===4)return{n:'PUÑO',d:'Cuerpo a cuerpo · Daño 12 · Sin munición'};return{n:WP[wi].n,d:WP[wi].kind==='flame'?'Daño 12 · Depósito '+(P?effMag(wi):WP[wi].mag)+' · Combustible':'Daño '+Math.round(P?effDmg(wi):WP[wi].dmg)+' · Cargador '+(P?effMag(wi):WP[wi].mag),hands:WP[wi].hands===2?'Dos manos':'Una mano'}};if(id==='axe')return{n:'HACHA',d:'Permite talar árboles o herir a un enemigo · Daño 18'};
if(id==='machete')return{n:'MACHETE',d:'Cuerpo a cuerpo · Daño 30 · Puede mutilar',hands:'Una mano'};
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
 if(id==='llaveBunker')return{n:'LLAVE DE LA CERCA',d:'Abre la puerta de metal de la cerca al norte del búnker militar.'};
 if(id==='tarjetaAcceso')return{n:'TARJETA DE ACCESO',d:'Abre la armería del búnker militar.'};
 if(id==='antiRads')return{n:'ANTI-RADS',d:'Reduce el nivel de radiación en 80 puntos'};
 if(id==='granada')return{n:'GRANADA VERDE',d:'Equípala en una mano · Clic para apuntar y luego disparar.'};
 if(id==='balasPistola')return{n:'BALAS DE PISTOLA',d:'Munición para la pistola'};
 if(id==='cartuchosEscopeta')return{n:'CARTUCHOS DE ESCOPETA',d:'Munición para la escopeta'};
 if(id==='balasSubfusil')return{n:'BALAS DE SUBFUSIL',d:'Munición para el subfusil'};
 if(id==='balasRifle')return{n:'BALAS DE RIFLE',d:'Munición para el rifle'};
 if(id==='trapo')return{n:'TRAPO',d:'Permite remover y limpiar sangre o desperdicios.'};
 if(id==='trapo_sucio')return{n:'TRAPO SUCIO',d:'Debes lavarlo para poder volver a usarlo.'};
 if(id==='ceramica')return{n:'CERÁMICA',d:'Material de fabricación'};
 if(id==='lavabo')return{n:'LAVABO',d:'Para lavar objetos o tomar agua'};
 if(id==='fogata')return{n:'FOGATA PREFABRICADA',d:'Cocina alimentos o ilumina el entorno'};
 if(id==='mesaTrabajo')return{n:'MESA DE TRABAJO',d:'Mesa de trabajo básica · Clic en la barra para colocarla en tu base.'};
 if(id==='manzana')return{n:'MANZANA',d:'Fruta de árbol frutal · '+fruitFx('manzana')};
 if(id==='pera')return{n:'PERA',d:'Fruta de árbol frutal · '+fruitFx('pera')};
 if(id==='naranja')return{n:'NARANJA',d:'Fruta de árbol frutal · '+fruitFx('naranja')};
 if(id==='limon')return{n:'LIMÓN',d:'Fruta de árbol frutal · '+fruitFx('limon')};
 if(id==='mango')return{n:'MANGO',d:'Fruta de árbol frutal · '+fruitFx('mango')};
 if(id==='cereza')return{n:'CEREZA',d:'Fruta de árbol frutal · '+fruitFx('cereza')};
 if(id==='coco')return{n:'COCO',d:'De las palmeras · '+fruitFx('coco')};
 if(id==='platano')return{n:'PLÁTANO',d:'De las plataneras · '+fruitFx('platano')};
 if(id==='frutaLunar')return{n:'FRUTA LUNAR',d:'Fruta rara de árbol frutal · '+fruitFx('frutaLunar')};if(id==='arena')return{n:'ARENA',d:'Material de fabricación'};if(id==='cemento')return{n:'CEMENTO AGLUTINANTE',d:'Material de fabricación'};if(id==='bloqueMarmol')return{n:'BLOQUE DE MÁRMOL',d:'Material de fabricación'};if(id==='bloqueArcilla')return{n:'BLOQUE DE ARCILLA',d:'Material de fabricación'};if(id==='baldosaMadera')return{n:'BALDOSA DE MADERA',d:'Piso de madera · Clic en la barra y en el suelo'};if(id==='baldosaCemento')return{n:'BALDOSA DE CEMENTO',d:'Piso de cemento · Clic en la barra y en el suelo'};if(id==='baldosaMarmol')return{n:'BALDOSA DE MÁRMOL',d:'Piso de mármol · Clic en la barra y en el suelo'};if(id==='baldosaCeramica')return{n:'BALDOSA DE CERÁMICA',d:'Piso de cerámica · Clic en la barra y en el suelo'};if(id==='resina')return{n:'RESINA',d:'Material para fabricar antorchas'};if(id==='yesca')return{n:'YESCA',d:'Material para fabricar antorchas'};if(id==='antorcha')return{n:'ANTORCHA',d:'ilumina en tu mano o colócala en una pared'};if(id==='carbon')return{n:'CARBÓN',d:'Combustible para producir lingotes.'};if(id==='menaPlata')return{n:'MENA DE PLATA',d:'Material de fabricación · Mina de plata'};if(id==='menaAcero')return{n:'MENA DE ACERO',d:'Material de fabricación'};if(id==='menaOro')return{n:'MENA DE ORO',d:'Material valioso'};if(id==='cristalCuarzo')return{n:'CRISTAL DE CUARZO',d:'Cristal raro'};if(id==='obsidiana')return{n:'OBSIDIÁNA',d:'Roca negra muy rara'};if(id==='diamante')return{n:'DIAMANTE',d:'Gema legendaria'};if(id==='picoPiedra')return{n:'PICO DE PIEDRA',d:'Extrae mineral de cobre'};if(id==='picoPlata')return{n:'PICO DE PLATA',d:'Extrae también hierro y acero'};if(id==='picoAcero')return{n:'PICO DE ACERO',d:'Extrae también plata y oro'};if(id==='picoOro')return{n:'PICO DE ORO',d:'Extrae también acero y cristal'};if(id==='picoCristal')return{n:'PICO DE CRISTAL',d:'Extrae cualquier mineral menos diamante'};if(id==='fibra')return{n:'FIBRA',d:'De plantitas y arbustos · Para hacer tela'};if(id==='tela')return{n:'ROLLO DE TELA',d:'Tejida con fibra · Para fabricar la cama'};if(id==='cama')return{n:'CAMA',d:'Para descansar y pasar el tiempo.'};if(id==='hachaPiedra')return{n:'HACHA DE PIEDRA',d:'Tala árboles pero muy débil en combate'};if(id==='hachaHierro')return{n:'HACHA DE HIERRO',d:'Tala árboles. Buena en combate.'};if(id==='hachaAcero')return{n:'HACHA DE ACERO',d:'Tala árboles y muy eficaz en combate.'};if(id==='banderaBase')return{n:'BANDERA DE BASE',d:'Permite establecer un punto de referencia para tu base.'};if(id==='paloMadera')return{n:'PALO DE MADERA',d:'Material de fabricación'};if(id==='barraHierro')return{n:'BARRA DE HIERRO',d:'Material de fabricación'};if(id==='barraAcero')return{n:'BARRA DE ACERO',d:'Material de fabricación'};if(id==='hornoPiedra')return{n:'HORNO DE PIEDRA',d:'Funde minerales de todo tipo. Requiere carbón.'};if(id==='caja')return{n:'CAJA',d:'Guarda tus objetos · 3×3 ranuras'};if(id==='cofre')return{n:'COFRE',d:'Guarda tus objetos · 4×4 ranuras'};if(id==='barraCobre')return{n:'BARRA DE COBRE',d:'Material de fabricación'};if(id==='barraPlata')return{n:'BARRA DE PLATA',d:'Material de fabricación'};if(id==='barraOro')return{n:'BARRA DE ORO',d:'Material de fabricación'};if(id==='barraCristal')return{n:'BARRA DE CRISTAL',d:'Material de fabricación'};if(id==='barraObsidiana')return{n:'BARRA DE OBSIDIANA',d:'Material de fabricación'};if(id==='picoCobre')return{n:'PICO DE COBRE',d:'Extrae mineral de hierro y cobre'};if(id==='picoHierro')return{n:'PICO DE HIERRO',d:'Extrae cobre, hierro y plata'};return SHOP.find(s=>s.id===id)};
function invCount(id){let n=0;for(const s of inv)if(s&&s.id===id)n+=s.n;return n}
function invHas(id){return invCount(id)>0}
const INV_IDS=['pistol','esc','smg','rif','med','med2','coffee','lamp','boots','arm','axe','log','tablon','piedra','menaCobre','menaHierro','martilloPiedra','martillo','hachaPiedra','cuchilloPiedra','picoCobre','picoHierro','puerta','muro','manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','arena','cemento','bloqueMarmol','bloqueArcilla','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','yesca','resina','antorcha','carbon','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','picoPiedra','picoPlata','picoAcero','picoOro','picoCristal','fibra','tela','cama','balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','trapo','trapo_sucio','ceramica','lavabo','mesaTrabajo','ladrillo','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro','granada','key','dinamita','mechero','llaveBunker','tarjetaAcceso','machete','bate','hachaCombate','katana','cuchilloCaza','revolver','fusilCaza','ametralladora','bengalas','recortada','lanzallamas','lanzacohetes','ballesta','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas','fogata','paloMadera','barraHierro','barraAcero','hachaHierro','hachaAcero','hornoPiedra','banderaBase','caja','cofre','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana','antiRads',...COCINA_IDS];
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
function invRemove(id,n){let left=n;for(let i=INV_N-1;i>=0&&left>0;i--){const s=inv[i];if(s&&s.id===id){const take=Math.min(s.n,left);s.n-=take;left-=take;if(s.n<=0)inv[i]=null}}syncInv();return n-left}
function syncInv(){
 /* Partidas viejas con trapos sueltos en varias ranuras: se juntan en
    una sola pila (se conserva el u mas gastado, el trapo en uso). */
 for(const _tid of['trapo','trapo_sucio']){let _first=-1;for(let i=0;i<inv.length;i++){const s=inv[i];if(!s||s.id!==_tid)continue;if(_first<0){_first=i;if(_tid==='trapo'&&s.u===undefined)s.u=3}else{inv[_first].n+=s.n;if(_tid==='trapo')inv[_first].u=Math.min(inv[_first].u===undefined?3:inv[_first].u,s.u===undefined?3:s.u);inv[i]=null}}}
 if(P){if(!P.keys)P.keys={};P.keys.llave_cobre=invCount('key')} /* llave visible en inventario = contador que abre cofres (2026-12-10) */
 if(!invHas('arm'))eqArmor=false;if(!invHas('boots'))eqBoots=false;
 if(P){for(let wi=0;wi<WP.length;wi++)P.own[wi]=invHas(HBW[wi])?1:0;P.own[4]=1;P.arm=eqArmor?1:0;P.boots=eqBoots?1:0}
 for(let i=0;i<HB_N;i++){const s=hotbar[i];if(!s)continue;if(invCount(s.id)<=0){hotbar[i]=null;continue}if(i<2&&!isHandId(s.id)){hotbar[i]=null;continue}if(i>=2&&isHandId(s.id)){hotbar[i]=null;continue} /* antorcha solo en manos  */s.n=hbStackable(s.id)?invCount(s.id):1}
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
}
function syncWeapon(){if(!P)return;if(P.mag&&P.mag[11]>1)P.mag[11]=1; /* lanzacohetes: cargador 1 también en partidas viejas con mejora */const h=hotbar[activeHand];const wi=h&&isWeaponId(h.id)?hbWi(h.id):4;if(P.wi!==wi){P.mag[P.wi]=P.ammo;P.wi=wi;P.ammo=wi===4?0:P.mag[wi];P.rl=0;P.rlEndT=0}if(P.wi===11&&P.ammo>1)P.ammo=1}
function hbCanAdd(id){return invCanAdd(id)}
function hbAdd(id){const ok=invAdd(id);return ok}
function equipToHand(id,hand){if(!isHandId(id)||!invHas(id))return false;const other=1-hand;if(hotbar[other]&&hotbar[other].id===id)hotbar[other]=null;
 /* Mientras un arma de dos manos ocupa las manos, equipar cualquier
    otra cosa en CUALQUIERA de las dos queda bloqueado (aunque la ranura
    destino sea la del arma: las dos ranuras SON el arma). El cambio de
    arma se hace desequipando o arrastrando encima (dropOnQuick). */
 if(hotbar[other]&&(needsBothHands(id)||needsBothHands(hotbar[other].id))){sErr();toast('NECESITAS LAS DOS MANOS LIBRES');return false}
 hotbar[hand]={id,n:1};if(needsBothHands(id))hotbar[other]={id,n:1}; /* dos manos: el icono va en ambas ranuras */
 activeHand=hand;sel=hand;syncInv();if(typeof sEquip==='function')sEquip();return true}
function equipHandAuto(id){let hand=activeHand;if(hotbar[hand]&&hotbar[hand].id!==id&&!hotbar[1-hand])hand=1-hand;return equipToHand(id,hand)}
function isEquipableId(id){return isHandId(id)||id==='arm'||id==='boots'||hbStackable(id)||id==='trapo'||id==='trapo_sucio'}
function equipQuickAuto(id){if(id==='antorcha'||isHandId(id))return false;if((!hbStackable(id)&&id!=='trapo'&&id!=='trapo_sucio')||!invHas(id))return false;let slot=hotbar.findIndex((s,i)=>i>=2&&s&&s.id===id);if(slot<0)slot=hotbar.findIndex((s,i)=>i>=2&&!s);if(slot<0){sErr();toast('Barra rápida llena');return false}hotbar[slot]={id,n:invCount(id)};if(id==='trapo'||id==='trapo_sucio'){const ii=inv.findIndex(s=>s&&s.id===id);if(ii>=0)hotbar[slot].invIdx=ii}sel=slot;syncInv();return true}
function isEquippedId(id){return hotbar.some(s=>s&&s.id===id)||(id==='arm'&&eqArmor)||(id==='boots'&&eqBoots)}
function unequipId(id,slot){let changed=false;if(typeof slot==='number'){if(hotbar[slot]&&hotbar[slot].id===id){hotbar[slot]=null;changed=true;if(slot<2&&needsBothHands(id)){hotbar[1-slot]=null;changed=true} /* dos manos: se vacían ambas */}}else{for(let i=0;i<HB_N;i++)if(hotbar[i]&&hotbar[i].id===id){hotbar[i]=null;changed=true}if(id==='arm'&&eqArmor){eqArmor=false;changed=true}if(id==='boots'&&eqBoots){eqBoots=false;changed=true}}if(changed){syncInv();toast('Desequipado')}return changed}
function equipFromInventory(id){if(!invHas(id)||!isEquipableId(id))return false;if(isHandId(id)){const ok=equipHandAuto(id);if(ok)toast(hbItem(id).n+' equipada');return ok}if(id==='arm'){eqArmor=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Chaleco equipado');return true}if(id==='boots'){eqBoots=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Calzado equipado');return true}if(hbStackable(id)||id==='trapo'||id==='trapo_sucio'){const ok=equipQuickAuto(id);if(ok)toast(hbItem(id).n+' en la barra rápida');return ok}return false}
function hbSelect(i,fromClick){if(i<0||i>=HB_N)return;sel=i;const id=hotbar[i]&&hotbar[i].id;if(typeof constructMode!=='undefined'&&constructMode&&fromClick&&id&&(id==='antorcha'||id==='cama'||id==='trapo'||id==='lavabo'||id==='mesaTrabajo'||id==='hornoPiedra'||id==='cocina'||id==='caja'||id==='cofre'||id==='puerta'||id==='muro'||(typeof FLOOR_TILE!=='undefined'&&FLOOR_TILE[id])))exitConstructMode();
 /* Los objetos colocables solo se pegan al cursor con clic en su ranura;
    la ruedita y las teclas solo navegan y apagan el modo de colocación. */
 if(typeof torchMode!=='undefined'){if(fromClick&&id==='antorcha'){torchMode=true;torchSlot=i;buildMode=false;doorMode=false;if(typeof floorMode!=='undefined')floorMode=null;if(typeof bedMode!=='undefined')bedMode=false}else torchMode=false}
 if(typeof FLOOR_TILE!=='undefined'&&fromClick&&id&&FLOOR_TILE[id]){floorMode=id;floorLatch=true;floorRot=0;buildMode=false;doorMode=false}else if(typeof floorMode!=='undefined')floorMode=null;
 if(typeof bedMode!=='undefined'){if(fromClick&&id==='cama'){bedMode=true;bedSlot=i;buildMode=false;doorMode=false}else bedMode=false}
 if(typeof trapoMode!=='undefined'){if(fromClick&&id==='trapo'){trapoMode=true;buildMode=false;doorMode=false}else trapoMode=false}
 if(typeof lavaboMode!=='undefined'){if(fromClick&&id==='lavabo'){lavaboMode=true;lavaboSlot=i;buildMode=false;doorMode=false}else lavaboMode=false}
 if(typeof mesaMode!=='undefined'){if(fromClick&&id==='mesaTrabajo'){mesaMode=true;mesaSlot=i;buildMode=false;doorMode=false}else mesaMode=false}
 if(typeof hornoMode!=='undefined'){if(fromClick&&id==='hornoPiedra'){hornoMode=true;hornoSlot=i;buildMode=false;doorMode=false}else hornoMode=false}
 if(typeof cocinaMode!=='undefined'){if(fromClick&&id==='cocina'){cocinaMode=true;cocinaSlot=i;buildMode=false;doorMode=false}else cocinaMode=false}
 if(typeof storageMode!=='undefined'){if(fromClick&&(id==='caja'||id==='cofre')){storageMode=id;storageSlot=i;storageLatch=true;buildMode=false;doorMode=false}else storageMode=null}
 if(typeof banderaMode!=='undefined'){if(fromClick&&id==='banderaBase'&&i>=2){banderaMode=true;banderaSlot=i;banderaFromInv=false;banderaLatch=true;buildMode=false;doorMode=false}else if(!banderaFromInv)banderaMode=false}
 if(typeof fogataMode!=='undefined'){if(fromClick&&id==='fogata'){fogataMode=true;fogataSlot=i;fogataFromInv=false;fogataLatch=true;buildMode=false;doorMode=false}else if(!fogataFromInv)fogataMode=false}
 if(fromClick&&id==='trapo_sucio'&&typeof showSign==='function')showSign('Trapo ensangrentado, debes lavarlo',P.x,P.y-44);
 if(i<2){if(i!==activeHand&&typeof grenadeAim!=='undefined')grenadeAim=false;activeHand=i;syncWeapon()}
 if(gameMode==='supervivencia'){if(fromClick&&id&&typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[id]){if(typeof constructMode!=='undefined'&&!constructMode&&typeof enterConstructMode==='function')enterConstructMode();buildItem=id;buildMode=true;if(typeof grenadeAim!=='undefined')grenadeAim=false}else buildMode=false}
 if(fromClick&&id&&typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[id]){if(typeof constructMode!=='undefined'&&!constructMode&&typeof enterConstructMode==='function')enterConstructMode();doorItem=id;doorMode=true;doorLatch=true;buildMode=false;if(typeof grenadeAim!=='undefined')grenadeAim=false}else if(typeof doorMode!=='undefined')doorMode=false;
 renderHotbar()}
function hbSlotOfWeapon(wi){return hotbar.findIndex(s=>s&&s.id===HBW[wi])}
try{$('hotbar').addEventListener('wheel',e=>{if(st!=='play')return;e.preventDefault();hbSelect((sel+(e.deltaY>0?1:-1)+HB_N)%HB_N)},{passive:false})}catch(e){}
function useItem(id){
 if(isWeaponId(id)||isToolId(id)){if(equipHandAuto(id))toast(hbItem(id).n+(id==='lamp'?' equipada':' equipada'));return}
 if(id==='med'||id==='med2'){
  if(invCount(id)<=0)return;
  if(P.hp>=100&&!(id==='med2'&&(P.rad||0)>0)){sErr();toast('Salud al máximo');return}
  if(id==='med')P.hp=Math.min(100,P.hp+30);else{P.hp=100;P.rad=0;P.radMax=0} /* el mejor botiquín deja la radiación en cero */
  invRemove(id,1);P.useT=.5;P.useKind='med';toast(hbItem(id).n+' usado');sRel();return}
 if(id==='antiRads'){
  if(invCount(id)<=0)return;
  if((P.rad||0)<=1){sErr();toast('No tienes nivel de radiación');return}
  P.rad=Math.max(0,P.rad-80); /* resta 80 puntos, no un porcentaje */
  if(P.rad<50)P.radMax=Math.min(P.radMax||0,49); /* bajo 50 deja de dañar y puede bajar sola */
  invRemove(id,1);P.useT=.5;P.useKind='med';toast('ANTI-RADS usado');sRel();return}
 if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id]&&COCINA_ITEMS[id].poison){if(invCount(id)<=0)return;invRemove(id,1);P.useT=.5;P.useKind='pick';toast(hbItem(id).n+' comido');if(typeof poisonPlayer==='function')poisonPlayer();sPickup(id);return}
 if(typeof COCINA_ITEMS!=='undefined'&&COCINA_ITEMS[id]&&(COCINA_ITEMS[id].hunger||COCINA_ITEMS[id].raw)){if(invCount(id)<=0)return;const _hv=COCINA_ITEMS[id].hunger||COCINA_ITEMS[id].raw;if(gameMode==='supervivencia'&&(P.hunger===undefined?100:P.hunger)>=100){sErr();showSign('HAMBRE AL MÁXIMO',P.x,P.y-44,2600);return}if(gameMode==='oleadas')P.hp=Math.min(100,P.hp+Math.round(_hv/2));else P.hunger=Math.min(100,(P.hunger===undefined?100:P.hunger)+_hv);invRemove(id,1);P.useT=.4;P.useKind='med';toast(COCINA_ITEMS[id].n+' comido');sRel();return}
 if(FRUIT_EAT[id]){if(invCount(id)<=0)return;if(gameMode==='supervivencia'&&P.hp>=100&&(P.hunger===undefined?100:P.hunger)>=100){sErr();showSign('SALUD Y HAMBRE AL MÁXIMO',P.x,P.y-44,2600);return} /* solo bloquea con salud Y hambre al 100%: con hambre llena igual cura (2026-12-13) */const fe=FRUIT_EAT[id];if(gameMode==='oleadas')P.hp=Math.min(100,P.hp+fe[0]);else{P.hunger=Math.min(100,(P.hunger===undefined?100:P.hunger)+fe[0]);P.hp=Math.min(100,P.hp+fe[1])}invRemove(id,1);P.useT=.4;P.useKind='med';toast(hbItem(id).n+' comida');sRel();return}
 if(id==='coffee'){
  if(invCount(id)<=0)return;
  if(P.st>=100){sErr();toast('Estamina al máximo');return}
  P.st=100;invRemove(id,1);P.useT=.5;P.useKind='pick';toast('Termo de café usado');sRel();return}
 if(id==='banderaBase'){if(typeof closeInventory==='function')closeInventory();banderaMode=true;banderaFromInv=true;banderaLatch=true;toast('Clic en un lugar libre para colocar la bandera');return}
 if(id==='fogata'){if(typeof closeInventory==='function')closeInventory();fogataMode=true;fogataFromInv=true;fogataLatch=true;toast('Clic en tierra o hierba para colocar la fogata');return}
 if(id==='arm'){eqArmor=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Chaleco equipado');return}
 if(id==='boots'){eqBoots=true;syncInv();if(typeof sEquip==='function')sEquip();toast('Calzado equipado');return}
}
function hbUse(i){const _hid=hotbar[i]&&hotbar[i].id;if(_hid&&typeof WALL_ITEM_MAT!=='undefined'&&WALL_ITEM_MAT[_hid]){toggleBuildMode(_hid);return}if(_hid&&typeof DOOR_ITEM_MAT!=='undefined'&&DOOR_ITEM_MAT[_hid]){sel=i;toggleDoorMode(_hid);renderHotbar();return}if(i<2){if(hotbar[i]&&hotbar[i].id==='lamp'&&P){P.lampOn=P.lampOn===0?1:0;playAU('flashlight');hbSelect(i,true);return}if(hotbar[i]&&hotbar[i].id==='antorcha'&&P&&typeof tryLightTorch==='function'){tryLightTorch();hbSelect(i,true);renderHotbar();return}if(hotbar[i]&&hotbar[i].id==='mechero'&&P){P.mecheroOn=P.mecheroOn?0:1;if(P.mecheroOn)playAU('mechero');hbSelect(i,true);renderHotbar();return}hbSelect(i,true);return}const s=hotbar[i];if(!s)return;if(s.id==='antorcha'||s.id==='cama'||s.id==='trapo'||s.id==='lavabo'||s.id==='mesaTrabajo'||s.id==='hornoPiedra'||s.id==='cocina'||s.id==='caja'||s.id==='cofre'||s.id==='banderaBase'||(typeof FLOOR_TILE!=='undefined'&&FLOOR_TILE[s.id])){hbSelect(i,true);return}sel=i;useItem(s.id);renderHotbar()}
function renderHotbar(){const hb=$('hotbar');if(!hb)return;hb.innerHTML='';hotbar.forEach((s,i)=>{const d=document.createElement('div');d.className='slot'+(i<2?' hand':'')+(i===activeHand&&i<2?' active-hand':'')+(s?'':' empty')+(i===sel?' sel':'');d.dataset.slot=i;const ar=document.createElement('div');ar.className='sel-arrow';d.appendChild(ar);const nm=document.createElement('span');nm.className='slot-num';nm.textContent=String(i+1);d.appendChild(nm);if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);if(s.id==='lamp'&&P&&P.lampOn===0&&typeof drawItemArt==='function'&&drawItemArt(cv,'lampOff',false)){}else if(s.id==='mechero'&&!(P&&P.mecheroOn))drawShopIcon(cv,'mecheroOff');else drawShopIcon(cv,s.id);if(s.n>1){const ct=document.createElement('span');ct.className='hb-count';ct.textContent='x'+s.n;d.appendChild(ct)}}hb.appendChild(d)})}
function handTip(i){return i===0?'MANO IZQ: Disponible para equipar':'MANO DER: Disponible para equipar'}
$('hotbar').addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot,sl=hotbar[i];const tip=$('hbTip');if(discardOpen){tip.hidden=true;return}if(sl){const it=hbItem(sl.id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+(sl.n>1?' x'+sl.n:'')+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');tip.hidden=false}else if(i<2){tip.innerHTML='<span class="hb-tip-title"><b>'+handTip(i)+'</b></span>';tip.hidden=false}else tip.hidden=true});
$('hotbar').addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.slot'):null;if(to!==s)$('hbTip').hidden=true});
/* ---------- PANEL DE INVENTARIO ---------- */
let invOpen=false,invPrevSt='play',invHover=-1,invSel=-1,invCtxIdx=-1;
function drawTabIcon(cv,tab){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,64);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 /* Iconos laterales elegidos de la hoja de alternativas: mochila verde
    militar, martillo y llave cruzados, estrella dorada y barras
    ascendentes, incrustados en iconos_tabs.js. La carita de personaje
    la recorto en vivo de mi retrato grande, tal como cree el personaje
    (sexo, piel, pelo, ojos, barba, gafas y ropa), no un fijo generico. */
 if(tab==='personaje'&&typeof drawBigCharTo==='function'&&typeof myChar!=='undefined'&&myChar){const tmp=document.createElement('canvas');tmp.width=360;tmp.height=540;drawBigCharTo(tmp,myChar);c.imageSmoothingEnabled=true;c.drawImage(tmp,92,0,176,176,1,1,62,62);return}
 const tabImg=(typeof TAB_ICON_IMG!=='undefined')?TAB_ICON_IMG[{inventario:'mochila',crafting:'fabricacion',coleccionables:'estrella',estadisticas:'estadisticas'}[tab]]:null;
 if(tabImg&&tabImg.complete&&tabImg.naturalWidth){c.imageSmoothingEnabled=true;c.drawImage(tabImg,3,3,58,58);return}
 if(tab==='personaje'){R(22,7,20,19,PALETTE.skin);R(22,7,20,6,PALETTE.brown700);R(22,7,6,19,PALETTE.skin);R(27,16,3,3,PALETTE.brown900);R(35,16,3,3,PALETTE.brown900);R(29,22,6,2,PALETTE.brown300);R(14,28,36,22,PALETTE.steelDark);R(14,28,11,22,PALETTE.steel);R(40,28,10,22,PALETTE.steelDark);R(14,48,36,4,PALETTE.brown700);R(17,52,12,9,PALETTE.steelDark);R(35,52,12,9,PALETTE.steelDark);R(8,29,6,16,PALETTE.skin);R(50,29,6,16,PALETTE.skin)}
 else if(tab==='inventario'){R(18,18,28,38,PALETTE.brown300);R(20,20,24,34,PALETTE.goldDark);R(20,20,24,7,PALETTE.staminaGold);R(26,10,12,8,PALETTE.brown300);R(28,12,8,3,PALETTE.staminaGold);R(25,34,14,14,PALETTE.staminaGold);R(25,34,14,3,PALETTE.gold);R(29,40,6,4,PALETTE.brown300);R(13,26,5,20,PALETTE.brown300);R(46,26,5,20,PALETTE.brown300);R(20,52,24,4,PALETTE.brown300)}
 else if(tab==='estadisticas'){R(10,44,10,12,PALETTE.brown300);R(24,32,10,24,PALETTE.staminaGold);R(38,20,10,36,PALETTE.gold);R(8,56,48,3,PALETTE.brown500);R(24,32,10,4,PALETTE.gold);R(38,20,10,4,PALETTE.goldLight)}
 else if(tab==='coleccionables'){c.fillStyle=PALETTE.staminaGold;c.beginPath();c.moveTo(32,6);c.lineTo(39,24);c.lineTo(58,25);c.lineTo(43,37);c.lineTo(48,56);c.lineTo(32,45);c.lineTo(16,56);c.lineTo(21,37);c.lineTo(6,25);c.lineTo(25,24);c.closePath();c.fill();c.fillStyle=PALETTE.gold;c.beginPath();c.moveTo(32,12);c.lineTo(37,25);c.lineTo(50,26);c.lineTo(40,34);c.lineTo(43,47);c.lineTo(32,39);c.lineTo(21,47);c.lineTo(24,34);c.lineTo(14,26);c.lineTo(27,25);c.closePath();c.fill();R(29,18,5,5,PALETTE.goldLight)}
 else{c.save();c.translate(32,32);c.rotate(-.7);R(-22,-20,30,11,PALETTE.disabled);R(-22,-20,30,3,PALETTE.parchment);R(-22,-12,6,6,PALETTE.metal);R(-3,-9,7,34,PALETTE.brown500);R(-3,-9,3,34,PALETTE.skinDark);c.restore();R(34,42,22,6,PALETTE.metal);R(38,48,14,4,PALETTE.steelDark);R(40,52,10,4,PALETTE.brown700)}}
let invCat='all';
const INV_CATS={armas:id=>isWeaponId(id)||isMeleeId(id)||id==='granada'||id==='dinamita'||id==='ammo'||['balasPistola','cartuchosEscopeta','balasSubfusil','balasRifle','balasRevolver','balasCaza','balasLMG','bengala','cartuchosRecortada','combustible','cohete','flechas'].includes(id),comida:id=>(typeof COCINA_FOOD_IDS!=='undefined'&&COCINA_FOOD_IDS.includes(id))||['manzana','pera','naranja','limon','mango','cereza','coco','platano','frutaLunar','coffee'].includes(id),materiales:id=>['log','tablon','piedra','menaCobre','menaHierro','arena','cemento','bloqueMarmol','bloqueArcilla','muro','puerta','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica','fibra','tela','yesca','resina','carbon','menaPlata','menaAcero','menaOro','cristalCuarzo','obsidiana','diamante','ceramica','ladrillo','paloMadera','barraHierro','barraAcero','barraCobre','barraPlata','barraOro','barraCristal','barraObsidiana','muroPiedra','muroLadrillo','muroHierro','puertaPiedra','puertaLadrillo','puertaHierro'].includes(id),equipo:id=>['antiRads','arm','boots','lamp','axe','hachaPiedra','hachaHierro','hachaAcero','martilloPiedra','martillo','picoCobre','picoHierro','picoPiedra','picoPlata','picoAcero','picoOro','picoCristal','antorcha','mechero','llaveBunker','tarjetaAcceso','key','cama','trapo','trapo_sucio','lavabo','mesaTrabajo','hornoPiedra','cocina','banderaBase','caja','cofre'].includes(id)};
function invCatOf(id){for(const k in INV_CATS)if(INV_CATS[k](id))return k;return 'varios'}
function renderInventory(){
 const g=$('invGrid');if(!g)return;g.innerHTML='';
 const list=invCat==='all'?inv.map((s,i)=>[s,i]):inv.map((s,i)=>[s,i]).filter(([s])=>s&&invCatOf(s.id)===invCat);
 list.forEach(([s,i])=>{const d=document.createElement('div');d.className='inv-slot'+(s?'':' empty')+(i===invHover?' hover':'');d.dataset.inv=i;if(s){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,s.id);if(s.n>1){const ct=document.createElement('span');ct.className='inv-count';ct.textContent='x'+s.n;d.appendChild(ct)}}g.appendChild(d)});
 for(let k=list.length;k<INV_N;k++){const d=document.createElement('div');d.className='inv-slot empty';d.dataset.inv=-1;g.appendChild(d)}
 updateInvPreview();if(invTab==='personaje')renderChar();
}
function updateInvPreview(){const pv=$('invPreviewCv');if(!pv)return;const c=pv.getContext('2d');const W=pv.width,H=pv.height;c.clearRect(0,0,W,H);const s=invSel>=0?inv[invSel]:null;if(s&&!(typeof drawItemArt==='function'&&drawItemArt(pv,s.id,true))){const tmp=document.createElement('canvas');tmp.width=64;tmp.height=40;drawShopIcon(tmp,s.id);c.imageSmoothingEnabled=false;c.drawImage(tmp,0,0,W,H)}}
function setInvHover(i){invHover=i;/* El rectángulo va sobre la ranura de
   ese ÍNDICE REAL del inventario (dataset.inv), no sobre la posición j
   en la rejilla: en una pestaña filtrada la lista visible es más corta
   y j!==i (ese desfase ponía el rectángulo una ranura a la derecha). */
 document.querySelectorAll('.inv-slot').forEach(el=>el.classList.toggle('hover',+el.dataset.inv===i&&i>=0));updateInvPreview()}
function invTipShow(i,el){const s=inv[i];const tip=$('invTip');if(discardOpen){tip.hidden=true;return}if(!s){tip.hidden=true;return}const it=hbItem(s.id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+(s.n>1?' x'+s.n:'')+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'');placeItemTip(tip,el,$('inventory'))}
function openInventory(){if(typeof storageWinOpen!=='undefined'&&storageWinOpen)return; /* con caja/cofre abierto no se abre el inventario (2026-12-14) */if(typeof hideGameTooltips==='function')hideGameTooltips();else if(typeof hideDismantle==='function')hideDismantle();if(st!=='play'&&st!=='shop')return;invPrevSt=st;st='inventory';invOpen=true;md=0;closeDiscard();if(document.querySelectorAll)document.querySelectorAll('[data-caticon]').forEach(cv=>drawItemArt(cv,cv.dataset.caticon,true));if(document.querySelectorAll)document.querySelectorAll('#invTabs .inv-tab').forEach(b=>{const cv=b.querySelector('canvas');if(cv)drawTabIcon(cv,b.dataset.tab)});drawToolIcons();setInvTab(invTab);$('inventory').hidden=false;$('hotbar').hidden=false}
function closeInventory(){if(typeof hideSplitUI==='function')hideSplitUI();closeDiscard(); /* si cierro el inventario con I, el cartel DESCARTAR se oculta con él y no queda flotando */if(!invOpen)return;invOpen=false;$('inventory').hidden=true;$('invTip').hidden=true;$('invCtx').hidden=true;$('charCtx').hidden=true;hbGhostHide();dragId=null;st=invPrevSt||'play';$('wrap').focus()}
function invUseSlot(i){const s=inv[i];if(!s)return;invSel=i;useItem(s.id);if(!inv[i])invSel=-1;renderInventory()}
function invGroup(i){const s=inv[i];if(!s)return;const id=s.id;let total=0;inv.forEach((x,j)=>{if(x&&x.id===id){total+=x.n;if(j!==i)inv[j]=null}});inv[i]={id,n:total};syncInv();toast(hbItem(id).n+' agrupado x'+total)}
function sortInv(){const items=inv.filter(Boolean);inv=items.concat(Array(INV_N-items.length).fill(null));invSel=items.length?0:-1;syncInv();toast('Inventario ordenado')}
function groupInvAll(){const seen={};inv.forEach((s,i)=>{if(!s)return;if(seen[s.id]!==undefined){inv[seen[s.id]].n+=s.n;inv[i]=null}else seen[s.id]=i});syncInv();toast('Items agrupados')}
function drawToolIcons(){const sc=$('invSortBtn')&&$('invSortBtn').querySelector('canvas');if(sc){const c=sc.getContext('2d');c.clearRect(0,0,48,48);c.fillStyle=PALETTE.ink;c.fillRect(6,8,24,7);c.fillRect(6,20,17,7);c.fillRect(6,32,10,7);c.beginPath();c.moveTo(33,6);c.lineTo(44,6);c.lineTo(38.5,20);c.closePath();c.fill();c.beginPath();c.moveTo(33,42);c.lineTo(44,42);c.lineTo(38.5,28);c.closePath();c.fill()}const gc=$('invGroupBtn')&&$('invGroupBtn').querySelector('canvas');if(gc){const c=gc.getContext('2d');c.clearRect(0,0,48,48);c.fillStyle=PALETTE.ink;c.fillRect(5,27,17,17);c.fillRect(26,27,17,17);c.fillRect(15,5,17,17);c.fillStyle=PALETTE.gold;c.fillRect(20,10,7,7);c.fillRect(10,32,7,7);c.fillRect(31,32,7,7)}}
if(document.querySelectorAll)document.querySelectorAll('#invCats .inv-cat').forEach(b=>{b.onclick=()=>{invCat=b.dataset.cat;document.querySelectorAll('#invCats .inv-cat').forEach(x=>x.classList.toggle('active',x===b));renderInventory()};const _catTip=e=>{const tip=$('invTip');const names={all:'TODO',armas:'ARMAS',comida:'COMIDA',materiales:'FABRICACIÓN',equipo:'EQUIPO',varios:'VARIOS'};tip.innerHTML='<span class="hb-tip-title"><b>'+names[b.dataset.cat]+'</b></span>';tip.style.transform='none';tip.hidden=false;const ir=$('inventory').getBoundingClientRect(),cats=$('invCats').getBoundingClientRect();/* Tooltip de categoria SIEMPRE debajo del cursor y sin tocar ninguna categoria: va bajo TODA la fila de categorias, siguiendo el x del cursor y recortado al inventario. */let x=(e&&e.clientX!==undefined?e.clientX:b.getBoundingClientRect().left+b.offsetWidth/2)-ir.left-tip.offsetWidth/2;x=Math.max(4,Math.min(x,ir.width-tip.offsetWidth-4));tip.style.left=x+'px';tip.style.top=(cats.bottom-ir.top+8)+'px'};b.addEventListener('mouseover',_catTip);b.addEventListener('mousemove',_catTip);b.addEventListener('mouseout',()=>{$('invTip').hidden=true})});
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
 {out:'lavabo',n:1,lvl:1,station:'mesa',req:{ceramica:3}},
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
 {out:'fogata',n:1,lvl:1,pre:true,req:{log:3}}]; /* fogata: PRE-FABRICAR sin gastar; los 3 troncos y el mechero/antorcha son para encenderla ya puesta */
/* Orden del menú de fabricación (2026-12-13): primero el pico de
   piedra y los básicos de arranque (hacha y martillo de piedra y
   tablones: con eso se tala, se construye y se entra a construir),
   luego antorcha/fogata/tela/mesa/horno, después herramientas por
   material resistente (picos, hachas, martillo de hierro), materiales
   y al final muros y puertas por material con la puerta pegada a su
   muro (madera, piedra, ladrillo, hierro), igual en normal y mesa. */
const CRAFT_ORDER=['banderaBase','picoPiedra','hachaPiedra','cuchilloPiedra','martilloPiedra','tablon','antorcha','fogata','tela','mesaTrabajo','hornoPiedra','cocina','caja','cofre','picoCobre','picoHierro','picoPlata','picoAcero','picoOro','picoCristal','hachaHierro','cuchilloCaza','hachaAcero','martillo','cemento','ladrillo','ceramica','cama','lavabo','muro','puerta','muroPiedra','puertaPiedra','muroLadrillo','puertaLadrillo','muroHierro','puertaHierro','baldosaMadera','baldosaCemento','baldosaMarmol','baldosaCeramica'];
RECIPES.sort((a,b)=>CRAFT_ORDER.indexOf(a.out)-CRAFT_ORDER.indexOf(b.out));
function reqText(req){return Object.keys(req).map(k=>hbItem(k).n+' x'+req[k]).join(' · ')}
let craftQty={};
function craftFreeSlots(r,q){const sim=inv.map(s=>s?{id:s.id,n:s.n}:null);for(const k in r.req){let left=r.req[k]*q;for(let i=INV_N-1;i>=0&&left>0;i--){const s=sim[i];if(s&&s.id===k){const take=Math.min(s.n,left);s.n-=take;left-=take;if(s.n<=0)sim[i]=null}}}return sim}
function canCraft(r,q){q=q||1;if(r.tool&&!(r.tool==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invHas(r.tool)))return false;if(isUniqueId(r.out)&&invHas(r.out))return false;if(!Object.keys(r.req).every(k=>invCount(k)>=r.req[k]*q))return false;const sim=craftFreeSlots(r,q);const need=(hbStackable(r.out)&&sim.some(s=>s&&s.id===r.out))?0:(hbStackable(r.out)?1:r.n*q);return sim.filter(s=>!s).length>=need}
function maxCraft(r){if(r.tool&&!(r.tool==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invHas(r.tool)))return 0;if(isUniqueId(r.out))return canCraft(r,1)?1:0;let m=99;for(const k in r.req)m=Math.min(m,Math.floor(invCount(k)/r.req[k]));m=Math.max(0,m);while(m>0&&!canCraft(r,m))m--;return m}
function doCraft(i){const r=RECIPES[i];if(r&&r.pre){if(!invCanAdd(r.out)){sErr();toast('Inventario lleno');return}invAdd(r.out,r.n);sPickup();toast(hbItem(r.out).n+' prefabricada');const tb2=document.querySelector('#invTabs .inv-tab[data-tab="inventario"]');if(tb2)tb2.click();return}const q=Math.max(1,Math.min(craftQty[i]||1,maxCraft(r)||1));if(!r||!canCraft(r,q)){sErr();if(r&&Object.keys(r.req).every(k=>invCount(k)>=r.req[k]))toast('Inventario lleno');return}for(const k in r.req)invRemove(k,r.req[k]*q);if(hbStackable(r.out))invAdd(r.out,r.n*q);else for(let _c=0;_c<r.n*q;_c++)invAdd(r.out,1);craftQty[i]=1; /* la cantidad vuelve a 1 tras fabricar (2026-12-14): antes quedaba fija aunque se cerrara y reabriera la ventana */sPickup();toast(hbItem(r.out).n+' fabricado');const tb=document.querySelector('#invTabs .inv-tab[data-tab="inventario"]');if(tb){tb.classList.add('glow');setTimeout(()=>tb.classList.remove('glow'),500)}renderCrafting();renderInventory();if(typeof renderWorkbench==='function')renderWorkbench()}
function showCraftTip(r,rowEl){const tip=$('craftTip');if(!tip)return;const keys=Object.keys(r.req).concat(r.tool?[r.tool]:[]);const n=Math.min(4,keys.length);let h='<div class="craft-tip-title">ITEMS REQUERIDOS</div><div class="craft-tip-grid ct'+n+'">';keys.slice(0,4).forEach(k=>{const need=r.req[k]||1;const ok=k==='martilloCualquiera'?(invHas('martilloPiedra')||invHas('martillo')):invCount(k)>=need;h+='<div class="craft-tip-item'+(ok?'':' lack')+'"><span class="craft-ico"><canvas width="64" height="40" data-icon="'+k+'"></canvas></span><span class="craft-tip-name">'+hbItem(k).n+'</span><span class="craft-tip-qty">'+(r.req[k]!==undefined?'x'+r.req[k]:'requerido')+'</span></div>'});h+='</div>';tip.innerHTML=h;tip.querySelectorAll('canvas[data-icon]').forEach(cv=>drawShopIcon(cv,cv.dataset.icon));const host=rowEl.closest('.wb-panel')||$('inventory');if(tip.parentElement!==host)host.appendChild(tip);const ir=host.getBoundingClientRect(),rr=rowEl.getBoundingClientRect();const btn=rowEl.querySelector('.craft-btn')||rowEl.querySelector('.craft-hint');const br=btn?btn.getBoundingClientRect():rr;tip.hidden=false;let lx=br.right-ir.left+10;if(ir.left+lx+tip.offsetWidth>window.innerWidth-8)lx=rr.left-ir.left-tip.offsetWidth-10;tip.style.left=Math.max(4,Math.min(lx,window.innerWidth-ir.left-tip.offsetWidth-8))+'px';tip.style.top=Math.max(4,Math.min(rr.top-ir.top+rr.height/2-tip.offsetHeight/2,Math.max(4,ir.height-tip.offsetHeight-4)))+'px'}
function hideCraftTip(){const tip=$('craftTip');if(tip)tip.hidden=true}
/* Lista de recetas compartida: sin estación = fabricación normal del
   inventario; station 'mesa' = solo en la ventana de la mesa de trabajo. */
function craftRowsHTML(station){let h='';RECIPES.forEach((r,i)=>{/* lvl dormido: ninguna receta se bloquea por nivel */if((r.station||null)!==(station||null))return;const nm=hbItem(r.out).n+(r.n>1?' x'+r.n:'');h+='<div class="craft-row" data-recipe="'+i+'"><span class="craft-ico"><canvas width="64" height="40" data-icon="'+r.out+'"></canvas></span><div class="craft-info"><b>'+nm+'</b></div>'+'<span class="craft-btnwrap"><button class="craft-btn" data-craft="'+i+'"'+(r.pre||canCraft(r)?'':' disabled')+'>'+(r.pre?'PRE-FABRICAR':'FABRICAR')+'</button>'+(!r.pre&&maxCraft(r)>1?'<span class="craft-cant"><button class="cq-btn" data-q="-1" data-i="'+i+'">&lt;</button><span>CANT. '+(craftQty[i]||1)+'</span><button class="cq-btn" data-q="1" data-i="'+i+'">&gt;</button></span>':'')+'</span>'+'</div>'});return h}
function bindCraftRows(cp,rerender,hoverFn){cp.querySelectorAll('canvas[data-icon]').forEach(cv=>drawShopIcon(cv,cv.dataset.icon));cp.querySelectorAll('[data-craft]').forEach(b=>b.onclick=e=>{e.stopPropagation();doCraft(+b.dataset.craft)});cp.querySelectorAll('.cq-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();const i=+b.dataset.i;const mx=maxCraft(RECIPES[i])||1;let v=(craftQty[i]||1)+(+b.dataset.q);if(v<1)v=mx;if(v>mx)v=1;craftQty[i]=v;rerender()});cp.querySelectorAll('.craft-row').forEach(row=>{const r=RECIPES[+row.dataset.recipe];row.addEventListener('mouseenter',()=>hoverFn(r,row));row.addEventListener('mouseleave',hideCraftTip);row.addEventListener('click',()=>hoverFn(r,row))})}
function renderCrafting(){const cp=$('craftPanel');if(!cp)return;hideCraftTip();cp.innerHTML=craftRowsHTML(null);bindCraftRows(cp,renderCrafting,showCraftTip)}
function renderStats(){const m=$('statMoney'),d=$('statDays'),k=$('statKills'),c=$('statCollect');if(m){m.textContent='$ '+money;if(m.parentElement)m.parentElement.style.display=(typeof gameMode!=='undefined'&&gameMode==='supervivencia')?'none':''} /* sin dinero en supervivencia, tampoco su fila en estadisticas */if(d)d.textContent=String(typeof survDay!=='undefined'&&survDay?survDay:1);if(k)k.textContent=String(kills);if(c)c.textContent='0'}
function setInvTab(t){invTab=t;if(document.querySelectorAll)document.querySelectorAll('#invTabs .inv-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$('invMain').hidden=t!=='inventario'&&t!=='crafting';$('invSide').hidden=t!=='inventario';$('charView').hidden=t!=='personaje';const sv=$('statsView');if(sv)sv.hidden=t!=='estadisticas';const cp=$('craftPanel');if(cp)cp.hidden=t!=='crafting';$('invGrid').hidden=t==='crafting';const cats=$('invCats');if(cats)cats.hidden=t!=='inventario';$('invTitle').textContent=t==='crafting'?'CRAFTING':t==='personaje'?'PERSONAJE':t==='estadisticas'?'ESTADISTICAS':'INVENTARIO';if(t==='personaje')renderChar();else if(t==='crafting')renderCrafting();else if(t==='estadisticas')renderStats();else renderInventory()}
function drawBigChar(){drawBigCharTo($('charCv'),myChar)}
function drawBigCharTo(cv,ch){if(!cv||!ch)return;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,360,540);c.translate(180,540);c.scale(1.32,1.04);c.translate(-180,-540);const U=3;const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x*U,y*U,w*U,h*U)};const P=(pts,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(pts[0][0]*U,pts[0][1]*U);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0]*U,pts[i][1]*U);c.closePath();c.fill()};
 const skin=ch.skin,skinL=shade(skin,.22),skinD=shade(skin,-.3),shirt=ch.shirt,shirtL=shade(shirt,.28),shirtD=shade(shirt,-.35),shirtO=shade(shirt,-.55),pants=ch.pants,pantsL=shade(pants,.28),pantsD=shade(pants,-.35),hair=ch.hair,hairL=shade(hair,.3),hairD=shade(hair,-.35);
 /* sombra suave bajo los pies */
 c.fillStyle='rgba(74,47,20,.18)';c.beginPath();c.ellipse(180,512,86,13,0,0,Math.PI*2);c.fill();
 /* prenda inferior según estilo */
 const bs=ch.bottomStyle||0;
 if(bs===3){R(43,112,13,50,skinD);R(64,112,13,50,skinD);R(45,114,9,46,skin);R(66,114,9,46,skin);P([[40,104],[80,104],[86,128],[34,128]],pantsD);P([[42,106],[78,106],[83,126],[37,126]],pants);R(44,108,10,16,pantsL);R(52,112,2,12,pantsD);R(66,112,2,12,pantsD)}
 else if(bs===1){R(44,104,13,58,pantsD);R(63,104,13,58,pantsD);R(46,106,9,54,pants);R(65,106,9,54,pants);R(47,108,2,48,pantsL);R(66,108,2,48,pantsL)}
 else if(bs===2){R(39,104,19,58,pantsD);R(62,104,19,58,pantsD);R(41,106,15,54,pants);R(64,106,15,54,pants);R(41,108,2,48,'#f0e8d8');R(77,108,2,48,'#f0e8d8');R(39,152,19,8,pantsD);R(62,152,19,8,pantsD)}
 else{R(41,104,17,58,pantsD);R(62,104,17,58,pantsD);R(43,106,13,54,pants);R(64,106,13,54,pants);R(45,108,3,48,pantsL);R(66,108,3,48,pantsL);R(40,122,8,15,pantsD);R(72,122,8,15,pantsD);R(41,124,6,3,pantsL);R(73,124,6,3,pantsL);R(41,155,17,6,pantsD);R(62,155,17,6,pantsD);R(43,155,13,2,pantsL);R(64,155,13,2,pantsL)}
 const shoeC=ch.shoes||PALETTE.brown700;
 const bootC=eqBoots?PALETTE.brown500:shoeC,bootL=eqBoots?PALETTE.skinDark:shade(shoeC,.3),bootD=eqBoots?PALETTE.ink:shade(shoeC,-.45);
 R(39,160,20,9,bootD);R(61,160,20,9,bootD);R(39,160,20,4,bootC);R(61,160,20,4,bootC);R(37,167,23,5,bootC);R(60,167,23,5,bootC);R(37,171,23,3,PALETTE.brown900);R(60,171,23,3,PALETTE.brown900);R(44,162,8,2,bootD);R(68,162,8,2,bootD);R(44,165,8,2,bootD);R(68,165,8,2,bootD);
 /* brazos: manga enrollada, antebrazo y mano */
 R(30,68,12,34,shirtD);R(78,68,12,34,shirtD);R(31,70,9,30,shirt);R(80,70,9,30,shirt);R(30,96,12,6,shirtL);R(78,96,12,6,shirtL);
 R(31,102,9,24,skinD);R(80,102,9,24,skinD);R(32,103,7,22,skin);R(81,103,7,22,skin);R(31,125,9,10,skin);R(80,125,9,10,skin);R(33,131,1,4,skinD);R(36,131,1,4,skinD);R(83,131,1,4,skinD);R(86,131,1,4,skinD);
 /* torso con cuello, botones, bolsillos y pliegues */
 P([[40,64],[80,64],[78,108],[42,108]],shirtD);P([[42,66],[78,66],[76,106],[44,106]],shirt);R(42,66,12,40,shirtL);R(68,66,8,40,shirtD);
 P([[54,64],[66,64],[60,76]],skin);P([[52,64],[58,64],[60,76],[54,70]],shirtD);P([[68,64],[62,64],[60,76],[66,70]],shirtD);
 R(59,79,2,2,shirtO);R(59,87,2,2,shirtO);R(59,95,2,2,shirtO);R(59,102,2,2,shirtO);
 R(45,82,10,9,shirtD);R(65,82,10,9,shirtD);R(46,83,8,2,shirtL);R(66,83,8,2,shirtL);
 R(50,92,2,12,shirtD);R(70,92,2,12,shirtD);
 if(bs===0&&ch.sex==='M'){R(41,106,38,6,PALETTE.brown700);R(57,107,6,4,PALETTE.staminaGold);R(59,108,2,2,PALETTE.brown300)}
 if(eqArmor){P([[39,62],[81,62],[79,108],[41,108]],PALETTE.steelDark);P([[41,64],[79,64],[77,106],[43,106]],PALETTE.steelDark);R(41,64,13,42,PALETTE.steel);R(68,64,9,42,PALETTE.steelDark);R(41,79,36,3,PALETTE.steelDark);R(41,93,36,3,PALETTE.steelDark);R(59,64,2,42,PALETTE.steelDark);R(34,62,12,13,PALETTE.steelDark);R(74,62,12,13,PALETTE.steelDark);R(34,62,12,3,PALETTE.steel);R(74,62,12,3,PALETTE.steel);R(41,104,36,3,PALETTE.steelDark)}
 /* cuello y cabeza */
 R(54,52,12,13,skinD);R(55,52,10,11,skin);
 R(42,36,4,10,skin);R(74,36,4,10,skinD);
 P([[45,24],[75,24],[76,48],[70,58],[50,58],[44,48]],skinD);P([[47,26],[73,26],[74,47],[69,56],[51,56],[46,47]],skin);R(47,26,10,28,skinL);R(67,26,6,28,skinD);
 R(50,38,6,4,PALETTE.parchmentLight);R(64,38,6,4,PALETTE.parchmentLight);R(52,39,3,3,ch.eyes||PALETTE.brown900);R(66,39,3,3,ch.eyes||PALETTE.brown900);R(53,40,1,1,PALETTE.brown900);R(67,40,1,1,PALETTE.brown900);R(49,35,8,2,hairD);R(63,35,8,2,hairD);R(59,42,2,6,skinD);R(56,51,8,2,PALETTE.brown300);
 if(ch.sex==='F'){R(49,37,2,1,PALETTE.ink);R(69,37,2,1,PALETTE.ink);R(57,51,6,1,'#b85a6a')}
 if(ch.beard){P([[47,46],[73,46],[70,58],[50,58]],hairD);R(56,50,8,3,skin);R(57,51,6,1,PALETTE.brown300)}
 if(ch.glasses){R(48,36,10,1,PALETTE.ink);R(62,36,10,1,PALETTE.ink);R(48,36,1,7,PALETTE.ink);R(57,36,1,7,PALETTE.ink);R(62,36,1,7,PALETTE.ink);R(71,36,1,7,PALETTE.ink);R(58,38,4,1,PALETTE.ink)}
 /* pelo según estilo, con volumen y mechones */
 if(ch.shirtStyle===1){R(59,66,2,40,shirtO);P([[52,64],[60,72],[68,64],[64,64],[60,69],[56,64]],shirtD)}else if(ch.shirtStyle===2){P([[50,64],[70,64],[66,58],[54,58]],shirtD);R(52,94,16,9,shirtD);R(52,94,16,2,shirtO)}
 if(ch.hairStyle===4){P([[43,25],[45,13],[60,9],[75,13],[77,25],[72,21],[58,19],[48,22]],hairD);P([[45,23],[47,15],[60,12],[73,15],[75,23],[62,19],[50,21]],hair);R(74,20,6,26,hair);R(73,18,8,4,'#c02818');R(43,24,4,8,hair)}
 else if(ch.hairStyle===3){P([[43,24],[45,13],[60,9],[75,13],[77,24]],PALETTE.hpRed);R(46,13,20,3,PALETTE.warning);R(40,23,40,4,PALETTE.brown500);R(44,27,4,9,ch.hairUnder||hairD);R(72,27,4,9,ch.hairUnder||hairD)}
 else if(ch.hairStyle===1){P([[42,26],[44,13],[60,9],[76,13],[78,26],[77,40],[74,52],[77,64],[72,74],[67,64],[70,50],[69,28],[51,28],[50,50],[53,64],[48,74],[43,64],[46,52],[43,40]],hairD);P([[45,25],[47,15],[60,12],[73,15],[75,25],[74,38],[72,50],[74,62],[71,70],[68,62],[69,48],[68,27],[52,27],[51,48],[52,62],[49,70],[46,62],[48,50],[46,38]],hair);R(46,17,10,3,hairL);R(47,30,2,10,hairL);R(48,42,2,10,hairL);R(47,54,2,8,hairD);R(71,30,2,10,hairD);R(70,42,2,10,hairD);R(71,54,2,8,hairL)}
 else if(ch.hairStyle===2){P([[43,25],[45,13],[62,9],[77,15],[76,25],[70,21],[58,19],[48,22]],hairD);P([[45,23],[47,15],[62,12],[74,17],[73,22],[62,19],[50,21]],hair);R(49,15,12,3,hairL);R(43,24,4,8,hair);R(73,24,4,8,hair)}
 else if(ch.sex==='F'){P([[43,30],[42,17],[49,9],[60,7],[71,9],[78,17],[77,30],[74,44],[69,48],[70,34],[66,28],[60,25],[54,28],[50,34],[51,48],[46,44]],hairD);P([[45,28],[45,18],[51,12],[60,10],[69,12],[75,18],[75,28],[72,42],[69,44],[69,33],[65,26],[60,24],[55,26],[51,33],[51,44],[48,42]],hair);R(49,14,8,3,hairL);R(46,30,2,10,hairL);R(72,30,2,10,hairD)}else{P([[42,30],[41,18],[47,10],[58,7],[70,9],[78,16],[79,26],[75,32],[72,25],[67,30],[61,24],[55,30],[49,25],[44,32]],hairD);P([[44,28],[44,18],[50,12],[59,10],[69,12],[76,18],[76,27],[72,30],[67,25],[61,21],[55,26],[49,23],[46,29]],hair);R(50,14,2,6,hairL);R(66,15,2,5,hairL);R(42,27,5,13,hair);R(73,27,5,13,hair)}}
function drawHandIcon(cv,side){const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.clearRect(0,0,64,40);const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};const skin=PALETTE.skin,skinD=PALETTE.skinDark,out=PALETTE.ink;
 /* palma con dedos; el pulgar va del lado de la mano */
 R(24,16,16,18,out);R(25,17,14,16,skin);R(25,17,5,16,PALETTE.skin);
 R(24,6,4,12,out);R(25,7,2,10,skin);R(29,4,4,14,out);R(30,5,2,12,skin);R(34,5,4,13,out);R(35,6,2,11,skin);R(38,8,3,10,out);R(39,9,1,8,skin);
 if(side===0){R(18,20,6,10,out);R(19,21,4,8,skin)}else{R(40,20,6,10,out);R(41,21,4,8,skin)}
 R(27,26,10,2,skinD)}
function renderChar(){$('charName').textContent=(myChar.name||'').toUpperCase();drawBigChar();
 $('charTabEquipo').classList.toggle('active',charSub==='equipo');$('charTabStats').classList.toggle('active',charSub==='stats');
 $('charEquip').hidden=charSub!=='equipo';$('charStats').hidden=charSub!=='stats';
 const slots=[{k:'casco',label:'CASCO',id:null},{k:'chaleco',label:'CHALECO',id:eqArmor?'arm':null,own:invHas('arm')},{k:'piernas',label:'PIERNAS',id:null},{k:'calzado',label:'CALZADO',id:eqBoots?'boots':null,own:invHas('boots')},{k:'hand0',label:'MANO IZQ',id:hotbar[0]&&hotbar[0].id,hand:0},{k:'hand1',label:'MANO DER',id:hotbar[1]&&hotbar[1].id,hand:1},{k:'amuleto',label:'AMULETO',id:null,wide:true}];
 const g=$('charEquip');g.innerHTML='';
 slots.forEach(sl=>{const d=document.createElement('div');d.className='char-slot'+(sl.wide?' wide':'')+(sl.id?'':' empty');d.dataset.key=sl.k;d.setAttribute('aria-label',sl.label);if(sl.id){const cv=document.createElement('canvas');cv.width=64;cv.height=40;d.appendChild(cv);drawShopIcon(cv,sl.id)}else if(sl.hand!==undefined){const cv=document.createElement('canvas');cv.width=64;cv.height=40;cv.className='hand-ico';d.appendChild(cv);drawHandIcon(cv,sl.hand)}g.appendChild(d)});
 const _mid=activeMeleeId();const wname=(typeof activeGrenade==='function'&&activeGrenade())?'GRANADA VERDE':_mid?MELEE_NAME[_mid]:P.wi===4?'SIN ARMA':WP[P.wi].n;
 $('charStats').innerHTML='<div><span>Vida</span><b>'+Math.ceil(P.hp)+' / 100</b></div><div><span>Estamina</span><b>'+Math.ceil(P.st)+' / 100</b></div>'+(gameMode==='supervivencia'?'<div><span>Hambre</span><b>'+Math.ceil(Math.max(0,Math.min(100,P.hunger===undefined?100:P.hunger)))+' / 100</b></div>':'')+'<div><span>Arma</span><b>'+wname+(_mid?' · Daño '+MELEE_DMG[_mid]:P.wi===4?'':' · Daño '+effDmg(P.wi))+'</b></div><div><span>Casco</span><b>sin equipar</b></div><div><span>Chaleco</span><b>'+(P.arm?'ARMADURA · -25% daño':'sin equipar')+'</b></div><div><span>Piernas</span><b>sin equipar</b></div><div><span>Calzado</span><b>'+(P.boots?'BOTAS · +10% vel. · -30% gasto':'sin equipar')+'</b></div><div><span>Amuleto</span><b>sin equipar</b></div><div><span>'+(gameMode==='supervivencia'?'Día':'Oleada')+'</span><b>'+(gameMode==='supervivencia'?survDay:wave)+'</b></div><div><span>Abatidos</span><b>'+kills+'</b></div>'+(gameMode==='supervivencia'?'':'<div><span>Dinero</span><b>$'+money+'</b></div>')}
$('charTabEquipo').onclick=()=>{charSub='equipo';renderChar()};
$('charTabStats').onclick=()=>{charSub='stats';renderChar()};
$('charEquip').addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const k=s.dataset.key;
 if(k==='chaleco'&&invHas('arm')){eqArmor=!eqArmor;syncInv();toast(eqArmor?'Chaleco equipado':'Chaleco desequipado')}
 else if(k==='calzado'&&invHas('boots')){eqBoots=!eqBoots;syncInv();toast(eqBoots?'Calzado equipado':'Calzado desequipado')}
 else if(k==='casco'||k==='piernas'||k==='amuleto')toast('Ranura vacía por ahora')});
function charSlotItem(k){if(k==='hand0')return hotbar[0]&&hotbar[0].id;if(k==='hand1')return hotbar[1]&&hotbar[1].id;if(k==='chaleco')return eqArmor?'arm':null;if(k==='calzado')return eqBoots?'boots':null;return null}
function charSlotTip(k){if(k==='hand0')return handTip(0);if(k==='hand1')return handTip(1);return {casco:'CASCO',chaleco:'CHALECO',piernas:'PIERNAS',calzado:'CALZADO',amuleto:'AMULETO'}[k]||''}
$('charEquip').addEventListener('mouseover',e=>{const s=e.target.closest&&e.target.closest('.char-slot');const tip=$('invTip');if(!s){tip.hidden=true;return}const id=charSlotItem(s.dataset.key);if(id){const it=hbItem(id);tip.innerHTML='<span class="hb-tip-title"><b>'+it.n+'</b></span><span class="hb-tip-desc">'+itemDescHTML(it.d)+'</span>'+(it.hands?'<span class="hb-tip-hands">'+it.hands+'</span>':'')}else{tip.innerHTML='<span class="hb-tip-title"><b>'+charSlotTip(s.dataset.key)+'</b></span>'}placeItemTip(tip,s,$('inventory'))});
$('charEquip').addEventListener('mouseout',e=>{const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const to=e.relatedTarget&&e.relatedTarget.closest?e.relatedTarget.closest('.char-slot'):null;if(to!==s)$('invTip').hidden=true});
$('charEquip').addEventListener('contextmenu',e=>{e.preventDefault();const s=e.target.closest&&e.target.closest('.char-slot');if(!s)return;const k=s.dataset.key;const has=(k==='hand0'&&hotbar[0])||(k==='hand1'&&hotbar[1])||(k==='chaleco'&&eqArmor)||(k==='calzado'&&eqBoots);if(!has)return;charCtxKey=k;const ctx=$('charCtx'),ir=$('inventory').getBoundingClientRect(),r=s.getBoundingClientRect();ctx.style.left=(r.left-ir.left+r.width/2)+'px';ctx.style.top=(r.top-ir.top)+'px';ctx.hidden=false});
$('charCtxCancel').onclick=()=>{$('charCtx').hidden=true};
$('charCtxUnequip').onclick=()=>{$('charCtx').hidden=true;if(charCtxKey==='hand0'){const _id=hotbar[0]&&hotbar[0].id;hotbar[0]=null;if(_id&&needsBothHands(_id))hotbar[1]=null}else if(charCtxKey==='hand1'){const _id=hotbar[1]&&hotbar[1].id;hotbar[1]=null;if(_id&&needsBothHands(_id))hotbar[0]=null}else if(charCtxKey==='chaleco')eqArmor=false;else if(charCtxKey==='calzado')eqBoots=false;charCtxKey=null;syncInv();toast('Desequipado')};
/* ---------- ARRASTRE (inventario <-> barra) ---------- */
let dragId=null,dragFromType=null,dragFromIdx=-1,dragX=0,dragY=0,dragMoved=false;
function hbGhostShow(x,y){const g=$('hbGhost');if(!dragId){g.hidden=true;return}if(!g.firstChild||g.dataset.id!==dragId){g.innerHTML='';const cv=document.createElement('canvas');cv.width=64;cv.height=40;g.appendChild(cv);drawShopIcon(cv,dragId);g.dataset.id=dragId}const r=$('wrap').getBoundingClientRect();g.style.left=(x-r.left)+'px';g.style.top=(y-r.top)+'px';g.hidden=false}
function hbGhostHide(){$('hbGhost').hidden=true;$('hbGhost').innerHTML='';$('hbGhost').dataset.id=''}
function canPlaceQuick(id,slot){if(slot<2)return isHandId(id);return !isHandId(id)} /* antorcha solo mano izq/der */
function dropOnQuick(slot){
 if(!dragId)return;
 if(!canPlaceQuick(dragId,slot)){sErr();toast(dragId==='antorcha'?'La antorcha solo va en la mano izquierda o derecha':slot<2?'Solo armas y herramientas en las manos':'Equípalo en una mano');return}
 /* Dos manos al soltar: la otra mano debe estar libre, SALVO que lo que
    hay en ella sea el espejo del arma de dos manos que ocupa la ranura
    destino (entonces se está reemplazando esa arma, no sumando otra). */
 if(slot<2&&needsBothHands(dragId)){const _fromOther=dragFromType==='hb'&&dragFromIdx===1-slot;const _otherId=hotbar[1-slot]&&hotbar[1-slot].id;const _targetId=hotbar[slot]&&hotbar[slot].id;if(!_fromOther&&_otherId&&_otherId!==_targetId){sErr();toast('NECESITAS LAS DOS MANOS LIBRES');return}}
 /* Una mano al soltar: si la otra mano tiene un arma de dos manos, solo
    se puede soltar SOBRE esa misma arma (reemplazarla); en una ranura
    libre o con otra cosa sigue bloqueado. */
 if(slot<2&&hotbar[1-slot]&&needsBothHands(hotbar[1-slot].id)&&!(dragFromType==='hb'&&dragFromIdx===1-slot)&&(!hotbar[slot]||hotbar[slot].id!==hotbar[1-slot].id)){sErr();toast('NECESITAS LAS DOS MANOS LIBRES');return}
 const old=hotbar[slot]?hotbar[slot].id:null;
 if(old===dragId){dragId=null;hbGhostHide();return}
 if(dragFromType==='hb'&&dragFromIdx>=0&&dragFromIdx!==slot){
  const fromId=hotbar[dragFromIdx]?hotbar[dragFromIdx].id:null;
  if(old&&!canPlaceQuick(old,dragFromIdx)){sErr();toast('No cabe en esa ranura');return}
  hotbar[slot]={id:dragId,n:1};hotbar[dragFromIdx]=old?{id:old,n:1}:null;dragId=null;hbGhostHide();syncInv();return;
 }
 /* Se reemplaza un arma de dos manos: su espejo en la otra mano
    también sale, si no syncInv borraría lo recién soltado. */
 if(slot<2&&typeof sEquip==='function')sEquip(); /* soltar en la mano = equiparse (pick_item1) */
 const _oldTwo=slot<2&&old&&needsBothHands(old)&&old!==dragId;
 if(_oldTwo)hotbar[1-slot]=null;
 hotbar[slot]={id:dragId,n:1};if(slot<2&&needsBothHands(dragId))hotbar[1-slot]={id:dragId,n:1}; /* dos manos: icono en ambas */
 syncInv();
 /* Orden 2026-12-12: si la que estaba era de DOS manos, NO se pega al
    cursor: simplemente sale de las manos y queda en el inventario (el
    arma ya vivía ahí; la barra es solo el acceso, así que ni se duplica
    ni se pierde, ni siquiera con el inventario lleno). Las demás armas
    de una mano conservan el intercambio pegado al cursor de siempre. */
 if(old&&!_oldTwo){dragId=old;dragFromType='carry';dragFromIdx=-1;dragMoved=true;hbGhostShow(dragX,dragY)}
 else{dragId=null;dragFromType=null;dragFromIdx=-1;hbGhostHide()}
}
$('invGrid').addEventListener('mousedown',e=>{if(e.button===2){if(dragId){dragId=null;hbGhostHide()}return}const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;const i=+s.dataset.inv;if(!inv[i])return;dragId=inv[i].id;dragFromType='inv';dragFromIdx=i;dragX=e.clientX;dragY=e.clientY;dragMoved=false;invSel=i;e.preventDefault()});
$('invGrid').addEventListener('contextmenu',e=>{e.preventDefault();const s=e.target.closest&&e.target.closest('.inv-slot');if(!s)return;const i=+s.dataset.inv;if(!inv[i])return;invCtxIdx=i;invSel=i;const ctx=$('invCtx');const eq=isEquippedId(inv[i].id);$('invCtxSplit').style.display=inv[i].n>=2?'':'none';$('invCtxUnequip').style.display=eq?'':'none';$('invCtxEquip').style.display=!eq&&isEquipableId(inv[i].id)?'':'none';const ir=$('inventory').getBoundingClientRect();ctx.hidden=false;/* cartelito ajustado al texto, sin salirse del inventario */ctx.style.left=Math.max(2,Math.min(ir.width-ctx.offsetWidth-2,e.clientX-ir.left))+'px';ctx.style.top=Math.max(2,Math.min(ir.height-ctx.offsetHeight-2,e.clientY-ir.top))+'px'});
$('hotbar').addEventListener('mousedown',e=>{if(e.button===2){if(dragId){dragId=null;hbGhostHide()}return}const s=e.target.closest&&e.target.closest('.slot');if(!s)return;const i=+s.dataset.slot;if(dragId&&dragFromType==='carry'){dropOnQuick(i);e.preventDefault();return}if(!hotbar[i])return;dragId=hotbar[i].id;dragFromType='hb';dragFromIdx=i;dragX=e.clientX;dragY=e.clientY;dragMoved=false;e.preventDefault()});
addEventListener('mousemove',e=>{if(!dragId||dragFromType==='carry')return;if(Math.hypot(e.clientX-dragX,e.clientY-dragY)>6){dragMoved=true;hbGhostShow(e.clientX,e.clientY)}else hbGhostHide()});
addEventListener('mousemove',e=>{if(dragId&&dragFromType==='carry')hbGhostShow(e.clientX,e.clientY)});
addEventListener('mouseup',e=>{if(!dragId||dragFromType==='carry')return;hbGhostHide();const slotEl=e.target.closest&&e.target.closest('.slot');const invEl=e.target.closest&&e.target.closest('.inv-slot');
 if(slotEl&&dragFromType==='hb'&&+slotEl.dataset.slot===dragFromIdx&&!dragMoved){hbUse(dragFromIdx);dragId=null} /* clic sin arrastre en la misma ranura: usar (linterna on/off) */
 else if(slotEl){dropOnQuick(+slotEl.dataset.slot)}
 else if(invEl&&dragFromType==='hb'){const _id=hotbar[dragFromIdx]&&hotbar[dragFromIdx].id;hotbar[dragFromIdx]=null;if(_id&&needsBothHands(_id))for(let _h=0;_h<2;_h++)if(hotbar[_h]&&hotbar[_h].id===_id)hotbar[_h]=null; /* dos manos: ambas vacías */syncInv();dragId=null}
 else if(invEl&&dragFromType==='inv'&&dragMoved){const ti=+invEl.dataset.inv;if(ti>=0&&ti!==dragFromIdx&&!inv[ti]){inv[ti]=inv[dragFromIdx];inv[dragFromIdx]=null;invSel=ti;syncInv()}dragId=null}
 else if(!dragMoved){if(dragFromType==='inv'){invSel=dragFromIdx;renderInventory()}else if(dragFromType==='hb')hbUse(dragFromIdx);dragId=null}
 else dragId=null;
 dragFromType=dragId?dragFromType:null;if(!dragId)dragFromIdx=-1;md=0});
addEventListener('mousedown',e=>{if(typeof dismantleTarget!=='undefined'&&dismantleTarget&&e.target&&e.target.id!=='dismantleBtn'&&e.target.id!=='paintBtn'&&e.target.id!=='repairWallBtn'&&e.target.id!=='moveBtn'&&!(e.target.closest&&e.target.closest('#moveBtn'))&&!(e.target.closest&&e.target.closest('#dismantleBtn'))&&!(e.target.closest&&e.target.closest('#paintBtn'))&&!(e.target.closest&&e.target.closest('#repairWallBtn')))hideDismantle()});
addEventListener('contextmenu',e=>{if(typeof wallRepairProc!=='undefined'&&wallRepairProc){cancelWallRepair();return}if(typeof hideRepairSign==='function')hideRepairSign();if(typeof hideWash==='function')hideWash();
 if(typeof moveObj!=='undefined'&&moveObj){cancelMove()}else if(st==='play'&&gameMode==='supervivencia'&&typeof buildTileAtMouse==='function'){const[tx,ty]=buildTileAtMouse();const t=M[ty]&&M[ty][tx];const cheb=Math.max(Math.abs(tx-Math.floor(P.x/T)),Math.abs(ty-Math.floor(P.y/T)));const near=cheb<=1,near2=cheb<=2;const ft=typeof floorAt==='function'?floorAt(tx,ty):0;let onFloor=false;if(ft){const vr=FLOOR_RECTS[floorVar[tx+','+ty]||0]||FLOOR_RECTS[0];const px=mx+camX-tx*T,py=my+camY-ty*T;onFloor=px>=vr[0]&&px<vr[0]+vr[2]&&py>=vr[1]&&py<vr[1]+vr[3]}/* Muro/puerta clicado: la parte alta del sprite cae en el tile de
   arriba, así que si ahí no hay muro se mira el tile de abajo.
   Con martillo equipado el clic derecho desmonta sin modo construir
   (muros nuevos incluidos: piedra/ladrillo/hierro y sus puertas). */
 let _wx=tx,_wy=ty,_wt=t;
 if(!(_wt===90||_wt===91||_wt===92||_wt===93)){const _bt=M[ty+1]&&M[ty+1][tx];if(_bt===90||_bt===91||_bt===92||_bt===93){_wy=ty+1;_wt=_bt}}
 const _wcheb=Math.max(Math.abs(_wx-Math.floor(P.x/T)),Math.abs(_wy-Math.floor(P.y/T)));
 const _isWall=_wt===90||_wt===91||_wt===92||_wt===93; /* 91 caído: reparar lo levanta */
 if(typeof constructMode!=='undefined'&&constructMode){if(near2&&typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0)showDismantle(tx,ty,'mesa');else if(near2&&typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0)showDismantle(tx,ty,'horno');else if(near2&&typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0)showDismantle(tx,ty,'cocina');else if(near2&&typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0)showDismantle(tx,ty,'lavabo');else if(near2&&typeof bedAt==='function'&&bedAt(tx,ty)>=0)showDismantle(tx,ty,'bed');else if(near&&ft&&onFloor)showDismantle(tx,ty,'floor');else if(_isWall&&_wcheb<=2)showDismantle(_wx,_wy,'wall');else hideDismantle();if(_isWall&&_wcheb<=2)showPaintBtn(_wx,_wy,'wall');else if(near&&ft&&onFloor)showPaintBtn(tx,ty,'floor',ft);else hidePaintBtn()}
 else if(near2&&typeof furnaceAt==='function'&&furnaceAt(tx,ty)>=0){showDismantle(tx,ty,'horno');hidePaintBtn()}
 else if(near2&&typeof workbenchAt==='function'&&workbenchAt(tx,ty)>=0){showDismantle(tx,ty,'mesa');hidePaintBtn()}
 else if(near2&&typeof cocinaAt==='function'&&cocinaAt(tx,ty)>=0){showDismantle(tx,ty,'cocina');hidePaintBtn()}
 else if(near2&&typeof lavaboAt==='function'&&lavaboAt(tx,ty)>=0){showDismantle(tx,ty,'lavabo');hidePaintBtn()}
 else if(_isWall&&_wcheb<=2&&typeof hammerEquipped==='function'&&hammerEquipped()){showDismantle(_wx,_wy,'wall');hidePaintBtn()}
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
   (torchRcHandled) y aquí no se toca el modo. */if(typeof lavaboMode!=='undefined')lavaboMode=false;if(typeof mesaMode!=='undefined')mesaMode=false;if(typeof hornoMode!=='undefined')hornoMode=false;if(typeof cocinaMode!=='undefined')cocinaMode=false;if(typeof storageMode!=='undefined')storageMode=null;if(typeof fogataMode!=='undefined'){fogataMode=false;fogataFromInv=false}if(typeof banderaMode!=='undefined'){banderaMode=false;banderaFromInv=false}if(typeof trapoMode!=='undefined'&&!(typeof cleanTarget!=='undefined'&&cleanTarget))trapoMode=false;{const _rcH=typeof torchRcHandled!=='undefined'&&torchRcHandled;if(typeof torchRcHandled!=='undefined')torchRcHandled=false;if(!_rcH&&st==='play'&&typeof torchMode!=='undefined'&&torchMode)torchMode=false}if(dragId){dragId=null;dragFromType=null;hbGhostHide()}});
/* ---------- DESCARTAR OBJETOS ---------- */
let discardSlot=-1,discardQty=1,discardOpen=false,discardSource='hb',discardStage=1;
function discardItem(){if(discardSlot<0)return null;return discardSource==='inv'?inv[discardSlot]:hotbar[discardSlot]}
function discardMax(){const s=discardItem();return s?s.n:0}
function discardPlace(){const pop=$('discardPop');const host=discardSource==='inv'?$('invGrid'):$('hotbar');/* En el inventario filtrado los hijos no van por índice real:
   se busca la ranura por su dataset.inv (misma causa raíz que el
   selector); en la barra rápida el índice sí es el de la ranura. */
 const slotEl=discardSource==='inv'?(host&&[...host.children].find(el=>+el.dataset.inv===discardSlot)):host&&host.children[discardSlot];const w=$('wrap').getBoundingClientRect();const r=slotEl&&slotEl.getBoundingClientRect?slotEl.getBoundingClientRect():{left:w.left+w.width/2,top:w.top+w.height,width:0,height:0};const cx=r.left-w.left+r.width/2;const pw=pop.offsetWidth||0,ww=w.width||640;pop.style.left=Math.max(pw/2+4,Math.min(ww-pw/2-4,cx))+'px';pop.style.top=Math.max((pop.offsetHeight||0)+20,r.top-w.top-6)+'px' /* dejo aire arriba para que la X redonda no se corte */}
function openDiscard(i){const s=hotbar[i];if(!s)return;discardSource='hb';discardSlot=i;discardQty=1;discardStage=1;discardOpen=true;discardSel('ok');$('discardPopName').textContent=hbItem(s.id).n+(s.n>1?' x'+s.n:'');$('discardPopQty').textContent='1';$('discardPopQtyRow').style.display='flex';$('discardPopUnequip').style.display='';$('hbTip').hidden=true;const pop=$('discardPop');pop.hidden=false;discardPlace()}
function openDiscardInv(i){const s=inv[i];if(!s)return;discardSource='inv';discardSlot=i;discardQty=1;discardStage=1;discardOpen=true;discardSel('ok');$('discardPopName').textContent=hbItem(s.id).n+(s.n>1?' x'+s.n:'');$('discardPopQty').textContent='1';$('discardPopQtyRow').style.display='flex';$('discardPopUnequip').style.display=isEquippedId(s.id)?'':'none';$('invTip').hidden=true;const pop=$('discardPop');pop.hidden=false;discardPlace()}
function closeDiscard(){discardSlot=-1;discardStage=1;discardOpen=false;$('discardPop').hidden=true}
function discardQtySet(n){discardQty=Math.max(1,Math.min(discardMax(),n));$('discardPopQty').textContent=''+discardQty}
function discardConfirm(){const s=discardItem();if(!s){closeDiscard();return}/* Elijo la cantidad con las flechitas en el mismo cartel y descarto directo esa cantidad. */const id=s.id;if(discardSource==='inv'){s.n-=discardQty;if(s.n<=0)inv[discardSlot]=null;syncInv()}else{invRemove(id,discardQty)}closeDiscard();playAU('descartar');renderHotbar();if(invOpen)renderInventory()}
$('discardPopUnequip').onclick=()=>{const s=discardItem();if(!s){closeDiscard();return}if(discardSource==='hb')unequipId(s.id,discardSlot);else unequipId(s.id);closeDiscard();renderHotbar();if(invOpen)renderInventory()};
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
$('hotbar').addEventListener('contextmenu',e=>{e.preventDefault();if(dragId)return;const s=e.target.closest&&e.target.closest('.slot');if(!s)return;openDiscard(+s.dataset.slot)});
addEventListener('mousedown',e=>{if(discardOpen){const pop=$('discardPop');if(pop.contains&&!pop.contains(e.target))closeDiscard()}if(invOpen){const ctx=$('invCtx');if(ctx&&!ctx.hidden&&!ctx.contains(e.target))ctx.hidden=true}});
