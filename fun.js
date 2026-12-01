// Playful extras: a badge you can swing, achievements, and a hidden surf mini-game.
// Nothing here is needed to read the page; it all sits on top of the normal content.

// ---------------------------------------------------------------------------------------------------------------
// Achievements: small toasts and a counter. Progress is kept in localStorage so a returning visitor keeps theirs.
// ---------------------------------------------------------------------------------------------------------------
var Ach = (function () {
  var LIST = [
    { id: 'swing',   name: 'Pendulum',      hint: 'Give the ID badge a swing' },
    { id: 'night',   name: 'Night shift',   hint: 'Switch the colour theme' },
    { id: 'cv',      name: 'Due diligence', hint: 'Open the CV' },
    { id: 'games',   name: 'Player one',    hint: 'Scroll to the games' },
    { id: 'systems', name: 'Under the hood', hint: 'Look at the systems I built' },
    { id: 'contact', name: 'Final boss',    hint: 'Reach the end of the page' },
    { id: 'cheat',   name: 'Cheat code',    hint: 'There is a classic one. Or tap the photo three times' },
    { id: 'surf',    name: 'Hang ten',      hint: 'Score 300 in the surf game' },
    { id: 'puzzle',  name: 'Pipe dream',    hint: 'Solve a pipeline puzzle' },
    { id: 'cat',     name: 'Adrakk fan club',    hint: 'Pet Adrakk a few times' },
    { id: 'tune',    name: 'Live ops',      hint: 'Change a value in the tuning demo' },
    { id: 'cards',   name: 'Collector',     hint: 'Open a game card' },
    { id: 'tour',    name: 'Tourist',       hint: 'Finish the tour Adrakk gives' },
    { id: 'map',     name: 'Systems thinker', hint: 'Click a block in the systems map' }
  ];
  var KEY = 'achievements.v1', got = {};
  try { got = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { got = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(got)); } catch (e) { /* private mode */ } }
  function count() { return LIST.filter(function (a) { return got[a.id]; }).length; }

  var pill = document.createElement('button');
  pill.type = 'button'; pill.className = 'ach-pill'; pill.setAttribute('aria-expanded', 'false');
  var panel = document.createElement('div');
  panel.className = 'ach-panel'; panel.hidden = true;
  panel.setAttribute('role', 'region'); panel.setAttribute('aria-label', 'Achievements');
  document.body.appendChild(pill); document.body.appendChild(panel);

  function render() {
    pill.innerHTML = 'Achievements <b>' + count() + '/' + LIST.length + '</b>';
    panel.innerHTML = '<ul>' + LIST.map(function (a) {
      var on = got[a.id];
      return '<li class="' + (on ? 'is-got' : '') + '"><span class="ach-mark" aria-hidden="true">' + (on ? '&#10003;' : '') + '</span>' +
        '<span><b>' + a.name + '</b><small>' + (on ? 'Unlocked' : a.hint) + '</small></span></li>';
    }).join('') + '</ul>';
  }
  pill.addEventListener('click', function () {
    var open = panel.hidden;
    panel.hidden = !open; pill.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) { panel.hidden = true; pill.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('pointerdown', function (e) {
    if (!panel.hidden && !panel.contains(e.target) && e.target !== pill && !pill.contains(e.target)) {
      panel.hidden = true; pill.setAttribute('aria-expanded', 'false');
    }
  });

  function toast(a) {
    // the mini-game dialog sits in the browser's top layer, so toasts shown while it is open have to live inside it
    var host = document.querySelector('dialog[open]') || document.body;
    var box = host.querySelector(':scope > .ach-toasts');
    if (!box) {
      box = document.createElement('div'); box.className = 'ach-toasts';
      box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
      host.appendChild(box);
    }
    var t = document.createElement('div');
    t.className = 'ach-toast';
    t.innerHTML = '<span class="ach-star" aria-hidden="true">&#9733;</span><span><small>Achievement unlocked</small><b>' + a.name + '</b></span>';
    box.appendChild(t);
    setTimeout(function () { t.classList.add('is-out'); setTimeout(function () { t.remove(); }, 400); }, 3800);
  }

  function unlock(id) {
    if (got[id]) return;
    var a = LIST.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    got[id] = 1; save(); render(); toast(a);
    listeners.forEach(function (fn) { try { fn(a, count(), LIST.length); } catch (e) { /* ignore */ } });
  }
  var listeners = [];
  render();
  return { unlock: unlock, dialog: null, on: function (fn) { listeners.push(fn); } };
})();

// Page-level triggers
(function () {
  var themeBtn = document.querySelector('.theme-toggle');
  if (themeBtn) themeBtn.addEventListener('click', function () { Ach.unlock('night'); });
  document.querySelectorAll('a[href$="Saad-Aslam-CV.pdf"]').forEach(function (a) {
    a.addEventListener('click', function () { Ach.unlock('cv'); });
  });
  if ('IntersectionObserver' in window) {
    [['games', 'games', 0.2], ['tools', 'systems', 0.2], ['contact', 'contact', 0.35]].forEach(function (s) {
      var el = document.getElementById(s[0]);
      if (!el) return;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { Ach.unlock(s[1]); io.disconnect(); } });
      }, { threshold: s[2] });
      io.observe(el);
    });
  }
})();

