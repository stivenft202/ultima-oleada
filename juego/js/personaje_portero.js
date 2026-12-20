/* personaje_portero.js — Mi portero de personajes.
   Al empezar partida elijo en el creador: clasico o nuevo. Desde
   que doy LISTO, solo el sistema elegido dibuja mi personaje en
   mundo, retrato, ventana, miniatura, muerto y durmiendo; el otro
   queda completamente deshabilitado para esa partida y no hay
   forma de cambiarlo despues. La eleccion viaja en la partida
   guardada (myChar.sistema), asi que al cargar entra solo el
   elegido, sin pestañas. Una partida vieja sin marca es clasica.
   Cuento los dibujos del jugador por sistema para poder probar
   que el deshabilitado no dibuja ni una vez tras confirmar. */
(function(){
'use strict';
let fijado=null; /* sistema bloqueado al confirmar o al cargar */
const conteo={clasico:0,nuevo:0};
function sistema(){
 if(fijado)return fijado;
 return (typeof myChar!=='undefined'&&myChar&&myChar.sistema==='nuevo')
  ?'nuevo':'clasico';
}
function fijar(s){
 fijado=(s==='nuevo')?'nuevo':'clasico';
 conteo.clasico=0;conteo.nuevo=0; /* la evidencia cuenta desde aqui */
 return fijado;
}
function activo(){return sistema()==='nuevo'?window.PersonajeV2:window.PersonajeClasico}
window.PersonajePortero={
 sistema:sistema,
 fijar:fijar,
 conteo:function(){return{clasico:conteo.clasico,nuevo:conteo.nuevo}},
 dibujar:function(c,cx,gy,s,e,o){
  if(o&&o.pl)conteo[sistema()]++;
  return activo().dibujar(c,cx,gy,s,e,o);
 },
 retrato:function(cv,ch){conteo[sistema()]++;return activo().retrato(cv,ch)},
 muerto:function(sx,sy){conteo[sistema()]++;return activo().muerto(sx,sy)},
 caido:function(sx,sy,ojosCerrados){conteo[sistema()]++;return activo().caido(sx,sy,ojosCerrados)},
 durmiendo:function(cx,cy){conteo[sistema()]++;return activo().durmiendo(cx,cy)}
};
})();
