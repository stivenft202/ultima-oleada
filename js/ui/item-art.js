/* ui/item-art.js — Arte de ítems (assets/items/) compartido por inventario, barra y tienda.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Arte de objetos (hoja pixel art aprobada por Stiven 2026-12-01): la misma
   imagen sirve como icono en ranuras y como imagen grande en el inventario. */
const ITEM_ART_SRC={baldosaCeramica:'assets/items/baldosaCeramica.webp',baldosaMarmol:'assets/items/baldosaMarmol.webp',baldosaCemento:'assets/items/baldosaCemento.webp',baldosaMadera:'assets/items/baldosaMadera.webp',bloqueArcilla:'assets/items/bloqueArcilla.webp',bloqueMarmol:'assets/items/bloqueMarmol.webp',cemento:'assets/items/cemento.webp',arena:'assets/items/arena.webp',engranaje:'assets/items/engranaje.webp',catAll:'assets/items/catAll.webp',catArmas:'assets/items/catArmas.webp',catComida:'assets/items/catComida.webp',catMateriales:'assets/items/catMateriales.webp',catEquipo:'assets/items/catEquipo.webp',catVarios:'assets/items/catVarios.webp',
 pistol:'assets/items/pistol.webp',esc:'assets/items/esc.webp',
 smg:'assets/items/smg.webp',rif:'assets/items/rif.webp',
 ammo0:'assets/items/ammo0.webp',ammo1:'assets/items/ammo1.webp',
 ammo2:'assets/items/ammo2.webp',ammo3:'assets/items/ammo3.webp',
 med:'assets/items/med.webp',med2:'assets/items/med2.webp',
 arm:'assets/items/arm.webp',lamp:'assets/items/lamp.webp',lampOff:'assets/items/lamp_off.webp',
 boots:'assets/items/boots.webp',coffee:'assets/items/coffee.webp',
 key:'assets/items/key.webp',axe:'assets/items/axe.webp',martillo:'assets/items/martillo.webp',picoCobre:'assets/items/picoCobre.webp',picoHierro:'assets/items/picoHierro.webp',hachaPiedra:'assets/items/hachaPiedra.webp',
 manzana:'assets/items/manzana.webp',pera:'assets/items/pera.webp',naranja:'assets/items/naranja.webp',limon:'assets/items/limon.webp',mango:'assets/items/mango.webp',cereza:'assets/items/cereza.webp',coco:'assets/items/coco.webp',platano:'assets/items/platano.webp',frutaLunar:'assets/items/frutaLunar.webp'};
const ITEM_ART={};
function artId(id){if(id==='ammo')return 'ammo'+((typeof P!=='undefined'&&P&&typeof upgWi==='function')?upgWi():0);return id}
function drawItemArt(cv,id,big){const img=ITEM_ART[artId(id)];if(!img||!img.complete||!img.naturalWidth)return false;const c=cv.getContext('2d');const W=cv.width,H=cv.height;c.clearRect(0,0,W,H);c.imageSmoothingEnabled=big?false:((id==='axe'||id==='martillo'||id==='picoCobre'||id==='picoHierro'||id==='hachaPiedra')?false:true);const s=Math.min((W-4)/img.naturalWidth,(H-4)/img.naturalHeight);const w=img.naturalWidth*s,h=img.naturalHeight*s;c.drawImage(img,(W-w)/2,(H-h)/2,w,h);return true}
if(typeof Image!=='undefined')Object.keys(ITEM_ART_SRC).forEach(k=>{const im=new Image();im.onload=()=>{try{renderHotbar()}catch(e){}try{if(invOpen)renderInventory()}catch(e){}try{if(st==='shop')renderShop()}catch(e){}};im.src=ITEM_ART_SRC[k];ITEM_ART[k]=im});