// ---------------------------------------------------------------------------------------------------------------
// The ID badge hangs from its lanyard like a pendulum: drag it and let go, or tap it to give it a push.
// ---------------------------------------------------------------------------------------------------------------
(function () {
  var wrap = document.querySelector('.holder-wrap'), card = document.querySelector('.holder');
  if (!wrap || !card) return;
  var K = 22, C = 1.4, MAX = 1.0;          // spring strength, damping, max swing in radians (about 57 degrees)
  var theta = 0, omega = 0, raf = 0, last = 0;
  var down = null, dragging = false, a0 = 0, theta0 = 0, prevTheta = 0, prevT = 0, swallowClick = false;

  var photo = card.querySelector('.id-photo');
  if (photo) photo.draggable = false;
  var hint = document.createElement('p');
  hint.className = 'swing-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = 'Grab the badge';
  wrap.appendChild(hint);

  function pivot() {
    var r = wrap.getBoundingClientRect();
    return { x: r.left + card.offsetLeft + card.offsetWidth / 2, y: r.top + card.offsetTop - 12 };
  }
  function angleTo(x, y) { var p = pivot(); return -Math.atan2(x - p.x, y - p.y); }
  function apply() { card.style.transform = 'rotate(' + theta.toFixed(4) + 'rad)'; }
  function clamp(v) { return Math.max(-MAX, Math.min(MAX, v)); }
  function takeOver() { card.style.animation = 'none'; wrap.style.animation = 'none'; hint.classList.add('is-gone'); }

  function step(ts) {
    var dt = Math.min(0.033, (ts - last) / 1000); last = ts;
    omega += (-K * Math.sin(theta) - C * omega) * dt;
    theta += omega * dt;
    if (theta > MAX) { theta = MAX; omega = -Math.abs(omega) * 0.4; }
    else if (theta < -MAX) { theta = -MAX; omega = Math.abs(omega) * 0.4; }
    if (Math.abs(theta) < 0.002 && Math.abs(omega) < 0.02) { theta = 0; omega = 0; apply(); raf = 0; return; }
    apply();
    raf = requestAnimationFrame(step);
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } }

  card.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    down = { x: e.clientX, y: e.clientY, id: e.pointerId, target: e.target };
  });
  window.addEventListener('pointermove', function (e) {
    if (!down || e.pointerId !== down.id) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
      dragging = true; takeOver();
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      a0 = angleTo(e.clientX, e.clientY); theta0 = theta; prevTheta = theta; prevT = e.timeStamp;
      card.classList.add('is-drag');
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      Ach.unlock('swing');
    }
    theta = clamp(theta0 + (angleTo(e.clientX, e.clientY) - a0));
    var dt = (e.timeStamp - prevT) / 1000;
    if (dt > 0.004) { omega = 0.6 * omega + 0.4 * ((theta - prevTheta) / dt); prevTheta = theta; prevT = e.timeStamp; }
    apply();
  });
  function release(e) {
    if (!down || (e && e.pointerId !== down.id)) return;
    var wasDrag = dragging, d = down;
    down = null; dragging = false; card.classList.remove('is-drag');
    if (wasDrag) {
      omega = Math.max(-5, Math.min(5, omega));
      swallowClick = true; setTimeout(function () { swallowClick = false; }, 0);
      run();
    } else if (e && e.type === 'pointerup' && !(d.target.closest && d.target.closest('a, button'))) {
      // a plain tap: nudge it away from where it was hit
      takeOver();
      var p = pivot();
      omega += -Math.sign(e.clientX - p.x || 1) * 2.4;
      Ach.unlock('swing'); run();
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  card.addEventListener('click', function (e) {
    if (swallowClick) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  card.addEventListener('dragstart', function (e) { e.preventDefault(); });

  // three quick taps on the photo open the game
  var taps = [];
  if (photo) photo.addEventListener('click', function () {
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 900; }); taps.push(now);
    if (taps.length >= 3) { taps = []; Ach.unlock('cheat'); Game.open(); }
  });
})();

