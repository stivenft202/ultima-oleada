/* ============================================================
   APRENDIZAJE DE HORDAS ------------------------------------------------------------
   En plastilina: días 1-5 la horda viene al azar como siempre.
   Desde el día 6, solo en NORMAL y DIFÍCIL, la horda "anota"
   cositas de tu base (qué lado es de madera y cuál de hierro,
   dónde hay antorchas, dónde están las puertas y por dónde
   sueles defender) y ataca con estrategia. La estrategia se
   sortea y dura 3 días (6-8, 9-11, 12-14...). Cada noche desde
   el día 6 también se sortean la hora de llegada, la de
   retirada y la cantidad (modula el plan, no lo dispara).
   SIN carteles ni avisos: sorpresa total.
   Justicia: nunca más del 60 % por un solo lado, la preferencia
   crece despacio desde el día 6, el día de respiro sigue
   existiendo y ningún zombi nace dentro de la base cercada.
   Rendimiento: el escaneo de la base corre UNA vez por noche
   (recorre solo los muros/puertas colocados, no todo el mapa);
   por fotograma solo se suma un contador de defensa.
   ============================================================ */
'use strict';
/* Lados: 0 norte, 1 este, 2 sur, 3 oeste. */
const HL_SIDES = ['norte', 'este', 'sur', 'oeste'];
const HL_STRATEGIES = ['debil_luego_fuerte', 'debil_y_puertas', 'oscuro', 'menos_defendido', 'rodear'];
const HL_MAT_STR = { madera: 1, piedra: 2.5, ladrillo: 3.75, hierro: 5.8 }; /* según hp de WALL_MAT */
let hordeLearn = null;
function hlFresh() {
  return { night: 0, block: -1, strategy: null, start: 1140, dur: 360, totalMult: 1,
    prevStart: 1140, sides: null, center: null, defend: [0, 0, 0, 0],
    defendMem: [0, 0, 0, 0], boomZones: [], scannedNight: 0 };
}
hordeLearn = hlFresh();
function hlReset() { hordeLearn = hlFresh(); }
function hlActive(nd) {
  nd = nd || (typeof survNightDay === 'function' ? survNightDay() : 1);
  return typeof gameMode !== 'undefined' && gameMode === 'supervivencia' &&
    typeof diff !== 'undefined' && diff !== 'FACIL' && nd >= 6 &&
    !(typeof survRestNight === 'function' && survRestNight(nd));
}
/* Sorteo estable por semilla+bloque: guardar/cargar no cambia la
   estrategia del bloque y no se repite la del bloque anterior. */
function hlStrategyForBlock(block) {
  const seed = (typeof mapSeed !== 'undefined' ? mapSeed : 7) >>> 0;
  const pick = b => {
    let h = seed ^ Math.imul(b + 1, 2654435761); h ^= h >>> 13;
    h = Math.imul(h, 1274126177); h ^= h >>> 16;
    return (h >>> 0) % HL_STRATEGIES.length;
  };
  let i = pick(block);
  if (block > 0 && i === pick(block - 1)) i = (i + 1) % HL_STRATEGIES.length;
  return HL_STRATEGIES[i];
}
/* Prepara la noche nd (una vez): estrategia del bloque, horario y
   cantidad sorteados. La llegada tiende a correrse más tarde noche
   a noche (si ayer llegó 21:00, hoy puede llegar 21:40), con azar
   y topes: llegada 19:00-22:00, retirada hasta las 4:00. */
function hlEnsureNight(nd) {
  nd = nd || survNightDay();
  if (!hlActive(nd)) return null;
  if (hordeLearn.night === nd) return hordeLearn;
  /* La defensa anotada la noche anterior pasa a memoria (decae). */
  for (let s = 0; s < 4; s++) {
    hordeLearn.defendMem[s] = hordeLearn.defendMem[s] * .5 + hordeLearn.defend[s];
    hordeLearn.defend[s] = 0;
  }
  const block = Math.floor((nd - 6) / 3);
  hordeLearn.block = block;
  hordeLearn.strategy = hlStrategyForBlock(block);
  const drift = -30 + Math.random() * 120; /* -30..+90 min */
  hordeLearn.start = Math.max(1140, Math.min(1320, Math.round(hordeLearn.prevStart + drift)));
  hordeLearn.prevStart = hordeLearn.start;
  let dur = 300 + Math.random() * 180; /* 5-8 h */
  if (hordeLearn.start + dur > 1680) dur = 1680 - hordeLearn.start; /* retirada máx 4:00 */
  hordeLearn.dur = Math.round(dur);
  hordeLearn.totalMult = .8 + Math.random() * .5; /* 0,8-1,3 del plan */
  hordeLearn.night = nd;
  hordeLearn.scannedNight = 0;
  hordeLearn.boomZones = [];
  return hordeLearn;
}
/* Ventana de la noche: con aprendizaje manda el sorteo; si no, la
   de siempre (la devuelve game.js). */
