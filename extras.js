// Systems map (click a block, see what it does and what it touches) and the 30-second recruiter view.

// ---------------------------------------------------------------------------------------------------------------
// Systems map. Descriptions are read from the "Systems I built" plates above it, so the text lives in one place.
// ---------------------------------------------------------------------------------------------------------------
(function () {
  var root = document.getElementById('connect');
  if (!root) return;
  var grid = root.querySelector('.map-grid'), svg = root.querySelector('.map-lines'), detail = root.querySelector('.map-detail');
  var nodes = {}; root.querySelectorAll('.map-node').forEach(function (b) { nodes[b.dataset.n] = b; });

  var PLATE = { config: 'Live game config', backends: 'Backends for live games', combat: 'Combat & progression',
    reactive: 'Reactive architecture', content: 'Live content', companion: 'Companion web platform' };
  var info = {};
  document.querySelectorAll('#tools .tool').forEach(function (t) {
    var name = t.querySelector('.tool-head').textContent.trim();
    Object.keys(PLATE).forEach(function (k) {
      if (PLATE[k] === name) info[k] = {
        title: name, desc: t.querySelector('.tool-desc').textContent.trim(),
        stack: (t.querySelector('.tool-spec dd:last-of-type') || {}).textContent || ''
      };
    });
  });
  info.players = { title: 'Players', stack: '',
    desc: 'The people it is all for: 1M+ downloads across titles, and 20,000+ active players on Tollan Survivors.' };

  // [from, to, why]
  var EDGES = [
    ['config', 'combat', 'Balance values live in config, so combat can be tuned without a client build.'],
    ['config', 'content', 'Event and content settings hot-swap while the game is live.'],
    ['backends', 'config', 'Real-time data and cloud storage sit behind live updates.'],
    ['backends', 'content', 'Cloud storage and analytics support live content at scale.'],
    ['reactive', 'combat', 'Observables keep combat and progression decoupled.'],
    ['reactive', 'content', 'Event systems stay easy to extend as content grows.'],
    ['combat', 'players', 'What players feel in every fight.'],
    ['content', 'players', 'The recurring updates players come back for.'],
    ['companion', 'players', 'Web3 sign-in, leaderboards, rewards and event access.']
  ];
  var NS = 'http://www.w3.org/2000/svg', lines = [], sel = null;

  function other(e, n) { return e[0] === n ? e[1] : e[0]; }
  function label(n) { return nodes[n].querySelector('b').textContent; }

  function draw() {
    svg.innerHTML = ''; lines.length = 0;
    if (getComputedStyle(svg).display === 'none') return;
    var g = grid.getBoundingClientRect();
    svg.setAttribute('viewBox', '0 0 ' + g.width + ' ' + g.height);
    EDGES.forEach(function (e) {
      var a = nodes[e[0]].getBoundingClientRect(), b = nodes[e[1]].getBoundingClientRect();
      var el = document.createElementNS(NS, 'g'), attrs = {
        x1: a.left + a.width / 2 - g.left, y1: a.top + a.height / 2 - g.top, x2: b.left + b.width / 2 - g.left, y2: b.top + b.height / 2 - g.top };
      ['o', 'i'].forEach(function (c) {
        var l = document.createElementNS(NS, 'line'); l.setAttribute('class', c);
        Object.keys(attrs).forEach(function (k) { l.setAttribute(k, attrs[k]); }); el.appendChild(l);
      });
      svg.appendChild(el); lines.push({ g: el, e: e });
    });
    paint();
  }

  function paint() {
    Object.keys(nodes).forEach(function (n) {
      var linked = sel && EDGES.some(function (e) { return (e[0] === sel && e[1] === n) || (e[1] === sel && e[0] === n); });
      nodes[n].classList.toggle('is-sel', n === sel);
      nodes[n].classList.toggle('is-linked', !!linked);
      nodes[n].classList.toggle('is-dim', !!sel && n !== sel && !linked);
      nodes[n].setAttribute('aria-pressed', n === sel ? 'true' : 'false');
    });
    lines.forEach(function (l) {
      var on = sel && (l.e[0] === sel || l.e[1] === sel);
      l.g.classList.toggle('on', !!on); l.g.classList.toggle('dim', !!sel && !on);
    });
  }

  function select(n, fromUser) {
    sel = n; paint();
    var d = info[n], links = EDGES.filter(function (e) { return e[0] === n || e[1] === n; });
    detail.innerHTML = '<h3>' + d.title + '</h3><p>' + d.desc + '</p>' +
      (d.stack ? '<p class="map-stack">' + d.stack + '</p>' : '') +
      '<h4>Connects to</h4><ul>' + links.map(function (e) {
        var o = other(e, n);
        return '<li><button type="button" data-go="' + o + '">' + label(o) + '</button><span>' + e[2] + '</span></li>';
      }).join('') + '</ul>';
    if (fromUser && window.Ach) Ach.unlock('map');
  }

  Object.keys(nodes).forEach(function (n) { nodes[n].addEventListener('click', function () { select(n, true); }); });
  detail.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) select(b.dataset.go, true); });

  select('config', false);
  draw();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(grid); else window.addEventListener('resize', draw);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  window.addEventListener('load', draw);
})();

// ---------------------------------------------------------------------------------------------------------------
// Recruiter mode: the essentials only. Hides the playful and the long-form sections; one click brings them back.
// ---------------------------------------------------------------------------------------------------------------
var Recruiter = (function () {
  var root = document.documentElement, bar = null, KEY = 'recruiter';
  function on() { return root.classList.contains('recruiter'); }

  function ensureBar() {
    if (bar) return;
    bar = document.createElement('div'); bar.className = 'rec-bar';
    bar.innerHTML = '<span><b>30-second version.</b> Just the essentials: numbers, games, experience and how to reach me.</span><button type="button">Show everything</button>';
    bar.querySelector('button').addEventListener('click', function () { set(false); });
    document.body.insertBefore(bar, document.body.firstChild);
  }
  function set(v, silent) {
    root.classList.toggle('recruiter', v);
    try { sessionStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* ignore */ }
    if (v) ensureBar();
    if (bar) bar.hidden = !v;
    document.querySelectorAll('[data-recruiter]').forEach(function (b) {
      b.textContent = v ? 'Back to the full site' : 'Short on time? See the 30-second version';
    });
    if (!silent) window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function toggle() { set(!on()); return on(); }

  document.querySelectorAll('[data-recruiter]').forEach(function (b) { b.addEventListener('click', toggle); });
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) { /* ignore */ }
  if (saved === '1') set(true, true);
  return { toggle: toggle, on: on };
})();