// ---------------------------------------------------------------------------------------------------------------
// Wave Rider: a one-button surfing game. Konami code or three taps on the photo opens it.
// ---------------------------------------------------------------------------------------------------------------
var Game = (function () {
  var W = 640, H = 320, SEA = 238, SX = 110;
  var JUMP = 540, GRAV = 1500, GRAV_CUT = 3900;      // px/s, px/s^2; letting go early cuts the jump short
  var COYOTE = 0.09, BUFFER = 0.11;                  // grace time to jump just after leaving the water / just before landing
  var NAVY = '#15277f', LIME = '#b8f23a';
  var dlg, canvas, ctx, dpr = 1, raf = 0, lastTs = 0, col = {};
  var st, t, dist, bonus, score, best, lift, vy, held, coyote, buffer, obs, coins, nextSpawn, overAt, clouds;
  try { best = +localStorage.getItem('surf.best') || 0; } catch (e) { best = 0; }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'arcade'; dlg.setAttribute('aria-label', 'Wave Rider mini-game');
    dlg.innerHTML =
      '<div class="arcade-bar"><b>Wave Rider</b><span>A surfing game</span>' +
      '<button type="button" class="arcade-x">Close</button></div>' +
      '<ol class="arcade-how"><li><b>Start</b> with the START button, Space or a tap</li><li><b>Jump</b> over rocks with Space, Up or a tap</li><li><b>Hold</b> to jump higher, grab the coins</li></ol>' +
      '<canvas width="' + W + '" height="' + H + '" tabindex="0" aria-label="Surf game: press space or tap to jump over the rocks"></canvas>' +
      '<button type="button" class="arcade-jump">Jump</button>' +
      '<p class="arcade-note">The jump has a little coyote time and input buffering, the same tricks I use in real games.</p>';
    document.body.appendChild(dlg);
    Ach.dialog = dlg;
    canvas = dlg.querySelector('canvas'); ctx = canvas.getContext('2d');
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = W * dpr; canvas.height = H * dpr;
    dlg.querySelector('.arcade-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () { cancelAnimationFrame(raf); raf = 0; });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // click on the backdrop
    dlg.addEventListener('keydown', function (e) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (e.target.tagName === 'BUTTON') return;
        e.preventDefault(); if (!e.repeat) press();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); }
    });
    dlg.addEventListener('keyup', function (e) {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') held = false;
    });
    canvas.addEventListener('pointerdown', function (e) { e.preventDefault(); canvas.focus(); press(); });
    var jumpBtn = dlg.querySelector('.arcade-jump');
    jumpBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); press(); });
    jumpBtn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); press(); } });
    jumpBtn.addEventListener('keyup', function (e) { if (e.key === 'Enter') held = false; });
    window.addEventListener('pointerup', function () { held = false; });
  }

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    col.paper = cs.getPropertyValue('--paper').trim() || '#f7f0e1';
    col.ink = cs.getPropertyValue('--ink').trim() || '#14110d';
  }

  function reset() {
    st = 'ready'; t = 0; dist = 0; bonus = 0; score = 0; lift = 0; vy = 0; held = false;
    coyote = 0; buffer = 0; obs = []; coins = []; nextSpawn = 520; overAt = 0;
    clouds = [{ x: 90, y: 54, w: 70 }, { x: 330, y: 92, w: 52 }, { x: 560, y: 44, w: 80 }];
  }

  function press() {
    held = true;
    if (st === 'ready') { st = 'play'; buffer = BUFFER; }
    else if (st === 'over') { if (performance.now() - overAt > 450) { reset(); st = 'play'; buffer = BUFFER; } }
    else buffer = BUFFER;
  }

  function spawn() {
    var h = 28 + Math.random() * 14, w = 28 + Math.random() * 14;
    obs.push({ x: W + 40, w: w, h: h });
    if (Math.random() < 0.55) {      // a little arc of coins over the rock: worth the full jump
      var cx = W + 40 + w / 2;
      coins.push({ x: cx - 34, l: 58 }, { x: cx, l: 80 }, { x: cx + 34, l: 58 });
    }
  }

  function update(dt) {
    t += dt;
    if (st === 'ready') { dist += 120 * dt; return; }
    if (st !== 'play') return;
    var speed = Math.min(500, 250 + t * 5);
    dist += speed * dt;
    score = Math.floor(dist / 8) + bonus;
    if (score >= 300) Ach.unlock('surf');

    if (lift <= 0) coyote = COYOTE; else coyote -= dt;
    buffer -= dt;
    if (buffer > 0 && coyote > 0) { vy = JUMP; lift = 0.01; coyote = 0; buffer = 0; }
    var g = (vy > 0 && !held) ? GRAV_CUT : GRAV;
    vy -= g * dt; lift += vy * dt;
    if (lift <= 0) { lift = 0; if (vy < 0) vy = 0; }

    if (dist >= nextSpawn) { spawn(); nextSpawn = dist + speed * (0.95 + Math.random() * 0.8); }
    var dx = speed * dt, i;
    for (i = 0; i < obs.length; i++) obs[i].x -= dx;
    for (i = 0; i < coins.length; i++) coins[i].x -= dx;
    clouds.forEach(function (c) { c.x -= 12 * dt; if (c.x < -100) c.x = W + 60; });
    obs = obs.filter(function (o) { return o.x + o.w > -20; });
    coins = coins.filter(function (c) { return c.x > -20; });

    var top = SEA - lift - 38, bottom = SEA - lift, left = SX - 13, right = SX + 13;
    for (i = 0; i < obs.length; i++) {
      var o = obs[i];
      if (right > o.x + 3 && left < o.x + o.w - 3 && bottom > SEA - o.h + 3 && top < SEA + 2) { gameOver(); return; }
    }
    coins = coins.filter(function (c) {
      var cy = SEA - c.l;
      if (Math.hypot(c.x - SX, cy - (SEA - lift - 20)) < 25) { bonus += 25; return false; }
      return true;
    });
  }

  function gameOver() {
    st = 'over'; overAt = performance.now();
    if (score > best) { best = score; try { localStorage.setItem('surf.best', best); } catch (e) { /* ignore */ } }
  }

  function waveY(x, amp, k, ph) { return Math.sin((x + ph) * k) * amp; }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = col.paper; ctx.fillRect(0, 0, W, H);
    // sun
    ctx.fillStyle = LIME; ctx.strokeStyle = col.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(510, 78, 36, 0, 7); ctx.fill(); ctx.stroke();
    // clouds
    ctx.globalAlpha = 0.5; ctx.lineWidth = 2;
    clouds.forEach(function (c) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(c.x, c.y, c.w, 14, 7) : ctx.rect(c.x, c.y, c.w, 14); ctx.stroke(); });
    ctx.globalAlpha = 1;
    // back wave
    var x;
    ctx.fillStyle = NAVY; ctx.globalAlpha = 0.28;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (x = 0; x <= W; x += 8) ctx.lineTo(x, SEA - 16 + waveY(x, 7, 0.018, dist * 0.35));
    ctx.lineTo(W, H); ctx.fill(); ctx.globalAlpha = 1;

    // rocks and coins sit on the water
    obs.forEach(function (o) {
      var b = SEA + 2;
      ctx.fillStyle = col.ink;
      ctx.beginPath(); ctx.moveTo(o.x, b); ctx.lineTo(o.x + o.w * 0.2, b - o.h); ctx.lineTo(o.x + o.w * 0.78, b - o.h * 0.84); ctx.lineTo(o.x + o.w, b); ctx.closePath(); ctx.fill();
    });
    coins.forEach(function (c) {
      ctx.fillStyle = LIME; ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(c.x, SEA - c.l, 9, 0, 7); ctx.fill(); ctx.stroke();
    });

    // front sea
    ctx.fillStyle = NAVY;
    ctx.beginPath(); ctx.moveTo(0, H);
    for (x = 0; x <= W; x += 6) ctx.lineTo(x, SEA + 4 + waveY(x, 3.5, 0.03, dist * 0.9));
    ctx.lineTo(W, H); ctx.fill();
    ctx.strokeStyle = col.paper; ctx.lineWidth = 2; ctx.globalAlpha = 0.85;
    ctx.beginPath();
    for (x = 0; x <= W; x += 6) { var yy = SEA + 4 + waveY(x, 3.5, 0.03, dist * 0.9); if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
    ctx.stroke(); ctx.globalAlpha = 1;

    // surfer, tilting a little with the jump
    var feet = SEA - lift + 1;
    ctx.save(); ctx.translate(SX, feet); ctx.rotate(-vy * 0.00055 * (st === 'over' ? 0 : 1) + (st === 'over' ? 0.5 : 0));
    ctx.strokeStyle = col.ink; ctx.lineWidth = 2;
    ctx.fillStyle = LIME; ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-23, -6, 46, 8, 4); else ctx.rect(-23, -6, 46, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = col.ink; ctx.fillRect(-6, -32, 12, 26);                       // body
    ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -26); ctx.lineTo(-17, -18 - (lift > 0 ? 8 : 0)); ctx.moveTo(6, -26); ctx.lineTo(17, -20 - (lift > 0 ? 8 : 0)); ctx.stroke();  // arms
    ctx.fillStyle = col.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -39, 7, 0, 7); ctx.fill(); ctx.stroke();   // head
    ctx.restore();

    // HUD
    ctx.fillStyle = col.ink; ctx.font = '800 16px Archivo, system-ui, sans-serif'; ctx.textBaseline = 'top';
    ctx.textAlign = 'left'; ctx.fillText('SCORE ' + score, 16, 14);
    ctx.fillText('BEST ' + best, 16, 36);
    ctx.textAlign = 'center';
    if (st === 'ready' || st === 'over') {
      var pulse = 1 + Math.sin(t * 5) * 0.025, by = st === 'over' ? 150 : 112;
      if (st === 'over') {
        ctx.font = '900 30px Archivo, system-ui, sans-serif'; ctx.fillStyle = col.ink; ctx.fillText('WIPEOUT', W / 2, 72);
        ctx.font = '800 16px Archivo, system-ui, sans-serif'; ctx.fillText('SCORE ' + score + (score >= best && score > 0 ? '  ·  NEW BEST' : ''), W / 2, 114);
      }
      ctx.save(); ctx.translate(W / 2, by + 26); ctx.scale(pulse, pulse);
      ctx.fillStyle = LIME; ctx.strokeStyle = col.ink; ctx.lineWidth = 3;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-112, -26, 224, 52, 10); else ctx.rect(-112, -26, 224, 52);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#14110d'; ctx.textBaseline = 'middle';
      ctx.beginPath(); ctx.moveTo(-84, -9); ctx.lineTo(-84, 9); ctx.lineTo(-69, 0); ctx.closePath(); ctx.fill();   // play triangle
      ctx.font = '900 22px Archivo, system-ui, sans-serif'; ctx.fillText(st === 'over' ? 'PLAY AGAIN' : 'START', 8, 1);
      ctx.restore(); ctx.textBaseline = 'top';
      ctx.fillStyle = col.ink; ctx.font = '700 13px Archivo, system-ui, sans-serif';
      ctx.fillText('or press Space', W / 2, by + 66);
    }
  }

  function loop(ts) {
    var dt = Math.min(0.033, Math.max(0, ts - lastTs) / 1000); lastTs = ts;
    update(dt); draw();
    raf = requestAnimationFrame(loop);
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    readColors(); reset();
    dlg.showModal();
    canvas.focus();
    lastTs = performance.now(); raf = requestAnimationFrame(loop);
  }
  return { open: open };
})();

// Konami code: up up down down left right left right B A
(function () {
  var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'], pos = 0;
  document.addEventListener('keydown', function (e) {
    if (document.querySelector('dialog[open]')) { pos = 0; return; }
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === seq[pos]) {
      pos++;
      if (pos === seq.length) { pos = 0; Ach.unlock('cheat'); Game.open(); }
    } else pos = (k === seq[0]) ? 1 : 0;
  });
})();

// Visible "Play" buttons in the page open the game
document.querySelectorAll('[data-play="surf"]').forEach(function (b) {
  b.addEventListener('click', function () { Game.open(); });
});
