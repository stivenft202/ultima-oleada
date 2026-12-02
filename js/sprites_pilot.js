/* sprites_pilot.js — Sprites PILOT_SPRITES recortados de la imagen de referencias; las imágenes viven en assets/images/pilot/.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* Sprites EXACTOS recortados de la imagen IA de referencias
   (referencias-kit-modular-corregidas5.png), fondo quitado. */
const PILOT_SPRITES={};
const _mkPilotImg=src=>{if(typeof Image==='undefined')return null;const i=new Image();i.src=src;return i};
PILOT_SPRITES.comercial=_mkPilotImg('assets/images/pilot/comercial.png');
PILOT_SPRITES.industrial=_mkPilotImg('assets/images/pilot/industrial.png');
PILOT_SPRITES.oficinas=_mkPilotImg('assets/images/pilot/oficinas.png');
PILOT_SPRITES.apartamentos=_mkPilotImg('assets/images/pilot/apartamentos.png');
PILOT_SPRITES.perfil=_mkPilotImg('assets/images/pilot/perfil.png');
PILOT_SPRITES.perfilCasa=_mkPilotImg('assets/images/pilot/perfilCasa.png');
PILOT_SPRITES.casaRojo=_mkPilotImg('assets/images/pilot/casaRojo.png');
PILOT_SPRITES.casaAzul=_mkPilotImg('assets/images/pilot/casaAzul.png');
PILOT_SPRITES.casaVerde=_mkPilotImg('assets/images/pilot/casaVerde.png');
PILOT_SPRITES.casaGris=_mkPilotImg('assets/images/pilot/casaGris.png');
PILOT_SPRITES.sedan=_mkPilotImg('assets/images/pilot/sedan.png');
PILOT_SPRITES.camioneta=_mkPilotImg('assets/images/pilot/camioneta.png');
PILOT_SPRITES.camion=_mkPilotImg('assets/images/pilot/camion.png');
PILOT_SPRITES.caneca=_mkPilotImg('assets/images/pilot/caneca.png');
PILOT_SPRITES.barrera=_mkPilotImg('assets/images/pilot/barrera.png');
PILOT_SPRITES.pallets=_mkPilotImg('assets/images/pilot/pallets.png');
PILOT_SPRITES.cono=_mkPilotImg('assets/images/pilot/cono.png');