function hlNightWindow() {
  const nd = survNightDay();
  if (!hlActive(nd)) return null;
  const hl = hlEnsureNight(nd);
  return hl ? { start: hl.start, dur: hl.dur } : null;
}
function hlTotalMult(nd) {
  if (!hlActive(nd)) return 1;
  const hl = hlEnsureNight(nd);
  return hl ? hl.totalMult : 1;
}
/* Lado de un tile respecto al centro de la base. */
function hlSideOf(tx, ty, cx, cy) {
  const dx = tx - cx, dy = ty - cy;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}
/* Escaneo de la base, una vez por noche: recorre solo muros y
   puertas colocados (claves de wallMat) y antorchas colocadas.
   Centro: bandera de base si hay; si no, centro de los muros;
   si no hay base, el jugador (lados relativos a él). */
function hlScanBase() {
  const sides = [0, 1, 2, 3].map(() => ({ walls: 0, str: 0, doors: 0, torches: 0 }));
  let cx = P.x / T, cy = P.y / T;
  const flag = (typeof placedFlags !== 'undefined' ? placedFlags : []).find(f => f.base);
  const keys = Object.keys(typeof wallMat !== 'undefined' ? wallMat : {});
  const tiles = [];
  for (const k of keys) {
    const p = k.split(','), tx = +p[0], ty = +p[1];
    const t = M[ty] && M[ty][tx];
    if (t === 90 || t === 92 || t === 93) tiles.push([tx, ty, t, wallMat[k]]);
  }
  if (flag) { cx = flag.tx; cy = flag.ty; }
  else if (tiles.length) {
    cx = tiles.reduce((s, t) => s + t[0], 0) / tiles.length;
    cy = tiles.reduce((s, t) => s + t[1], 0) / tiles.length;
  }
  for (const [tx, ty, t, mat] of tiles) {
    const s = sides[hlSideOf(tx, ty, cx, cy)];
    if (t === 90) { s.walls++; s.str += HL_MAT_STR[mat] || 1; }
    else { s.doors++; s.str += (HL_MAT_STR[mat] || 1) * .8; }
  }
  for (const tc of (typeof placedTorches !== 'undefined' ? placedTorches : [])) {
    if (tc.cave !== undefined && tc.cave !== -1) continue;
    sides[hlSideOf(tc.tx, tc.ty, cx, cy)].torches++;
  }
  hordeLearn.sides = sides;
  hordeLearn.center = [cx, cy];
  return sides;
}
/* Pesos por lado según la estrategia. progress = fracción de la
   noche ya nacida (para "primero débiles, luego fuertes").
   Tope 60 % por lado y mínimo 5 %: nunca toda la horda por uno.
   La preferencia crece despacio: día 6 suave, plena ~día 12. */
function hlWeights(progress) {
  const nd = survNightDay();
  if (!hordeLearn.sides || hordeLearn.scannedNight !== nd) {
    hlScanBase(); hordeLearn.scannedNight = nd;
  }
  const sides = hordeLearn.sides;
  const avgStr = sides.map(s => (s.walls + s.doors) ? s.str / (s.walls + s.doors) : 0);
  const hasBase = sides.some(s => s.walls + s.doors > 0);
  let score;
  switch (hordeLearn.strategy) {
    case 'oscuro':
      score = sides.map(s => 1 / (1 + s.torches * 1.5) + (hasBase && !(s.walls + s.doors) ? .8 : 0));
      break;
    case 'menos_defendido': {
      const mem = hordeLearn.defendMem, mx = Math.max(1, ...mem);
      score = sides.map((s, i) => 1.2 - mem[i] / mx + (hasBase && !(s.walls + s.doors) ? .5 : 0));
      break;
    }
    case 'rodear':
      score = sides.map(s => 1 + (hasBase && !(s.walls + s.doors) ? .35 : 0));
      break;
    case 'debil_y_puertas':
      /* La mitad del reparto lo decide hlPickSide (grupo puertas);
         aquí el peso es el del grupo muros débiles. */
      score = avgStr.map((a, i) => hasBase && !(sides[i].walls + sides[i].doors) ? 2.2 : 1 / (.4 + a));
      break;
    case 'debil_luego_fuerte':
    default:
      if (progress < .5) score = avgStr.map((a, i) => hasBase && !(sides[i].walls + sides[i].doors) ? 2.2 : 1 / (.4 + a));
      else score = avgStr.map((a, i) => .35 + a * .45 + (sides[i].doors ? .2 : 0));
      break;
  }
  const tot = score.reduce((a, b) => a + b, 0) || 1;
  let w = score.map(s => s / tot);
  const fuerza = Math.min(1, .45 + (nd - 6) * .09); /* gradual */
  w = w.map(x => .25 + (x - .25) * fuerza);
  /* Tope 60 % y mínimo 5 %, renormalizando. */
  for (let it = 0; it < 4; it++) {
    w = w.map(x => Math.max(.05, Math.min(.60, x)));
    const s = w.reduce((a, b) => a + b, 0);
    w = w.map(x => x / s);
  }
  return w;
}
/* Para medir el coste: escaneo + pesos forzados. */
function hlComputeWeights(force) {
  if (force) hordeLearn.scannedNight = 0;
  return hlWeights(.25);
}
function hlPickSide(progress, spawnedCount) {
  const sides = hordeLearn.sides || hlScanBase();
  if (hordeLearn.strategy === 'debil_y_puertas' && spawnedCount % 2 === 1) {
    /* Grupo puertas: lado con más puertas (si hay alguna). */
    let best = -1, bn = 0;
    sides.forEach((s, i) => { if (s.doors > bn) { bn = s.doors; best = i; } });
    if (best >= 0) return best;
  }
  const w = hlWeights(progress);
  let r = Math.random();
  for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) return i; }
  return 3;
}
/* Punto de nacimiento en el lado elegido: ángulo del lado ±35°,
   260-480 px del jugador, caminable, sin bloque y NUNCA dentro
   de la base cercada. Explosivos: zona distinta a los anteriores
   de la noche (se reparten por la base, no todos juntos). */
