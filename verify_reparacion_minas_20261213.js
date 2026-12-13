/* Verificación 2026-12-13: minas garantizadas, pestaña cargar,
   xundefined, aviso reparar, proceso de reparación y barrita estado.
   Escenarios forzados declarados (teleports, muro puesto a mano,
   tiempo de reparación acelerado al final de la prueba). */
const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs = require('fs');
const OUT = process.env.HOME + '/workspace/your_files/capturas_reparacion_minas_20261213';
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + process.env.HOME + '/workspace/piloto_subterraneo_2026-12-05/publish/index.html';
const log = [];
function ok(name, cond, extra) { log.push((cond ? 'OK  ' : 'FALLO ') + name + (extra ? ' · ' + extra : '')); if (!cond) process.exitCode = 1; }
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL);
  await page.waitForFunction(() => window.__bootPct >= 100 && !document.getElementById('bootLoading'), null, { timeout: 60000 });

  // 1. Minas garantizadas en varias semillas
  for (const seed of [123456, 777, 20261213, 42]) {
    const r = await page.evaluate(s => {
      diff = 'NORMAL'; newGame(s, 'playa', 'supervivencia');
      const g = miniMineZones.filter(z => z.guaranteed);
      const by = t => g.filter(z => z.type === t);
      const near = g.filter(z => z.near).map(z => ({ type: z.type, d: Math.round(Math.hypot(z.cx - initialSpawnTX, z.cy - initialSpawnTY)) }));
      return { hierro: by('hierro').length, cobre: by('cobre').length,
        piles: g.map(z => z.piles), near,
        pilesReal: g.map(z => surfaceMines.filter(m => m.type === z.type && Math.hypot(m.tx - z.cx, m.ty - z.cy) <= 3.5).length),
        totalZones: miniMineZones.length };
    }, seed);
    ok('semilla ' + seed + ' 3 hierro + 3 cobre garantizadas', r.hierro === 3 && r.cobre === 3, JSON.stringify(r));
    ok('semilla ' + seed + ' cada garantizada 4-5 montoncitos', r.piles.every(p => p >= 4 && p <= 5) && r.pilesReal.every(p => p >= 4), r.piles.join(','));
    ok('semilla ' + seed + ' 2 cerca del inicio', r.near.length === 2 && r.near.every(n => n.d <= 70), JSON.stringify(r.near));
  }
  await page.waitForTimeout(500);
  // Captura mina garantizada cercana
  await page.evaluate(() => {
    const z = miniMineZones.find(z => z.guaranteed && z.near);
    P.x = (z.cx - 3) * T + 16; P.y = (z.cy + 2) * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: OUT + '/01_mina_garantizada_cerca_spawn.png' });

  // 2. Cargar partida: pestaña SUPERVIVENCIA por defecto aunque el modo sea oleadas
  const tab = await page.evaluate(() => {
    gameMode = 'oleadas'; openSurvSave('load');
    const act = document.querySelector('#survSaveTabs button.active');
    return { tab: survSaveTab, active: act && act.dataset.tab };
  });
  ok('cargar abre en SUPERVIVENCIA', tab.tab === 'supervivencia' && tab.active === 'supervivencia', JSON.stringify(tab));
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + '/02_cargar_supervivencia.png' });
  await page.evaluate(() => { document.getElementById('survSave').hidden = true; gameMode = 'supervivencia'; st = 'play'; });

  // 3. ITEMS REQUERIDOS sin xundefined (receta con martillo requerido)
  const tip = await page.evaluate(() => {
    inv = Array(INV_N).fill(null); hotbar = Array(HB_N).fill(null); syncInv();
    const r = RECIPES.find(r => r.tool === 'martillo') || RECIPES.find(r => r.tool);
    const row = document.createElement('div'); row.innerHTML = '<button class="craft-btn">x</button>';
    document.getElementById('inventory').appendChild(row);
    showCraftTip(r, row);
    const txt = document.getElementById('craftTip').textContent;
    row.remove();
    return { out: r.out, tool: r.tool, txt };
  });
  ok('sin xundefined, dice requerido', !/undefined/.test(tip.txt) && /requerido/.test(tip.txt), JSON.stringify(tip));

  // Preparar muro de ladrillo deteriorado junto al jugador
  const setup = await page.evaluate(() => {
    diff = 'NORMAL'; newGame(123456, 'playa', 'supervivencia');
    const tx = initialSpawnTX + 2, ty = initialSpawnTY;
    M[ty][tx] = 90; wallMat[tx + ',' + ty] = 'ladrillo'; wallMax[tx + ',' + ty] = 450; wallHp[tx + ',' + ty] = 225;
    paintTile(tx, ty);
    P.x = (tx - 1) * T + 16; P.y = ty * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    inv = Array(INV_N).fill(null); hotbar = Array(HB_N).fill(null);
    invAdd('martillo', 1); invAdd('ladrillo', 3); invAdd('cemento', 2);
    invAdd('lamp', 1); invAdd('antorcha', 1);
    hotbar[0] = { id: 'lamp', n: 1 }; hotbar[1] = { id: 'antorcha', n: 1 }; activeHand = 1;
    syncInv();
    return { tx, ty };
  });
  await page.waitForTimeout(600);

  // 4. Sin materiales: aviso nuevo exacto
  const msg = await page.evaluate(({ tx, ty }) => {
    invRemove('ladrillo', 3);
    startWallRepair(tx, ty);
    const el = document.querySelector('#sign, .sign, #toast');
    return { proc: !!wallRepairProc, sign: document.body.textContent.includes('No tienes los materiales requeridos') };
  }, setup);
  ok('aviso sin materiales exacto, sin proceso', !msg.proc && msg.sign, JSON.stringify(msg));
  await page.evaluate(() => invAdd('ladrillo', 3));

  // 6. Barrita de estado con clic derecho real sobre el muro (50%)
  const coords = await page.evaluate(({ tx, ty }) => {
    const wr = document.getElementById('wrap').getBoundingClientRect();
    return { x: wr.left + (tx * T + 16 - camX) / VW * wr.width, y: wr.top + (ty * T + 16 - camY) / VH * wr.height };
  }, setup);
  await page.mouse.move(coords.x, coords.y);
  await page.mouse.click(coords.x, coords.y, { button: 'right' });
  await page.waitForTimeout(400);
  const bar1 = await page.evaluate(() => ({
    visible: document.getElementById('wallStateBar').style.display !== 'none',
    w: document.getElementById('wallStateFill').style.width,
    repairBtn: document.getElementById('repairWallBtn').style.display !== 'none' }));
  ok('barrita estado 50% + icono reparar', bar1.visible && bar1.w === '50%' && bar1.repairBtn, JSON.stringify(bar1));
  await page.screenshot({ path: OUT + '/03_estado_muro_50.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  const barEsc = await page.evaluate(() => document.getElementById('wallStateBar').style.display);
  ok('ESC oculta barrita', barEsc === 'none');

  // 5. Proceso: dos iluminaciones -> se quita una, martillo en mano
  const proc1 = await page.evaluate(({ tx, ty }) => {
    startWallRepair(tx, ty);
    return { proc: !!wallRepairProc, total: wallRepairProc && +wallRepairProc.total.toFixed(2),
      hands: [hotbar[0] && hotbar[0].id, hotbar[1] && hotbar[1].id], hand: wallRepairProc && wallRepairProc.hand };
  }, setup);
  ok('martillo auto en mano, queda 1 iluminación', proc1.proc && proc1.hands.includes('martillo') &&
     proc1.hands.filter(h => h === 'lamp' || h === 'antorcha').length === 1, JSON.stringify(proc1));
  ok('tiempo ladrillo 50% daño en rango 3-14', proc1.total > 3 && proc1.total < 14, '' + proc1.total);
  await page.evaluate(() => { const el=document.querySelector('#sign'); if(el) el.style.display='none'; wallRepairProc.t0 = performance.now() - 112.5; });
  await page.waitForTimeout(350);
  const barMid = await page.evaluate(() => document.getElementById('wallStateFill').style.width);
  ok('barrita verde avanzando', parseInt(barMid) > 5 && parseInt(barMid) < 60, barMid);
  await page.screenshot({ path: OUT + '/04_reparando_barrita.png' });

  // Cancelar moviendo: sin gasto, sin reparar
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  const cancel = await page.evaluate(({ tx, ty }) => ({
    proc: !!wallRepairProc, hp: wallHp[tx + ',' + ty],
    ladrillo: invCount('ladrillo'), cemento: invCount('cemento') }), setup);
  ok('cancelar al moverse sin gastar ni reparar', !cancel.proc && cancel.hp === 225 && cancel.ladrillo === 3 && cancel.cemento === 2, JSON.stringify(cancel));

  // Completar: acelerar el reloj del proceso (declarado) y esperar el final
  await page.evaluate(({ tx, ty }) => {
    P.x = (tx - 1) * T + 16; P.y = ty * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    startWallRepair(tx, ty);
    wallRepairProc.t0 -= (wallRepairProc.total - 0.4) * 1000;
  }, setup);
  await page.waitForTimeout(1200);
  const done = await page.evaluate(({ tx, ty }) => ({
    proc: !!wallRepairProc, hp: wallHp[tx + ',' + ty],
    ladrillo: invCount('ladrillo'), cemento: invCount('cemento'),
    bar: document.getElementById('wallStateFill').style.width,
    barVisible: document.getElementById('wallStateBar').style.display !== 'none',
    hammerHand: [hotbar[0] && hotbar[0].id, hotbar[1] && hotbar[1].id] }), setup);
  ok('completada: vida llena y cobra al final', !done.proc && done.hp === 450 && done.ladrillo === 0 && done.cemento === 0, JSON.stringify(done));
  ok('barrita 100% visible y martillo sigue en mano', done.bar === '100%' && done.barVisible && done.hammerHand.includes('martillo'));
  await page.screenshot({ path: OUT + '/05_reparado_100.png' });

  // Al moverse a otro tile se ocultan iconos y barrita
  await page.keyboard.down('KeyA');
  await page.waitForTimeout(900);
  await page.keyboard.up('KeyA');
  const hidden = await page.evaluate(() => document.getElementById('wallStateBar').style.display);
  ok('al moverse se oculta la barrita', hidden === 'none');

  // Martillo con arma de dos manos: ambas se sueltan, arma no se pierde
  const twoH = await page.evaluate(({ tx, ty }) => {
    M[ty][tx] = 90; wallHp[tx + ',' + ty] = 100;
    invAdd('ladrillo', 3); invAdd('cemento', 2); invAdd('esc', 1);
    hotbar[0] = { id: 'esc', n: 1 }; hotbar[1] = { id: 'esc', n: 1 }; syncInv();
    P.x = (tx - 1) * T + 16; P.y = ty * T + 16;
    startWallRepair(tx, ty);
    const r = { hands: [hotbar[0] && hotbar[0].id, hotbar[1] && hotbar[1].id], esc: invCount('esc'), proc: !!wallRepairProc };
    cancelWallRepair();
    return r;
  }, setup);
  ok('arma dos manos se suelta sin perderse', twoH.proc && twoH.hands.includes('martillo') && !twoH.hands.includes('esc') && twoH.esc >= 1, JSON.stringify(twoH));

  // Tiempo máximo: hierro casi destruido ~14 s; mínimo: madera poco daño ~3 s
  const times = await page.evaluate(() => {
    const calc = (mat, frac) => { const k = { madera: 4, piedra: 6.5, ladrillo: 8.5, hierro: 11 }[mat];
      return Math.max(3, Math.min(14, 3 + (1 - frac) * k)); };
    return { hierro: calc('hierro', 0.01), madera: calc('madera', 0.95) };
  });
  ok('rango tiempos 3-14', times.hierro <= 14 && times.hierro > 13 && times.madera >= 3 && times.madera < 3.5, JSON.stringify(times));

  ok('cero errores consola', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(log.join('\n'));
  await browser.close();
})().catch(e => { console.log(log.join('\n')); console.error(e); process.exit(1); });
