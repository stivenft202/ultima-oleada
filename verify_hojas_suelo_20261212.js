const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs = require('fs');
const DIR = '/home/hatch/workspace/piloto_subterraneo_2026-12-05/verify_hojas_suelo_20261212';
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: DIR, size: { width: 1280, height: 720 } },
  });
  const page = await ctx.newPage();
  const errors = [], results = [];
  const check = (n, ok, extra) => { results.push({ n, ok: !!ok, extra }); console.log((ok ? 'OK  ' : 'FAIL') + ' ' + n + (extra ? ' :: ' + JSON.stringify(extra) : '')); };
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file:///home/hatch/workspace/piloto_subterraneo_2026-12-05/dist/ultima-oleada.html');
  await page.waitForTimeout(1800);

  // Partida en pradera a mediodía soleado, modo DIOS, evento forzado botón 13
  const setup = await page.evaluate(() => {
    newGame(20261212, 'aleatorio', 'supervivencia');
    let spot = null, best = -1;
    for (let y = 6; y < MH - 6; y++) for (let x = 6; x < MW - 6; x++) {
      if (biomeAt(x, y) === 0 && WALK_T.includes(M[y][x]) && M[y][x] !== 20) {
        let open = 0;
        for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++)
          if (M[y + dy] && WALK_T.includes(M[y + dy][x + dx]) && biomeAt(x + dx, y + dy) === 0) open++;
        if (open > best) { best = open; spot = [x, y, open]; }
      }
    }
    P.x = spot[0] * T + 16; P.y = spot[1] * T + 16;
    camX = P.x - VW / 2; camY = P.y - VH / 2; chunkCache.clear();
    gameMin = 780; setWeather('sunny'); calmMode = true;
    godMode = true; godNoclip = true; syncGodBadge();
    godBarAction(13);
    return { spot, px: P.x, py: P.y, biome: biomeAt(spot[0], spot[1]), active: leafEv.active, spawnLeft: leafEv.spawnLeft };
  });
  console.log('setup', setup);
  await page.waitForTimeout(6500);
  const air1 = await page.evaluate(() => ({ total: leaves.length, aire: leaves.filter(l => l.h > 0).length, suelo: leaves.filter(l => l.h <= 0).length }));
  check('botón DIOS 13: evento forzado, hojas en el aire', air1.aire > 0, air1);
  await page.screenshot({ path: DIR + '/1_hojas_en_el_aire.png' });

  // Hoja en el aire sobre el personaje (posición puesta a mano, dibujo real):
  // debe verse ENCIMA del sprite.
  await page.evaluate(() => {
    const L = leaves.find(l => l.h > 0);
    if (L) { L.x = P.x; L.y = P.y + 20; L.h = 30; L.fall = 1; L.alpha = 1; L.age = 5; }
  });
  await page.waitForTimeout(350);
  await page.screenshot({ path: DIR + '/2_hoja_aire_sobre_personaje.png' });

  // Acelerar el aterrizaje (solo bajar la altura; el aterrizaje y el
  // quedarse en el suelo son el código real) y esperar a que caigan.
  await page.evaluate(() => { leaves.forEach((L, i) => { if (L.h > 0) L.h = Math.min(L.h, 3 + (i % 6)); L.fall = Math.max(L.fall, 9); }); leafEv.spawnLeft = 0; });
  await page.waitForTimeout(2500);
  const landed = await page.evaluate(() => leaves.filter(l => l.h <= 0).map(l => ({ x: Math.round(l.x), y: Math.round(l.y), alpha: +l.alpha.toFixed(2) })));
  check('las hojas aterrizan y quedan en el suelo', landed.length >= 3, { suelo: landed.length });
  await page.screenshot({ path: DIR + '/3_hojas_en_el_suelo.png' });

  // Permanencia: 7 s mirándolas (antes se desvanecían a los 2,5 s)
  await page.waitForTimeout(7000);
  const still = await page.evaluate(() => leaves.filter(l => l.h <= 0).map(l => ({ x: Math.round(l.x), y: Math.round(l.y), alpha: +l.alpha.toFixed(2), groundT: +l.groundT.toFixed(1) })));
  const sameSpot = landed.every(a => still.some(b => b.x === a.x && b.y === a.y));
  check('tras 7 s mirándolas siguen ahí, sin desvanecerse (alpha=1)', still.length === landed.length && sameSpot && still.every(b => b.alpha >= 0.99), { antes: landed.length, despues: still.length, groundTmax: Math.max(...still.map(b => b.groundT)) });
  await page.screenshot({ path: DIR + '/4_siguen_ahi_7s_despues.png' });

  // Pisar una hoja del suelo: personaje encima, hoja BAJO los pies (zoom)
  const step = await page.evaluate(() => {
    const g = leaves.filter(l => l.h <= 0).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
    // dos hojas más junto a los pies para que se lea el pisado
    const others = leaves.filter(l => l.h <= 0 && l !== g).slice(0, 2);
    others.forEach((l, i) => { l.x = g.x + (i ? 16 : -16); l.y = g.y + 4; });
    P.x = g.x; P.y = g.y + 3; camX = P.x - VW / 2; camY = P.y - VH / 2;
    if (typeof setCamZoom === 'function') setCamZoom(3);
    return { leaf: { x: Math.round(g.x), y: Math.round(g.y) }, px: Math.round(P.x), py: Math.round(P.y) };
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: DIR + '/5_pisando_hojas_bajo_los_pies.png' });
  const stepStill = await page.evaluate(() => leaves.filter(l => l.h <= 0).length);
  check('pisándolas no desaparecen', stepStill >= 3, { suelo: stepStill, step });

  // Alejarse fuera de vista: ahí sí desaparecen
  await page.evaluate(() => {
    if (typeof setCamZoom === 'function') setCamZoom(0);
    P.x = Math.min(MW * T - 200, P.x + 1100); P.y = Math.min(MH * T - 200, P.y + 600);
    camX = P.x - VW / 2; camY = P.y - VH / 2; chunkCache.clear();
  });
  await page.waitForTimeout(1500);
  const away = await page.evaluate(() => ({ suelo: leaves.filter(l => l.h <= 0).length, total: leaves.length }));
  check('al alejarse fuera de vista, las hojas del suelo desaparecen', away.suelo === 0, away);
  await page.screenshot({ path: DIR + '/6_lejos_ya_no_estan.png' });

  // Volver al sitio: ya no están (se limpiaron fuera de vista)
  await page.evaluate((s) => { P.x = s.leaf.x; P.y = s.leaf.y; camX = P.x - VW / 2; camY = P.y - VH / 2; chunkCache.clear(); }, step);
  await page.waitForTimeout(900);
  const back = await page.evaluate(() => leaves.filter(l => l.h <= 0).length);
  check('al volver al sitio ya no están', back === 0, { suelo: back });
  await page.screenshot({ path: DIR + '/7_de_vuelta_sin_hojas.png' });

  // Tope y limpieza: primero fuera de vista, visible solo en caso extremo
  const cap = await page.evaluate(() => {
    const mk = (x, y, gt) => ({ x, y, h: 0, fall: 9, vy: 0, age: 10, groundT: gt, alpha: 1, variant: 0, size: 22, ph: 1, rot: 0, rotV: 0, swayF: 1.5, restX: 0, restRot: 0, restFrame: 0 });
    // 145 en suelo: 10 viejas fuera de vista + 135 a la vista -> salen las de fuera
    leaves = [];
    for (let i = 0; i < 10; i++) leaves.push(mk(camX - 500 - i * 10, camY - 400, 100 + i));
    for (let i = 0; i < 135; i++) leaves.push(mk(camX + 20 + (i % 15) * ((VW - 40) / 15), camY + 20 + Math.floor(i / 15) * ((VH - 40) / 9), i));
    leafGroundPrune();
    const r1 = { total: leaves.length, visibles: leaves.filter(l => leafOnScreen(l)).length, max: LEAF_GROUND_MAX };
    // 150 TODAS a la vista -> tope duro retira las 10 más viejas visibles
    leaves = [];
    for (let i = 0; i < 150; i++) leaves.push(mk(camX + 20 + (i % 15) * ((VW - 40) / 15), camY + 20 + Math.floor(i / 15) * ((VH - 40) / 10), i));
    leafGroundPrune();
    const r2 = { total: leaves.length, groundTmax: Math.max(...leaves.map(l => l.groundT)) };
    // Lluvia durante el evento: la del suelo no se desvanece
    leaves = [mk(P.x + 30, P.y + 20, 5)]; leaves[0].fade = 0.4;
    leafEv.fading = true; leafEv.active = 0;
    for (let i = 0; i < 30; i++) leafTick(0.1);
    const r3 = { suelo: leaves.filter(l => l.h <= 0).length, alpha: leaves[0] ? +leaves[0].alpha.toFixed(2) : null };
    leaves = []; leafEv.fading = false;
    return { r1, r2, r3 };
  });
  check('tope: con hojas fuera de vista, la limpieza sale de ahí y ninguna visible se retira', cap.r1.total === cap.r1.max && cap.r1.visibles === 135, cap.r1);
  check('tope duro: 150 visibles -> quedan 140, salen las más viejas (caso extremo)', cap.r2.total === 140 && cap.r2.groundTmax === 139, cap.r2);
  check('si el evento se corta (lluvia), la hoja en el suelo no se desvanece y recupera opacidad', cap.r3.suelo === 1 && cap.r3.alpha >= 0.99, cap.r3);

  check('cero errores de consola/página', errors.length === 0, errors);
  fs.writeFileSync(DIR + '/resultado.json', JSON.stringify({ results, errors, setup, landed, still }, null, 1));
  await ctx.close();
  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(failed.length ? 'FALLARON: ' + failed.map(f => f.n).join(' | ') : 'TODO OK (' + results.length + ' comprobaciones)');
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
