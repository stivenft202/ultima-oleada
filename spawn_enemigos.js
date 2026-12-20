/* spawn_enemigos.js — Mi invocador de enemigos para pruebas.
   NO forma parte del juego: lo cargo solo en las sondas de
   verificacion (o pegandolo en la consola) para invocar cualquier
   enemigo y variante en cualquier punto del mapa y bioma, y probar
   colisiones y capas contra arboles, objetos, muros y demas.
   Uso: spawnEnemigo('aranaMadre', x, y) devuelve el enemigo creado.
   Claves: zombi1..zombi6, corredor, gordo, tanque, escupidor,
   explosivo, jefe, aranaMadre, aranaArena, serpVerde, serpCoral,
   boa, rata, rataMutante, escorpionDorado, escorpionNegro, cangrejo.
   limpiarSpawns() retira todo lo invocado por este script. */
(function(){
 let n=0;
 const id=()=>'spawn:'+(++n);
 function nidoAnimal(nidos,crear,tipo,x,y){
  const nd={id:id(),tipo,x,y,cueva:-1};
  nidos.push(nd);
  const e=crear(nd);
  e.hx=x;e.hy=y;
  return e;
 }
 window.spawnEnemigo=function(clave,x,y){
  const zombi=(t,variante)=>{spawnZAt(x,y,t);const e=Z[Z.length-1];
   if(variante)e.variante=variante;e.hp=99999;return e};
  switch(clave){
   case 'zombi1':case 'zombi2':case 'zombi3':
   case 'zombi4':case 'zombi5':case 'zombi6':
    return zombi(0,+clave.slice(5));
   case 'corredor':return zombi(1);
   case 'gordo':return zombi(2);
   case 'tanque':return zombi(3);
   case 'escupidor':return zombi(4);
   case 'jefe':return zombi(5);
   case 'explosivo':return zombi(6);
   case 'aranaMadre':case 'aranaArena':{
    aranaGenerarNidos();
    const e=nidoAnimal(AranaNidos,aranaNueva,
     clave==='aranaMadre'?'madre':'arena',x,y);
    e.estado='idle';e.aggro=true;Aranas.push(e);return e}
   case 'serpVerde':case 'serpCoral':case 'boa':{
    serpGenerarNidos();
    const tipo=clave==='boa'?'boa':clave==='serpVerde'?'verde':'coral';
    const e=nidoAnimal(SerpNidos,serpNueva,tipo,x,y);
    e.estado='idle';e.aggro=true;Serpientes.push(e);return e}
   case 'rata':case 'rataMutante':{
    rataGenerarNidos();
    const e=nidoAnimal(RataNidos,rataNueva,
     clave==='rata'?'comun':'mutante',x,y);
    e.estado='idle';e.aggro=true;Ratas.push(e);return e}
   case 'escorpionDorado':case 'escorpionNegro':{
    if(!EscorpionNidos.length)escGenerarNidos();
    const e=nidoAnimal(EscorpionNidos,escNuevo,
     clave==='escorpionDorado'?'dorado':'negro',x,y);
    e.estado='idle';e.aggro=true;Escorpiones.push(e);return e}
   case 'cangrejo':{
    const c={x,y,sp:.8,ph:0,zona:'playa'};
    crabs.push(c);crabInit(c,crabs.length-1);return c}
   default:throw new Error('clave desconocida: '+clave);
  }
 };
 window.limpiarSpawns=function(){
  const fuera=a=>a.filter(e=>!(e.id&&String(e.id).startsWith('spawn:')));
  if(typeof Aranas!=='undefined'){Aranas=fuera(Aranas);AranaNidos=fuera(AranaNidos||[])}
  if(typeof Serpientes!=='undefined'){Serpientes=fuera(Serpientes);SerpNidos=fuera(SerpNidos||[])}
  if(typeof Ratas!=='undefined'){Ratas=fuera(Ratas);RataNidos=fuera(RataNidos||[])}
  if(typeof Escorpiones!=='undefined'){Escorpiones=fuera(Escorpiones);EscorpionNidos=fuera(EscorpionNidos||[])}
 };
 window.SPAWN_CLAVES=['zombi1','zombi2','zombi3','zombi4','zombi5','zombi6',
  'corredor','gordo','tanque','escupidor','explosivo','jefe',
  'aranaMadre','aranaArena','serpVerde','serpCoral','boa',
  'rata','rataMutante','escorpionDorado','escorpionNegro','cangrejo'];
})();