function hlSpawnPoint(tipo, progress, spawnedCount) {
  const nd = survNightDay();
  if (!hlActive(nd)) return null;
  hlEnsureNight(nd);
  let side;
  if (tipo === 6) {
    const libres = [0, 1, 2, 3].filter(s => !hordeLearn.boomZones.includes(s));
    side = libres.length ? libres[(Math.random() * libres.length) | 0]
      : (Math.random() * 4) | 0;
  } else side = hlPickSide(progress, spawnedCount);
  const baseAng = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][side];
  for (let i = 0; i < 40; i++) {
    const a = baseAng + (Math.random() * 2 - 1) * .61;
    const d = 260 + Math.random() * 220;
    const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d;
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (tx < 1 || ty < 1 || tx >= MW - 1 || ty >= MH - 1) continue;
    if (!WALK_T.includes(M[ty][tx])) continue;
    if (blk(x, y)) continue;
    if (insidePlayerBase(tx, ty)) continue;
    if (tipo === 6 && !hordeLearn.boomZones.includes(side)) hordeLearn.boomZones.push(side);
    return [x, y, side];
  }
  return null;
}
/* Por fotograma solo esto: anotar por qué lado defiende el jugador
   (posición respecto al centro de la base). Barato a propósito. */
function hlTick(dt) {
  if (!hordeLearn.center || !hlActive()) return;
  const s = hlSideOf(P.x / T, P.y / T, hordeLearn.center[0], hordeLearn.center[1]);
  hordeLearn.defend[s] += dt;
}
/* Guardado: estado completo; partidas viejas sin el campo cargan
   con el estado fresco (defecto seguro). */
function hordeLearnState() {
  return { night: hordeLearn.night, block: hordeLearn.block, strategy: hordeLearn.strategy,
    start: hordeLearn.start, dur: hordeLearn.dur, totalMult: hordeLearn.totalMult,
    prevStart: hordeLearn.prevStart, defendMem: hordeLearn.defendMem.slice(),
    boomZones: hordeLearn.boomZones.slice() };
}
function hordeLearnRestore(d) {
  hordeLearn = hlFresh();
  if (!d || typeof d !== 'object') return;
  if (typeof d.night === 'number') hordeLearn.night = d.night;
  if (typeof d.block === 'number') hordeLearn.block = d.block;
  if (HL_STRATEGIES.includes(d.strategy)) hordeLearn.strategy = d.strategy;
  if (typeof d.start === 'number') hordeLearn.start = Math.max(1140, Math.min(1320, d.start));
  if (typeof d.dur === 'number') hordeLearn.dur = Math.max(240, Math.min(540, d.dur));
  if (typeof d.totalMult === 'number') hordeLearn.totalMult = Math.max(.7, Math.min(1.4, d.totalMult));
  if (typeof d.prevStart === 'number') hordeLearn.prevStart = d.prevStart;
  if (Array.isArray(d.defendMem)) hordeLearn.defendMem = [0, 1, 2, 3].map(i => +d.defendMem[i] || 0);
  if (Array.isArray(d.boomZones)) hordeLearn.boomZones = d.boomZones.filter(s => s >= 0 && s <= 3);
}
