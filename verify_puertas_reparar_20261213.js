/* Verificación 2026-12-13: reparación de PUERTAS a mitad de materiales.
   Escenarios forzados declarados: puertas puestas a mano deterioradas,
   teletransporte junto a ellas y reloj del proceso acelerado al final. */
const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs = require('fs');
const OUT = process.env.HOME + '/workspace/your_files/capturas_puertas_reparar_20261213';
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

  // Puertas de los 4 materiales deterioradas al 50% en fila + un muro de ladrillo
  const setup = await page.evaluate(() => {
    diff = 'NORMAL'; newGame(20261213, 'playa', 'supervivencia');
    const tx = initialSpawnTX + 2, ty = initialSpawnTY;
    const mats = ['madera', 'piedra', 'ladrillo', 'hierro'];
    mats.forEach((mat, i) => {
      M[ty][tx + i] = 92; wallMat[(tx + i) + ',' + ty] = mat;
      wallMax[(tx + i) + ',' + ty] = WALL_MAT[mat].doorHp;
      wallHp[(tx + i) + ',' + ty] = Math.round(WALL_MAT[mat].doorHp / 2);
      paintTile(tx + i, ty);
    });
    M[ty + 2][tx + 2] = 90; wallMat[(tx + 2) + ',' + (ty + 2)] = 'ladrillo';
    wallMax[(tx + 2) + ',' + (ty + 2)] = 450; wallHp[(tx + 2) + ',' + (ty + 2)] = 225;
    paintTile(tx + 2, ty + 2);
    P.x = (tx + 1) * T + 16; P.y = (ty + 1) * T + 16;
    camX = P.x - VW / 2; camY = P.y - VH / 2;
    inv = Array(INV_N).fill(null); hotbar = Array(HB_N).fill(null); syncInv();
    const costs = mats.map((mat, i) => wallRepairCost(tx + i, ty));
    return { tx, ty, costs, wallCost: wallRepairCost(tx + 2, ty + 2) };
  });
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  ok('puerta madera mitad: tablón 3 -> 2', eq(setup.costs[0], { tablon: 2 }), JSON.stringify(setup.costs[0]));
  ok('puerta piedra mitad: piedra 4 + tablón 2 -> 2 + 1', eq(setup.costs[1], { piedra: 2, tablon: 1 }), JSON.stringify(setup.costs[1]));
  ok('puerta ladrillo mitad: 4+2+1 -> 2+1+1 (mínimo 1)', eq(setup.costs[2], { ladrillo: 2, tablon: 1, cemento: 1 }), JSON.stringify(setup.costs[2]));
  ok('puerta hierro mitad: mena 4 + tablón 2 -> 2 + 1', eq(setup.costs[3], { menaHierro: 2, tablon: 1 }), JSON.stringify(setup.costs[3]));
  ok('muro ladrillo sigue creación-1: 3 + 2', eq(setup.wallCost, { ladrillo: 3, cemento: 2 }), JSON.stringify(setup.wallCost));

  // Captura: clic derecho real en la puerta de ladrillo + hover en reparar (coste visible)
  const { tx, ty } = setup;
  const coords = await page.evaluate(({ tx, ty }) => {
    const wr = document.getElementById('wrap').getBoundingClientRect();
    return { x: wr.left + ((tx + 2) * T + 16 - camX) / VW * wr.width,
             y: wr.top + (ty * T + 16 - camY) / VH * wr.height };
  }, setup);
  await page.mouse.move(coords.x, coords.y);
  await page.mouse.click(coords.x, coords.y, { button: 'right' });
  await page.waitForTimeout(400);
  const btn = await page.evaluate(() => {
    const el = document.getElementById('repairWallBtn');
    const r = el.getBoundingClientRect();
    return { visible: el.style.display !== 'none', tip: el._tip.textContent,
             x: r.left + r.width / 2, y: r.top + r.height / 2,
             bar: document.getElementById('wallStateFill').style.width };
  });
  ok('icono reparar + barrita 50% en puerta ladrillo', btn.visible && btn.bar === '50%', JSON.stringify(btn));
  ok('tooltip coste mitad puerta ladrillo', /x2/.test(btn.tip) && /x1/.test(btn.tip), btn.tip);
  await page.mouse.move(btn.x, btn.y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: OUT + '/01_puerta_ladrillo_coste_mitad.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // Martillo de piedra no repara puerta de ladrillo: aviso exacto
  const aviso1 = await page.evaluate(({ tx, ty }) => {
    invAdd('martilloPiedra', 1); invAdd('ladrillo', 2); invAdd('tablon', 5); invAdd('cemento', 1);
    startWallRepair(tx + 2, ty);
    return { proc: !!wallRepairProc, sign: document.getElementById('sign').textContent };
  }, setup);
  ok('aviso martillo mejor material (puerta ladrillo, martillo piedra)',
     !aviso1.proc && aviso1.sign.includes('Debes tener un martillo de mejor material'), JSON.stringify(aviso1));

  // Sin materiales: aviso exacto, sin proceso ni gasto
  const aviso2 = await page.evaluate(({ tx, ty }) => {
    invRemove('tablon', 5);
    startWallRepair(tx, ty); /* puerta madera: pide 2 tablones */
    return { proc: !!wallRepairProc, sign: document.getElementById('sign').textContent,
             tablon: invCount('tablon') };
  }, setup);
  ok('aviso sin materiales exacto, sin gasto',
     !aviso2.proc && aviso2.sign.includes('No tienes los materiales requeridos') && aviso2.tablon === 0,
     JSON.stringify(aviso2));

  // Reparar puerta de madera con martillo de piedra: proceso + cobro mitad al completar
  const proc = await page.evaluate(({ tx, ty }) => {
    invAdd('tablon', 2);
    P.x = tx * T + 16; P.y = (ty + 1) * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    startWallRepair(tx, ty);
    return { proc: !!wallRepairProc, total: wallRepairProc && +wallRepairProc.total.toFixed(2),
             hands: [hotbar[0] && hotbar[0].id, hotbar[1] && hotbar[1].id] };
  }, setup);
  ok('proceso puerta madera con martillo piedra, tiempo 3-14',
     proc.proc && proc.total >= 3 && proc.total <= 14 && proc.hands.includes('martilloPiedra'),
     JSON.stringify(proc));
  await page.evaluate(() => { const el = document.getElementById('sign'); if (el) el.style.display = 'none'; wallRepairProc.t0 = performance.now() - 112.5; });
  await page.waitForTimeout(350);
  const barMid = await page.evaluate(() => document.getElementById('wallStateFill').style.width);
  ok('barrita verde avanzando en puerta', parseInt(barMid) > 5 && parseInt(barMid) < 60, barMid);
  await page.screenshot({ path: OUT + '/02_reparando_puerta_madera.png' });
  await page.evaluate(() => { wallRepairProc.t0 -= (wallRepairProc.total - 0.4) * 1000; });
  await page.waitForTimeout(1200);
  const done = await page.evaluate(({ tx, ty }) => ({
    proc: !!wallRepairProc, hp: wallHp[tx + ',' + ty], max: wallMax[tx + ',' + ty],
    tablon: invCount('tablon'),
    bar: document.getElementById('wallStateFill').style.width }), setup);
  ok('puerta madera reparada a vida llena, cobra 2 tablones (mitad)',
     !done.proc && done.hp === done.max && done.tablon === 0 && done.bar === '100%', JSON.stringify(done));

  // Puerta de hierro con martillo de hierro: cobra mena x2 + tablón x1
  const iron = await page.evaluate(({ tx, ty }) => {
    invAdd('martillo', 1); invAdd('menaHierro', 2); invAdd('tablon', 1);
    P.x = (tx + 3) * T + 16; P.y = (ty + 1) * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    startWallRepair(tx + 3, ty);
    const started = !!wallRepairProc;
    if (started) wallRepairProc.t0 -= (wallRepairProc.total - 0.4) * 1000;
    return { started };
  }, setup);
  await page.waitForTimeout(1200);
  const ironDone = await page.evaluate(({ tx, ty }) => ({
    proc: !!wallRepairProc, hp: wallHp[(tx + 3) + ',' + ty], max: wallMax[(tx + 3) + ',' + ty],
    mena: invCount('menaHierro'), tablon: invCount('tablon') }), setup);
  ok('puerta hierro reparada con martillo hierro, cobra mitad',
     iron.started && !ironDone.proc && ironDone.hp === ironDone.max &&
     ironDone.mena === 0 && ironDone.tablon === 0, JSON.stringify(ironDone));
  await page.screenshot({ path: OUT + '/03_puertas_reparadas.png' });

  ok('cero errores consola', errors.length === 0, errors.slice(0, 3).join(' | '));
  console.log(log.join('\n'));
  await browser.close();
})().catch(e => { console.log(log.join('\n')); console.error(e); process.exit(1); });
