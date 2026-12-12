const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs = require('fs');
const DIR = '/home/hatch/workspace/piloto_subterraneo_2026-12-05/verify_niebla_20261212';
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 },
    recordVideo: { dir: DIR, size: { width: 1280, height: 720 } } });
  const page = await ctx.newPage();
  const errors = [], results = [];
  const check = (n, ok, extra) => { results.push({ n, ok: !!ok, extra }); console.log((ok ? 'OK  ' : 'FAIL') + ' ' + n + (extra ? ' :: ' + JSON.stringify(extra) : '')); };
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('file:///home/hatch/workspace/piloto_subterraneo_2026-12-05/dist/ultima-oleada.html');
  await page.waitForTimeout(1800);

  const setup = await page.evaluate(() => {
    newGame(20261212, 'aleatorio', 'supervivencia');
    // sitio abierto con árboles cerca (pradera/bosque) para ver la niebla entre árboles
    let spot = null, best = -1;
    for (let y = 8; y < MH - 8; y++) for (let x = 8; x < MW - 8; x++) {
      if (!WALK_T.includes(M[y][x]) || M[y][x] === 20) continue;
      let trees = 0, open = 0;
      for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
        const t = M[y + dy] && M[y + dy][x + dx];
        if (t === 2 || t === 3 || t === 21 || t === 22) trees++;
        if (WALK_T.includes(t)) open++;
      }
      const score = Math.min(trees, 14) * 10 + open;
      if (trees >= 5 && open > 120 && score > best) { best = score; spot = [x, y, trees, open]; }
    }
    P.x = spot[0] * T + 16; P.y = spot[1] * T + 16;
    camX = P.x - VW / 2; camY = P.y - VH / 2; chunkCache.clear();
    calmMode = true; godMode = true; godNoclip = true; syncGodBadge();
    godBarAction(14); // niebla forzada, amanecer 06:30 soleado
    return { spot, hora: fmtTime(), weather, banks: fogBanks.length };
  });
  console.log('setup', setup);
  await page.waitForTimeout(4500); // intensidad sube gradual (forzado .25/s)
  const st1 = await page.evaluate(() => ({ intensity: +fogEv.intensity.toFixed(2), banks: fogBanks.length, hora: fmtTime() }));
  check('botón DIOS 14: niebla forzada al amanecer, bancos creados', st1.banks > 0 && st1.banks <= 10 && st1.intensity > 0.5, st1);
  await page.screenshot({ path: DIR + '/1_niebla_amanecer.png' });

  // Caminar entre los bancos (teclas reales)
  await page.keyboard.down('KeyD'); await page.waitForTimeout(2600); await page.keyboard.up('KeyD');
  await page.keyboard.down('KeyS'); await page.waitForTimeout(1800); await page.keyboard.up('KeyS');
  await page.screenshot({ path: DIR + '/2_caminando_entre_niebla.png' });
  const drift = await page.evaluate(() => fogBanks.map(b => Math.round(b.x)));
  await page.waitForTimeout(2000);
  const drift2 = await page.evaluate(() => fogBanks.map(b => Math.round(b.x)));
  check('los bancos derivan lento con el viento', drift2.some((x, i) => x > drift[i]), { antes: drift.slice(0, 3), despues: drift2.slice(0, 3) });

  // Zombi emergiendo de un banco: nace dentro de la niebla y camina hacia el jugador
  await page.evaluate(() => {
    const b = fogBanks.slice().sort((a, c) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(c.x - P.x, c.y - P.y))[0];
    // zombi normal a la derecha, dentro del banco más cercano
    spawnZAt(P.x + 260, P.y + 30, 0);
    calmMode = false;
  });
  await page.waitForTimeout(3500);
  const zst = await page.evaluate(() => ({ zombies: Z.filter(z => !z.dead).length,
    zx: Z[0] ? Math.round(Z[0].x - P.x) : null }));
  check('zombi presente emergiendo de la niebla', zst.zombies >= 1, zst);
  await page.screenshot({ path: DIR + '/3_zombi_emerge_niebla.png' });
  await page.keyboard.down('KeyA'); await page.waitForTimeout(2000); await page.keyboard.up('KeyA');
  await page.screenshot({ path: DIR + '/4_niebla_entre_arboles.png' });

  // FPS de la prueba (entorno headless, no la PC de Stiven)
  const fps = await page.evaluate(() => new Promise(res => {
    let n = 0; const t0 = performance.now();
    const loop = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(loop); else res(Math.round(n / ((performance.now() - t0) / 1000))); };
    requestAnimationFrame(loop);
  }));
  console.log('FPS entorno prueba:', fps);

  // Reglas en código (sin forzar)
  const rules = await page.evaluate(() => {
    fogEv.forced = false;
    const out = {};
    const save = { gm: gameMin, w: weather, dawn: fogEv.dawn, ar: fogEv.afterRainUntil };
    fogEv.dawn = true; fogEv.afterRainUntil = -1; setWeather('sunny');
    gameMin = 420; out.amanecerConSorteo = fogTarget();       // 07:00 con sorteo: >0
    gameMin = 330; out.borde0530 = fogTarget();               // entra gradual: 0
    gameMin = 780; out.mediodia = fogTarget();                // 13:00 soleado: 0
    fogEv.dawn = false; gameMin = 420; out.amanecerSinSorteo = fogTarget();
    setWeather('rain'); fogEv.dawn = true; gameMin = 420; out.conLluvia = fogTarget();
    setWeather('snow'); out.conNieve = fogTarget();
    setWeather('sunny'); fogEv.dawn = false; gameMin = 900; fogEv.afterRainUntil = 990;
    out.trasLluvia = fogTarget();                             // 15:00 tras lluvia: >0
    gameMin = 1020; out.trasLluviaVencida = fogTarget();
    // sorteo diario: proporción en 365 días
    let yes = 0; for (let d = 1; d <= 365; d++) if (fogPlanForDay(d)) yes++;
    out.diasConNieblaAmanecer = yes;
    gameMin = save.gm; fogEv.dawn = save.dawn; fogEv.afterRainUntil = save.ar; setWeather(save.w);
    return out;
  });
  console.log('reglas', rules);
  check('amanecer con sorteo: niebla', rules.amanecerConSorteo > 0.5, rules);
  check('mediodía soleado: sin niebla', rules.mediodia === 0);
  check('amanecer sin sorteo: sin niebla', rules.amanecerSinSorteo === 0);
  check('con lluvia/nieve: sin niebla', rules.conLluvia === 0 && rules.conNieve === 0);
  check('tras lluvia: niebla 90 min y luego no', rules.trasLluvia > 0 && rules.trasLluviaVencida === 0);
  check('sorteo amanecer ~40% de días', rules.diasConNieblaAmanecer > 100 && rules.diasConNieblaAmanecer < 200, { dias: rules.diasConNieblaAmanecer });

  check('cero errores de consola/página', errors.length === 0, errors.slice(0, 5));
  fs.writeFileSync(DIR + '/resultado.json', JSON.stringify({ results, errors, fps, setup }, null, 1));
  const video = page.video();
  await ctx.close(); await browser.close();
  if (video) { const p = await video.path(); fs.renameSync(p, DIR + '/niebla_baja_amanecer.webm'); console.log('video', DIR + '/niebla_baja_amanecer.webm'); }
  const fails = results.filter(r => !r.ok);
  console.log(fails.length ? 'FALLOS: ' + fails.length : 'TODO PASS ' + results.length + '/' + results.length);
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
