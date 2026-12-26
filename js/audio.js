/* audio.js — Sonidos SND (assets/audio/) y reproducción de audio.
   Scripts clásicos con globales compartidas: cargar en el orden de index.html. */
/* ---------- AUDIO ---------- */
const SND={punch1:'assets/audio/sounds/punch1.ogg',punch2:'assets/audio/sounds/punch2.ogg',pistolShot:'assets/audio/sounds/pistolShot.ogg',pistolReload:'assets/audio/sounds/pistolReload.ogg',shotgunShot:'assets/audio/sounds/shotgunShot.ogg',shotgunReload:'assets/audio/sounds/shotgunReload.ogg',rifleShot:'assets/audio/sounds/rifle-shot.ogg',subShot:'assets/audio/sounds/subShot.ogg',subReload:'assets/audio/sounds/subReload.ogg',noAmmo:'assets/audio/sounds/noAmmo.ogg',scream1:'assets/audio/sounds/scream1.ogg',scream2:'assets/audio/sounds/scream2.ogg',scream3:'assets/audio/sounds/scream3.ogg',scream4:'assets/audio/sounds/scream4.ogg',grProx1:'assets/audio/sounds/grProx1.ogg',grHurt1:'assets/audio/sounds/grHurt1.ogg',grProx2:'assets/audio/sounds/grProx2.ogg',grHurt2:'assets/audio/sounds/grHurt2.ogg',grProx3:'assets/audio/sounds/grProx3.ogg',grHurt3:'assets/audio/sounds/grHurt3.ogg',grProx4:'assets/audio/sounds/grProx4.ogg',grHurt4:'assets/audio/sounds/grHurt4.ogg',click:'assets/audio/sounds/click.ogg',talar1:'assets/audio/sounds/talar01.ogg',talar2:'assets/audio/sounds/talar02.ogg',talar3:'assets/audio/sounds/talar03.ogg',talar4:'assets/audio/sounds/talar04.ogg',minar1:'assets/audio/sounds/minar1.ogg',minar2:'assets/audio/sounds/minar2.ogg',minar3:'assets/audio/sounds/minar3.ogg',pickupCard:'assets/audio/sounds/pickup-card03.ogg',treeFall:'assets/audio/sounds/tree-fall.ogg',flashlight:'assets/audio/sounds/flashlight.ogg',mechero:'assets/audio/sounds/mechero.ogg',dinamita_explosion:'assets/audio/sounds/dinamita_explosion.ogg',dinamita_encender:'assets/audio/sounds/dinamita_encender.ogg',granada_lanzar:'assets/audio/sounds/granada_lanzar.ogg',granada_explosion:'assets/audio/sounds/granada_explosion.ogg', /* sonido de explosion de granada que deje en sounds, convertido a ogg */katana_aire:'assets/audio/sounds/katana_aire.ogg',machete_aire:'assets/audio/sounds/machete_aire.ogg',cuchillo_aire:'assets/audio/sounds/cuchillo_aire.ogg', /* machete/cuchillo al aire candidatos 1 de "Whoosh 01" y "Whoosh 02" velcronator Freesound 733888/733889 CC0 */ /* katana al aire candidato 3 de "Swosh Sword Swing" qubodup Freesound 59992 CC0 */hitWood:'assets/audio/sounds/hit-wood.ogg',breakWood1:'assets/audio/sounds/break-wood1.ogg',breakWood2:'assets/audio/sounds/break-wood2.ogg',doorOpen:'assets/audio/sounds/door-open.ogg',doorClose:'assets/audio/sounds/door-close.ogg',puertaMetalCerrada1:'assets/audio/sounds/puerta_metal_cerrada1.ogg',puertaAbrir1:'assets/audio/sounds/puerta_abrir1.ogg',stepTile1:'assets/audio/sounds/step_tile1.ogg',stepTile2:'assets/audio/sounds/step_tile2.ogg',stepGrass1:'assets/audio/sounds/step_grass1.ogg',stepGrass2:'assets/audio/sounds/step_grass2.ogg',stepDirt1:'assets/audio/sounds/step_dirt1.ogg',stepDirt2:'assets/audio/sounds/step_dirt2.ogg',limpiarSangre:'assets/audio/sounds/limpiar_sangre.ogg',zombieGrowl1:'assets/audio/sounds/zombie_growl1.ogg',zombieGrowl2:'assets/audio/sounds/zombie_growl2.ogg',zombieGrowl3:'assets/audio/sounds/zombie_growl3.ogg',zombieGrowl4:'assets/audio/sounds/zombie_growl4.ogg',zombieHerido1:'assets/audio/sounds/zombie_herido1.ogg',zombieHerido2:'assets/audio/sounds/zombie_herido2.ogg',hombreHerido1:'assets/audio/sounds/hombre_herido1.ogg',hombreHerido2:'assets/audio/sounds/hombre_herido2.ogg',mujerHerida1:'assets/audio/sounds/mujer_herida1.ogg',mujerHerida2:'assets/audio/sounds/mujer_herida2.ogg',mujerHerida3:'assets/audio/sounds/mujer_herida3.ogg',screamFemale1:'assets/audio/sounds/scream1_female.ogg',screamFemale2:'assets/audio/sounds/scream2_female.ogg',
/* Lanzar granada verde:
   "Grenade Throw" de ryanconway (Freesound 161622), CC BY 4.0,
   crédito obligatorio (ver assets/CREDITS.txt); pin + lanzamiento,
   recorte 0-1,05 s antes de la explosión del original. */
/* Armas nuevas 2026-12-11 (Freesound, 20 CC0 + machete_corte CC-BY Jagadamba:
   crédito necesario si se distribuye; ver FUENTES_Y_LICENCIAS_ARMAS_NUEVAS.txt) */
machete_corte:'assets/audio/sounds/machete_corte.ogg',bate_golpe:'assets/audio/sounds/bate_golpe.ogg',bate_aire2:'assets/audio/sounds/bate_aire_2.ogg',bate_aire3:'assets/audio/sounds/bate_aire_3.ogg',bate_hit_enemigo1:'assets/audio/sounds/bate_hit_enemigo_1.ogg',bate_hit_animal1:'assets/audio/sounds/bate_hit_animal1.ogg',bate_hit_animal2:'assets/audio/sounds/bate_hit_animal2.ogg',/* Martillo y pico contra animal (2026-12-20, candidatos que elegi: martillo 2 y pico 3 de Freesound, CC0; ver CREDITS.txt). Solo suenan al impactar un animal. */martillo_hit_animal:'assets/audio/sounds/martillo_hit_animal.ogg',pico_hit_animal:'assets/audio/sounds/pico_hit_animal.ogg',ballesta_disparo:'assets/audio/sounds/ballesta_disparo.ogg',ballesta_recarga:'assets/audio/sounds/ballesta_recarga.ogg',revolver_disparo:'assets/audio/sounds/revolver_disparo.ogg',revolver_recarga:'assets/audio/sounds/revolver_recarga.ogg',fusil_caza_disparo:'assets/audio/sounds/fusil_caza_disparo.ogg',fusil_caza_recarga:'assets/audio/sounds/fusil_caza_recarga.ogg',ametralladora_disparo:'assets/audio/sounds/ametralladora_disparo.ogg',ametralladora_recarga:'assets/audio/sounds/ametralladora_recarga.ogg',bengala_disparo:'assets/audio/sounds/bengala_disparo.ogg',hacha_combate:'assets/audio/sounds/hacha_combate.ogg',katana_corte:'assets/audio/sounds/katana_corte.ogg',escopeta_recortada_disparo:'assets/audio/sounds/escopeta_recortada_disparo.ogg',escopeta_recortada_recarga:'assets/audio/sounds/escopeta_recortada_recarga.ogg',lanzallamas_encendido:'assets/audio/sounds/lanzallamas_encendido.ogg',lanzallamas_llama:'assets/audio/sounds/lanzallamas_llama.ogg',lanzallamas_loop:'assets/audio/sounds/lanzallamas_loop.ogg',lanzacohetes_lanzamiento:'assets/audio/sounds/lanzacohetes_lanzamiento.ogg',lanzacohetes_explosion:'assets/audio/sounds/lanzacohetes_explosion.ogg',lanzacohetes_recarga:'assets/audio/sounds/lanzacohetes_recarga.ogg',lanzallamas_recarga:'assets/audio/sounds/lanzallamas_recarga.ogg',cuchillo_caza:'assets/audio/sounds/cuchillo_caza.ogg',
/* Fogata encendida (2026-12-12): "Campfire 02" de HECKFRICKER, CC0,
   loop real de 60 s que elegí (ver CREDITS.txt). */
fogata:'assets/audio/sounds/fogata.ogg',
/* Horno fundiendo (2026-12-13): "boiler room, furnace ambience, coal
   crackling through open door" de be_a_hero_not_a_patriot
   (Freesound 460775, CC0), grabación real, loop 30 s con crossfade. */
hornoFundicion:'assets/audio/sounds/horno_fundicion.ogg',
/* Caja/cofre colocables (2026-12-13): grabaciones reales CC0 de Freesound,
   recortadas a 0,850 s y 1,000 s (ver CREDITS.txt). */
cajaAbrir:'assets/audio/sounds/caja_abrir.ogg',cofreAbrir:'assets/audio/sounds/cofre_abrir.ogg',
/* Mesa/horno al abrir (2026-12-14): martillo en madera "nailing.wav" y puerta de horno "furnace_open.wav", ambos de Mihacappy, CC0, recortes de 0,900 s y 1,000 s (ver CREDITS.txt). */
mesaMartillo:'assets/audio/sounds/mesa_martillo.ogg',yunqueMartillo:'assets/audio/sounds/yunque_martillo.ogg',hornoAbrir:'assets/audio/sounds/horno_abrir.ogg',
/* Cocina al abrir: "pot-lid" de BogumilaMerc, Freesound 835823, CC0,
   recorte de 1,000 s (ver CREDITS.txt). */
cocinaOlla:'assets/audio/sounds/cocina_olla.ogg',
/* Descartar objeto (2026-12-18, candidato 2 que elegí): "Throwing
   something into a bin" de JaredPaulOW (Freesound 595074), CC0,
   1,00 s, tirado a la caneca con rebote. */
descartar:'assets/audio/sounds/descartar.ogg',
/* Hacha de combate al aire: hacha_swing.ogg que dejé en la carpeta
   sounds de Drive; suena solo si el hachazo no golpea nada. */
hacha_swing:'assets/audio/sounds/hacha_swing.ogg',
/* Hacha de combate golpeando enemigo (candidato 1 que elegí):
   "Chop Off Head With Axe" de Smice_6, Freesound 536528, CC0,
   1,05 s; nunca suena junto al swing del aire. */
hacha_golpe:'assets/audio/sounds/hacha_golpe.ogg',
/* Mapa grande (2026-12-15): "Unfold a map" de Breviceps (Freesound 447931, CC0), grabación real de desplegar un mapa de papel, 1,422 s (ver CREDITS.txt). */
mapaAbrir:'assets/audio/sounds/mapa_abrir.ogg',rads1:'assets/audio/sounds/rads1.ogg',rads2:'assets/audio/sounds/rads2.ogg',hombreTos1:'assets/audio/sounds/hombre_tos1.ogg',mujerTos1:'assets/audio/sounds/mujer_tos1.ogg',
/* Meteorito (2026-12-12): entrada "meteor flyby" de humanoide9000
   (Freesound 329029, CC0, recorte 4,6-6,8 s); impacto derivado de
   "Large explosion" de SamsterBirdies (Freesound 592000, CC0). */
meteorito_entrada:'assets/audio/sounds/meteorito_entrada.ogg',meteorito_impacto:'assets/audio/sounds/meteorito_impacto.ogg',
/* Sonidos que dejé en la carpeta sounds de Drive (2026-12-13):
   pick_item1 y money venían en MP3 y se convirtieron a OGG Vorbis;
   weapon_pickup e item_pickup1 ya eran OGG. */
pick_item1:'assets/audio/sounds/pick_item1.ogg',weapon_pickup:'assets/audio/sounds/weapon_pickup.ogg',item_pickup1:'assets/audio/sounds/item_pickup1.ogg',money:'assets/audio/sounds/money.ogg',
/* Mordeduras de zombi que dejé en la carpeta sounds de Drive:
   zombie_bite1.ogg (1,64 s) y zombie_bite2.ogg (1,86 s), Ogg Vorbis
   reales; suenan al azar al contacto cuerpo a cuerpo, no siempre
   (ver sZombieBite en sfx.js). */
zombieBite1:'assets/audio/sounds/zombie_bite1.ogg',zombieBite2:'assets/audio/sounds/zombie_bite2.ogg',aranaAtaque:'assets/audio/sounds/arana_ataque.ogg',aranaMuerte:'assets/audio/sounds/arana_muerte.ogg',aranaEscupir:'assets/audio/sounds/arana_escupir.ogg',serpSiseo:'assets/audio/sounds/serpiente_siseo.ogg',serpMordida:'assets/audio/sounds/serpiente_mordida.ogg',serpMuerte:'assets/audio/sounds/serpiente_muerte.ogg',rataChillido:'assets/audio/sounds/rata_chillido.ogg',rataMordida:'assets/audio/sounds/rata_mordida.ogg',rataMuerte:'assets/audio/sounds/rata_muerte.ogg',
/* Cajas destruibles de madera: hit_wood1 y destroy_wood1 son los
   sonidos que deje en la carpeta sounds de Drive, convertidos de MP3
   a OGG. La destruccion alterna destroy_wood1 con los candidatos 2
   (Bertsz, CC0) y 3 (AleXZavesa, CC BY 4.0) de Freesound. El puno
   contra la caja es temporal, sintetizado por mi con golpe seco,
   resonancia de panel hueco y crujidos de astillas, mientras elijo
   el definitivo. Ver assets/CREDITS.txt. */
cajaPuno:'assets/audio/sounds/caja_puno_temporal.ogg',cajaArma:'assets/audio/sounds/hit_wood1.ogg',
cajaDestruccion:'assets/audio/sounds/destroy_wood1.ogg',
cajaDestruccion2:'assets/audio/sounds/caja_destruccion2.ogg',
cajaDestruccion3:'assets/audio/sounds/caja_destruccion3.ogg',
/* Paloma gris: grabaciones reales de 5ro4 en Freesound, CC0
   (arrullo 701282 recorte 19,7-24,6 s; aleteo 701283). */
palomaArrullo:'assets/audio/sounds/paloma_arrullo.ogg',
palomaAleteo:'assets/audio/sounds/paloma_aleteo.ogg',
/* Enjambre real en bucle: "Intense Angry Bee Swarm (stereo)" de RealSquink, Freesound 788025, CC0; recorte 25-37 s con crossfade (ver assets/CREDITS.txt). */
abejasZumbido:'assets/audio/sounds/abejas_zumbido.ogg',botellaLlenarRio:'assets/audio/sounds/botella_llenar_rio.ogg'};
let AC,out,outMusic,outAmb,mute=false;
const ac=()=>{if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();const cm=AC.createDynamicsCompressor();out=AC.createGain();out.gain.value=mute?0:vol;out.connect(cm);cm.connect(AC.destination);outMusic=AC.createGain();outMusic.gain.value=mute?0:volMusic;outMusic.connect(cm);outAmb=AC.createGain();outAmb.gain.value=mute?0:volAmb;outAmb.connect(cm);const dl=AC.createDelay(),fb=AC.createGain(),wt=AC.createGain();dl.delayTime.value=.14;fb.gain.value=.28;wt.gain.value=.16;out.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wt);wt.connect(cm);
 const n=AC.sampleRate*2,b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),o=AC.createOscillator(),og=AC.createGain();s.buffer=b;s.loop=true;f.type='lowpass';f.frequency.value=380;g.gain.value=.05;ambG=g;s.connect(f);f.connect(g);g.connect(outAmb);s.start();o.type='sine';o.frequency.value=48;og.gain.value=.05;ambOG=og;o.connect(og);og.connect(outAmb);o.start();const nb=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),na=nb.getChannelData(0);for(let i=0;i<na.length;i++)na[i]=Math.random()*2-1;const rs=AC.createBufferSource();rs.buffer=nb;rs.loop=true;const rf=AC.createBiquadFilter();rf.type='lowpass';rf.frequency.value=1400;const rg=AC.createGain();rg.gain.value=0;rainG=rg;rs.connect(rf);rf.connect(rg);rg.connect(AC.destination);rs.start();if(typeof setRainSound==='function')setRainSound()}try{const _rp=AC.resume();if(_rp&&_rp.catch)_rp.catch(()=>{})}catch(e){}};
