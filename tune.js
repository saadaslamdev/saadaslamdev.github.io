// "Tune a live game": a tiny arena driven by a config object. Drag a slider and the game changes at once,
// the same idea as the data-driven config I build for live games. Nothing here is rebuilt or reloaded.
(function () {
  var root = document.getElementById('tuning');
  if (!root) return;
  var canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  var W = 640, H = 360, CX = W / 2, CY = H / 2, RANGE = 190;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr; canvas.height = H * dpr;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cfg = { enemyHp: 4, enemySpeed: 55, spawnRate: 1.2, heroDamage: 2, coinDropChance: 60 };
  var PRESETS = {
    easy:     { enemyHp: 2, enemySpeed: 40, spawnRate: 0.8, heroDamage: 3, coinDropChance: 80 },
    balanced: { enemyHp: 4, enemySpeed: 55, spawnRate: 1.2, heroDamage: 2, coinDropChance: 60 },
    hard:     { enemyHp: 8, enemySpeed: 85, spawnRate: 2.6, heroDamage: 2, coinDropChance: 40 },
    chaos:    { enemyHp: 12, enemySpeed: 140, spawnRate: 5, heroDamage: 1, coinDropChance: 100 }
  };

  var enemies, bullets, pops, hp, fireT, spawnAcc, simT, killLog, coinLog, overruns, overT, statT, coins;
  function reset() {
    enemies = []; bullets = []; pops = []; hp = 100; fireT = 0; spawnAcc = 0; simT = 0;
    killLog = []; coinLog = []; overruns = 0; overT = 0; statT = 0; coins = 0;
  }
  reset();

  var col = {};
  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    col.paper = cs.getPropertyValue('--paper').trim() || '#f7f0e1';
    col.ink = cs.getPropertyValue('--ink').trim() || '#14110d';
  }
  readColors();

  // ---- controls ---------------------------------------------------------------------------------------------
  var out = {
    alive: root.querySelector('[data-o="alive"]'), kills: root.querySelector('[data-o="kills"]'),
    coins: root.querySelector('[data-o="coins"]'), over: root.querySelector('[data-o="over"]'),
    hp: root.querySelector('[data-o="hp"]'), json: root.querySelector('.tune-json'), pushes: root.querySelector('[data-o="pushes"]')
  };
  var pushes = 0, userPaused = reduce, visible = true, lastSay = 0;
  var runBtn = root.querySelector('.tune-run');

  function showJson() {
    out.json.textContent = '{\n  "enemyHp": ' + cfg.enemyHp + ',\n  "enemySpeed": ' + cfg.enemySpeed + ',\n  "spawnRate": ' + cfg.spawnRate +
      ',\n  "heroDamage": ' + cfg.heroDamage + ',\n  "coinDropChance": ' + (cfg.coinDropChance / 100) + '\n}';
  }
  function syncSliders() {
    root.querySelectorAll('input[type=range]').forEach(function (r) {
      r.value = cfg[r.name];
      r.parentNode.querySelector('output').textContent = r.name === 'coinDropChance' ? cfg[r.name] + '%' : cfg[r.name];
    });
    showJson();
  }
  root.querySelectorAll('input[type=range]').forEach(function (r) {
    r.addEventListener('input', function () {
      cfg[r.name] = parseFloat(r.value);
      r.parentNode.querySelector('output').textContent = r.name === 'coinDropChance' ? r.value + '%' : r.value;
      showJson(); if (window.Ach) Ach.unlock('tune');
    });
    r.addEventListener('change', function () { pushes++; out.pushes.textContent = pushes; });
  });
  root.querySelectorAll('[data-preset]').forEach(function (b) {
    b.addEventListener('click', function () {
      cfg = Object.assign({}, PRESETS[b.dataset.preset]); syncSliders(); pushes++; out.pushes.textContent = pushes;
      if (window.Ach) Ach.unlock('tune');
      root.querySelectorAll('[data-preset]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      if (b.dataset.preset === 'chaos') say('Chaos preset?! I am going to hide behind the monitor.');
      if (b.dataset.preset === 'easy') say('Easy mode. No judgement. A little judgement.');
    });
  });
  runBtn.addEventListener('click', function () {
    userPaused = !userPaused; runBtn.textContent = userPaused ? 'Run demo' : 'Pause demo';
    runBtn.setAttribute('aria-pressed', userPaused ? 'false' : 'true'); if (!userPaused) kick(); else draw();
  });
  function say(t) {
    var now = Date.now(); if (now - lastSay < 14000 || !window.Cat) return;
    lastSay = now; Cat.say(t);
  }

  // ---- simulation -------------------------------------------------------------------------------------------
  function spawn() {
    var side = Math.floor(Math.random() * 4), x, y;
    if (side === 0) { x = Math.random() * W; y = -12; } else if (side === 1) { x = W + 12; y = Math.random() * H; }
    else if (side === 2) { x = Math.random() * W; y = H + 12; } else { x = -12; y = Math.random() * H; }
    enemies.push({ x: x, y: y, hp: cfg.enemyHp, max: cfg.enemyHp, k: 0.9 + Math.random() * 0.2 });
  }
  function perMin(log) {
    var span = Math.min(20, Math.max(simT, 4)), n = 0;
    for (var i = log.length - 1; i >= 0 && simT - log[i] <= 20; i--) n++;
    return Math.round(n * 60 / span);
  }

  function update(dt) {
    simT += dt;
    if (overT > 0) { overT -= dt; return; }
    spawnAcc += dt * cfg.spawnRate;
    while (spawnAcc >= 1) { spawnAcc -= 1; if (enemies.length < 60) spawn(); }
    var i, e;
    for (i = enemies.length - 1; i >= 0; i--) {
      e = enemies[i]; var dx = CX - e.x, dy = CY - e.y, d = Math.hypot(dx, dy) || 1, sp = cfg.enemySpeed * e.k * dt;
      e.x += dx / d * sp; e.y += dy / d * sp;
      if (d < 24) { hp -= 10; enemies.splice(i, 1); }
    }
    hp = Math.min(100, hp + 2 * dt);
    if (hp <= 0) { overruns++; overT = 1.6; enemies = []; bullets = []; hp = 100; return; }
    fireT -= dt;
    if (fireT <= 0) {
      var best = null, bd = RANGE;
      enemies.forEach(function (en) { var dd = Math.hypot(en.x - CX, en.y - CY); if (dd < bd) { bd = dd; best = en; } });
      if (best) {
        var ax = best.x - CX, ay = best.y - CY, ad = Math.hypot(ax, ay) || 1;
        bullets.push({ x: CX, y: CY, vx: ax / ad * 460, vy: ay / ad * 460, life: 0.8 }); fireT = 0.42;
      }
    }
    for (i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      var hit = false;
      for (var j = 0; j < enemies.length; j++) {
        e = enemies[j];
        if (Math.hypot(e.x - b.x, e.y - b.y) < 14) {
          e.hp -= cfg.heroDamage; hit = true;
          if (e.hp <= 0) {
            killLog.push(simT);
            if (Math.random() * 100 < cfg.coinDropChance) { coins++; coinLog.push(simT); pops.push({ x: e.x, y: e.y, t: 0 }); }
            enemies.splice(j, 1);
          }
          break;
        }
      }
      if (hit || b.life <= 0) bullets.splice(i, 1);
    }
    for (i = pops.length - 1; i >= 0; i--) { pops[i].t += dt; if (pops[i].t > 0.8) pops.splice(i, 1); }
    if (killLog.length > 400) killLog = killLog.slice(-200);
    if (coinLog.length > 400) coinLog = coinLog.slice(-200);
    statT += dt;
    if (statT > 0.25) {
      statT = 0;
      out.alive.textContent = enemies.length; out.kills.textContent = perMin(killLog); out.coins.textContent = perMin(coinLog);
      out.over.textContent = overruns; out.hp.textContent = Math.max(0, Math.round(hp));
    }
    if (overruns === 1 && overT > 1.5) say('Overrun! Nerf the enemies. Or buff the ginger cat. For balance.');
  }

  // ---- drawing ----------------------------------------------------------------------------------------------
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = col.paper; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = col.ink; ctx.globalAlpha = 0.12;
    for (var gx = 20; gx < W; gx += 40) for (var gy = 20; gy < H; gy += 40) ctx.fillRect(gx, gy, 2, 2);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = col.ink; ctx.globalAlpha = 0.25; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(CX, CY, RANGE, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    // enemies
    enemies.forEach(function (e) {
      ctx.fillStyle = '#15277f'; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(e.x, e.y, 11, 0, 7); ctx.fill(); ctx.stroke();
      if (e.hp < e.max) { ctx.fillStyle = col.ink; ctx.fillRect(e.x - 10, e.y - 19, 20, 4); ctx.fillStyle = '#b8f23a'; ctx.fillRect(e.x - 10, e.y - 19, 20 * Math.max(0, e.hp / e.max), 4); }
    });
    // bullets
    ctx.fillStyle = col.ink; bullets.forEach(function (b) { ctx.beginPath(); ctx.arc(b.x, b.y, 3.5, 0, 7); ctx.fill(); });
    // hero
    ctx.fillStyle = '#b8f23a'; ctx.strokeStyle = col.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(CX, CY, 15, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col.ink; ctx.beginPath(); ctx.arc(CX - 5, CY - 2, 2.4, 0, 7); ctx.arc(CX + 5, CY - 2, 2.4, 0, 7); ctx.fill();
    ctx.fillRect(CX - 24, CY + 24, 48, 6); ctx.fillStyle = '#b8f23a'; ctx.fillRect(CX - 24, CY + 24, 48 * Math.max(0, hp / 100), 6);
    // coin popups
    ctx.font = '900 14px Archivo, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3;
    pops.forEach(function (p) {
      ctx.globalAlpha = 1 - p.t / 0.8; ctx.strokeStyle = col.ink; ctx.fillStyle = '#b8f23a';
      ctx.strokeText('+1', p.x, p.y - p.t * 30); ctx.fillText('+1', p.x, p.y - p.t * 30);
    });
    ctx.globalAlpha = 1;
    if (overT > 0) {
      ctx.fillStyle = col.paper; ctx.globalAlpha = 0.8; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      ctx.fillStyle = col.ink; ctx.font = '900 34px Archivo, system-ui, sans-serif'; ctx.fillText('OVERRUN', CX, CY - 4);
      ctx.font = '700 15px Archivo, system-ui, sans-serif'; ctx.fillText('The hero respawns. Retune and try again', CX, CY + 24);
    }
    if (userPaused) {
      ctx.fillStyle = col.paper; ctx.globalAlpha = 0.6; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1;
      ctx.fillStyle = col.ink; ctx.font = '900 26px Archivo, system-ui, sans-serif'; ctx.fillText('PAUSED', CX, CY);
    }
  }

  var raf = 0, last = 0, colT = 0;
  function loop(ts) {
    raf = 0;
    if (!visible || userPaused) { draw(); return; }
    var dt = Math.min(0.033, (ts - last) / 1000); last = ts;
    colT += dt; if (colT > 1) { colT = 0; readColors(); }
    update(dt); draw();
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { visible = e.isIntersecting; if (visible) kick(); });
    }, { threshold: 0.1 }).observe(canvas);
  } else kick();

  runBtn.textContent = userPaused ? 'Run demo' : 'Pause demo';
  runBtn.setAttribute('aria-pressed', userPaused ? 'false' : 'true');
  syncSliders(); draw(); kick();
})();
