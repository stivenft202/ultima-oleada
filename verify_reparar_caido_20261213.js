/* Verificación 2026-12-13: reparar muro/puerta CAÍDO lo levanta en pie.
   Escenarios forzados declarados: caídos puestos a mano, teletransporte
   junto a ellos y reloj del proceso acelerado al final de cada reparación. */
const { chromium } = require('/home/hatch/workspace/playwright-mcp/node_modules/playwright');
const fs = require('fs');
const OUT = process.env.HOME + '/workspace/your_files/capturas_reparar_caido_20261213';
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

  const setup = await page.evaluate(() => {
    diff = 'NORMAL'; newGame(20261213, 'playa', 'supervivencia');
    const tx = initialSpawnTX, ty = initialSpawnTY - 2;
    // fila vertical de madera con el del medio CAÍDO, como la captura de Stiven
    for (let i = -1; i <= 1; i++) {
      M[ty + i][tx + 2] = i === 0 ? 91 : 90;
      wallMat[(tx + 2) + ',' + (ty + i)] = 'madera';
      if (i === 0) wallFallenKind[(tx + 2) + ',' + ty] = 'muro';
      else { wallMax[(tx + 2) + ',' + (ty + i)] = 120; wallHp[(tx + 2) + ',' + (ty + i)] = 120; }
      paintTile(tx + 2, ty + i);
    }
    P.x = (tx + 1) * T + 16; P.y = ty * T + 16;
    camX = P.x - VW / 2; camY = P.y - VH / 2;
    inv = Array(INV_N).fill(null); hotbar = Array(HB_N).fill(null); syncInv();
    invAdd('martillo', 1); invAdd('tablon', 30); invAdd('piedra', 30);
    invAdd('ladrillo', 30); invAdd('cemento', 30); invAdd('menaHierro', 30);
    hotbar[0] = { id: 'martillo', n: 1 }; syncInv();
    return { tx, ty, cost: wallRepairCost(tx + 2, ty), damaged: wallIsDamaged(tx + 2, ty), frac: wallHpFrac(tx + 2, ty) };
  });
  const { tx, ty } = setup;
  ok('caído de madera reparable, coste muro creación-1 (tablón x3)',
     setup.damaged && setup.frac === 0 && JSON.stringify(setup.cost) === '{"tablon":3}', JSON.stringify(setup));

  // ANTES: clic derecho real en los restos + hover en reparar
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
    const r = el.getBoundingClientRect(), bar = document.getElementById('wallStateBar').getBoundingClientRect();
    return { visible: el.style.display !== 'none', tip: el._tip.textContent,
             x: r.left + r.width / 2, y: r.top + r.height / 2,
             barW: Math.round(bar.width), barH: Math.round(bar.height),
             fill: document.getElementById('wallStateFill').style.width };
  });
  ok('icono reparar + barrita 0% sobre los restos', btn.visible && btn.fill === '0%', JSON.stringify(btn));
  ok('barrita más angosta y menos alta (56x9)', btn.barW === 56 && btn.barH === 9, btn.barW + 'x' + btn.barH);
  await page.mouse.move(btn.x, btn.y);
  await page.waitForTimeout(400);
  const overlap = await page.evaluate(() => {
    const tip = document.getElementById('repairWallTip').getBoundingClientRect();
    const bar = document.getElementById('wallStateBar').getBoundingClientRect();
    const dis = document.getElementById('dismantleBtn');
    return { tipBottom: Math.round(tip.bottom), barTop: Math.round(bar.top), tip: document.getElementById('repairWallTip').textContent };
  });
  ok('texto REPARAR ya no lo tapa la barrita', overlap.tipBottom <= overlap.barTop, JSON.stringify(overlap));
  await page.screenshot({ path: OUT + '/01_antes_restos_texto_libre.png' });

  // Reparar el caído de madera clicando el icono: queda EN PIE, cobra 3 tablones
  const before = await page.evaluate(() => invCount('tablon'));
  await page.mouse.click(btn.x, btn.y);
  await page.waitForTimeout(300);
  await page.evaluate(() => { if (wallRepairProc) wallRepairProc.t0 -= wallRepairProc.total * 1000; });
  await page.waitForTimeout(600);
  const after = await page.evaluate(({ tx, ty }) => ({
    tile: M[ty][tx + 2], hp: wallHp[(tx + 2) + ',' + ty], max: wallMax[(tx + 2) + ',' + ty],
    tablon: invCount('tablon'), proc: !!wallRepairProc,
    fill: document.getElementById('wallStateFill').style.width
  }), setup);
  ok('muro caído reparado EN PIE (90) vida llena', after.tile === 90 && after.hp === after.max && after.hp > 0, JSON.stringify(after));
  ok('cobró solo al completar: 3 tablones', before - after.tablon === 3, before + '->' + after.tablon);
  await page.screenshot({ path: OUT + '/02_despues_muro_en_pie.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);

  // Todos los materiales: muros y puertas caídos se levantan
  const mats = ['madera', 'piedra', 'ladrillo', 'hierro'];
  for (const kind of ['muro', 'puerta']) {
    for (let i = 0; i < mats.length; i++) {
      const res = await page.evaluate(({ tx, ty, mat, kind, i }) => {
        const cx = tx + 2, cy = ty + 3 + i;
        M[cy][cx] = 91; wallMat[cx + ',' + cy] = mat; wallFallenKind[cx + ',' + cy] = kind;
        delete wallHp[cx + ',' + cy]; delete wallMax[cx + ',' + cy]; paintTile(cx, cy);
        P.x = (cx - 1) * T + 16; P.y = cy * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
        const cost = wallRepairCost(cx, cy);
        const invBefore = {}; for (const k in cost) invBefore[k] = invCount(k);
        startWallRepair(cx, cy);
        const started = !!wallRepairProc;
        if (wallRepairProc) wallRepairProc.t0 -= wallRepairProc.total * 1000;
        return { cx, cy, cost, invBefore, started };
      }, { tx, ty, mat: mats[i], kind, i });
      await page.waitForTimeout(500);
      const fin = await page.evaluate(({ cx, cy, cost, invBefore }) => {
        const charged = {}; for (const k in cost) charged[k] = invBefore[k] - invCount(k);
        return { tile: M[cy][cx], hp: wallHp[cx + ',' + cy], max: wallMax[cx + ',' + cy], charged };
      }, res);
      const wantTile = kind === 'puerta' ? 92 : 90;
      ok(kind + ' caído de ' + mats[i] + ' se levanta en pie vida llena y cobra su coste',
         res.started && fin.tile === wantTile && fin.hp === fin.max &&
         JSON.stringify(fin.charged) === JSON.stringify(res.cost),
         JSON.stringify({ res, fin }));
    }
  }

  // Cancelar reparando un caído: no gasta ni levanta a medias
  const cancel = await page.evaluate(({ tx, ty }) => {
    const cx = tx + 2, cy = ty + 8;
    M[cy][cx] = 91; wallMat[cx + ',' + cy] = 'madera'; wallFallenKind[cx + ',' + cy] = 'muro'; paintTile(cx, cy);
    P.x = (cx - 1) * T + 16; P.y = cy * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    const before = invCount('tablon');
    startWallRepair(cx, cy);
    const started = !!wallRepairProc;
    cancelWallRepair();
    return { started, tile: M[cy][cx], spent: before - invCount('tablon') };
  }, setup);
  ok('cancelar caído: sin gasto y sigue caído', cancel.started && cancel.tile === 91 && cancel.spent === 0, JSON.stringify(cancel));

  // El muro CAE mientras se repara (zombi/explosión): el proceso sigue y queda en pie
  const mid = await page.evaluate(({ tx, ty }) => {
    const cx = tx + 2, cy = ty + 9;
    M[cy][cx] = 90; wallMat[cx + ',' + cy] = 'madera';
    wallMax[cx + ',' + cy] = 120; wallHp[cx + ',' + cy] = 30; paintTile(cx, cy);
    P.x = (cx - 1) * T + 16; P.y = cy * T + 16; camX = P.x - VW / 2; camY = P.y - VH / 2;
    const before = invCount('tablon');
    startWallRepair(cx, cy);
    damageWall(cx, cy, 999, 'golpe'); // cae a restos en plena reparación
    const fellTile = M[cy][cx];
    if (wallRepairProc) wallRepairProc.t0 -= wallRepairProc.total * 1000;
    return { cx, cy, fellTile, before, proc: !!wallRepairProc };
  }, setup);
  await page.waitForTimeout(600);
  const midFin = await page.evaluate(({ cx, cy, before }) => ({
    tile: M[cy][cx], hp: wallHp[cx + ',' + cy], max: wallMax[cx + ',' + cy], spent: before - invCount('tablon')
  }), mid);
  ok('cae en plena reparación y al llenarse la barrita queda EN PIE',
     mid.fellTile === 91 && mid.proc && midFin.tile === 90 && midFin.hp === midFin.max && midFin.spent === 3,
     JSON.stringify({ mid, midFin }));
  await page.screenshot({ path: OUT + '/03_cayo_reparando_quedo_en_pie.png' });

  ok('cero errores de consola', errors.length === 0, errors.join(' | '));
  console.log(log.join('\n'));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