function tn(f,d,ty,v,f2,dest){if(!AC||mute)return;if(AC.state!=='running'&&typeof reviveAudio==='function')reviveAudio(false);const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(dest||out||AC.destination);o.start();o.stop(t+d)}
/* Ruido reutilizable: un solo buffer de 2 s creado una vez; cada llamada
   reproduce un tramo con offset aleatorio y la misma envolvente lineal
   decreciente (antes el buffer se creaba y rellenaba en cada llamada). */
let _nzBuf=null,_nzVoices=0;
function nz(d,v,f,ty,dest){if(!AC||mute)return;if(AC.state!=='running'&&typeof reviveAudio==='function')reviveAudio(false);if(_nzVoices>=32)return;
 if(!_nzBuf){const n=AC.sampleRate*2|0;_nzBuf=AC.createBuffer(1,n,AC.sampleRate);const a=_nzBuf.getChannelData(0);for(let i=0;i<n;i++)a[i]=Math.random()*2-1}
 const t=AC.currentTime,s=AC.createBufferSource(),g=AC.createGain(),fl=AC.createBiquadFilter();
 fl.frequency.value=f;fl.type=ty||'lowpass';s.buffer=_nzBuf;
 g.gain.setValueAtTime(v,t);g.gain.linearRampToValueAtTime(0,t+d);
 s.connect(fl);fl.connect(g);g.connect(dest||out||AC.destination);
 _nzVoices++;s.onended=()=>{_nzVoices--;try{s.disconnect();fl.disconnect();g.disconnect()}catch(e){}};
 s.start(t,Math.random()*Math.max(0,2-d),d)}