/* borde_pradera_playa.js — SOLO copia de pruebas «the last wave pruebas».
   Muestra «truco Stardew» (2026-12-16): pradera↔playa con piezas de
   borde dibujadas. CORRECCIÓN del mismo día tras revisarlo:
   las 16 piezas (assets/pruebas/borde_pp/pieza_00.png … pieza_15.png,
   recortes de la hoja IA pixel art cenital de hierba semi-realista
   desbordando sobre arena) se leían «pegadas/montadas», más oscuras
   que la pradera y de otro estilo: ELIMINADAS del estampado. No hay
   piezas claras que encajen: las 16 eran del mismo estilo oscuro
   semi-realista. La costa queda con la base buena (pincel continuo
   del juego normal), que es lo que sí me gustó.
   Modos con ?terreno=: base (defecto, sin piezas) | autotile
   (prueba anterior rechazada, solo para comparar). ?terreno=piezas
   se acepta por compatibilidad y equivale a base. */
'use strict';
const PRUEBAS_MODO=(()=>{try{const m=new URLSearchParams(location.search).get('terreno');
 return m==='autotile'?'autotile':'base'}catch(e){return 'base'}})();
window.__pruebasModo=PRUEBAS_MODO;
/* Sin estampado: las piezas semi-realistas fueron eliminadas. */
function paintBordePPChunk(cx,cy){return false}
/* Barra «PRUEBAS · BASE SIN PIEZAS / AUTOTILE» retirada por (2026-12-17): ya no se crea ningún aviso ni botón en la
   interfaz. El modo autotile queda inalcanzable desde la interfaz
   (solo con ?terreno=autotile manual en la URL, sin rastro visible);
   por defecto siempre base. */
