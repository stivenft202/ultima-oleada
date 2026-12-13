/* Sprites EXACTOS recortados de la imagen IA de referencias
   (referencias-kit-modular-corregidas5.png), fondo quitado. */
const PILOT_SPRITES={};
const _mkPilotImg=src=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=src;return i};
PILOT_SPRITES.comercial=_mkPilotImg('__ASSET__images/pilot/comercial.png__');
PILOT_SPRITES.industrial=_mkPilotImg('__ASSET__images/pilot/industrial.png__');
PILOT_SPRITES.oficinas=_mkPilotImg('__ASSET__images/pilot/oficinas.png__');
PILOT_SPRITES.apartamentos=_mkPilotImg('__ASSET__images/pilot/apartamentos.png__');
PILOT_SPRITES.perfil=_mkPilotImg('__ASSET__images/pilot/perfil.png__');
PILOT_SPRITES.perfilCasa=_mkPilotImg('__ASSET__images/pilot/perfilCasa.png__');
PILOT_SPRITES.casaRojo=_mkPilotImg('__ASSET__images/pilot/casaRojo.png__');
PILOT_SPRITES.casaAzul=_mkPilotImg('__ASSET__images/pilot/casaAzul.png__');
PILOT_SPRITES.casaVerde=_mkPilotImg('__ASSET__images/pilot/casaVerde.png__');
PILOT_SPRITES.casaGris=_mkPilotImg('__ASSET__images/pilot/casaGris.png__');
PILOT_SPRITES.sedan=_mkPilotImg('__ASSET__images/pilot/sedan.png__');
PILOT_SPRITES.camioneta=_mkPilotImg('__ASSET__images/pilot/camioneta.png__');
PILOT_SPRITES.camion=_mkPilotImg('__ASSET__images/pilot/camion.png__');
PILOT_SPRITES.caneca=_mkPilotImg('__ASSET__images/pilot/caneca.png__');
PILOT_SPRITES.barrera=_mkPilotImg('__ASSET__images/pilot/barrera.png__');
PILOT_SPRITES.pallets=_mkPilotImg('__ASSET__images/pilot/pallets.png__');
PILOT_SPRITES.cono=_mkPilotImg('__ASSET__images/pilot/cono.png__');
