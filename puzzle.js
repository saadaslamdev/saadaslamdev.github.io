// Patch the Pipeline: rotate the pipe pieces until the signal runs from CONFIG on the left to PLAYERS on the right.
// Every level is generated fresh with a guaranteed solution, then scrambled.
var Puzzle = (function () {
  var N = 1, E = 2, S = 4, W = 8;
  var DX = { 1: 0, 2: 1, 4: 0, 8: -1 }, DY = { 1: -1, 2: 0, 4: 1, 8: 0 }, OPP = { 1: S, 2: W, 4: N, 8: E };
  var LEVELS = [{ cols: 5, rows: 4 }, { cols: 6, rows: 5 }, { cols: 7, rows: 5 }];
  var dlg, gridEl, statusEl, lampL, lampR, titleEl, nextBtn, hintBtn;
  var level = 0, cols, rows, tiles, srcRow, dstRow, moves, solved, startedAt;

  function rot(m) { return ((m << 1) | (m >> 3)) & 15; }
  function rotN(m, n) { for (var i = 0; i < (n & 3); i++) m = rot(m); return m; }
  function mask(t) { return rotN(t.base, t.turns); }

  // a random path from the left edge to the right edge: wander up/down inside each column, then step right
  function generate() {
    var L = LEVELS[level]; cols = L.cols; rows = L.rows;
    var r = Math.floor(Math.random() * rows), path = [], c, i;
    srcRow = r;
    var conn = {};   // "c,r" -> mask
    function add(c, r, bit) { var k = c + ',' + r; conn[k] = (conn[k] || 0) | bit; }
    add(0, r, W);
    for (c = 0; c < cols; c++) {
      var target = Math.floor(Math.random() * rows);
      if (c === cols - 1) { dstRow = target; }
      // vertical run in this column
      while (r !== target) {
        var dir = target > r ? S : N;
        add(c, r, dir); r += DY[dir]; add(c, r, OPP[dir]);
      }
      if (c < cols - 1) { add(c, r, E); add(c + 1, r, W); }
    }
    add(cols - 1, r, E);
    tiles = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var m = conn[x + ',' + y], onPath = !!m;
      if (!m) { var roll = Math.random(); m = roll < .45 ? 5 : roll < .9 ? 3 : 0; }   // decoys: straight, corner, or empty
      tiles.push({ x: x, y: y, base: m, turns: 0, onPath: onPath });
    }
    // scramble; make sure it does not start solved
    do { tiles.forEach(function (t) { t.turns = Math.floor(Math.random() * 4); }); } while (flow().win);
  }

  function at(x, y) { return (x < 0 || y < 0 || x >= cols || y >= rows) ? null : tiles[y * cols + x]; }

  // follow the signal from the left source; returns the lit tiles and whether it reaches the right sink
  function flow() {
    var lit = {}, stack = [], win = false, first = at(0, srcRow);
    if (first && (mask(first) & W)) { lit[0 + ',' + srcRow] = 1; stack.push(first); }
    while (stack.length) {
      var t = stack.pop(), m = mask(t);
      if (t.x === cols - 1 && t.y === dstRow && (m & E)) win = true;
      [N, E, S, W].forEach(function (d) {
        if (!(m & d)) return;
        var n = at(t.x + DX[d], t.y + DY[d]);
        if (n && (mask(n) & OPP[d]) && !lit[n.x + ',' + n.y]) { lit[n.x + ',' + n.y] = 1; stack.push(n); }
      });
    }
    return { lit: lit, win: win };
  }

  function pipeSvg(m) {
    var seg = '';
    [[N, 50, 0], [E, 100, 50], [S, 50, 100], [W, 0, 50]].forEach(function (d) {
      if (m & d[0]) seg += 'M50 50L' + d[1] + ' ' + d[2];
    });
    if (!seg) return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="6" class="p-dead"/></svg>';
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path class="p-out" d="' + seg + '"/><path class="p-in" d="' + seg + '"/><circle class="p-hub" cx="50" cy="50" r="12"/></svg>';
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'arcade puzzle'; dlg.setAttribute('aria-label', 'Pipeline puzzle');
    dlg.innerHTML =
      '<div class="arcade-bar"><b>Patch the Pipeline</b><span class="pz-level"></span><button type="button" class="arcade-x">Close</button></div>' +
      '<ol class="arcade-how"><li><b>Click</b> a pipe piece to turn it</li><li><b>Link</b> CONFIG on the left to PLAYERS on the right</li><li><b>Green</b> pipes carry the signal</li></ol>' +
      '<div class="pz-stage"><div class="pz-end pz-l"><span class="pz-pin"><span class="pz-lamp"></span>Config</span></div><div class="pz-grid" role="group" aria-label="Pipe pieces"></div><div class="pz-end pz-r"><span class="pz-pin"><span class="pz-lamp"></span>Players</span></div></div>' +
      '<div class="pz-foot"><p class="pz-status" role="status" aria-live="polite"></p><div class="pz-btns"><button type="button" class="pz-btn pz-hint">Hint</button><button type="button" class="pz-btn pz-new">New layout</button><button type="button" class="pz-btn pz-next" hidden>Next level</button></div></div>';
    document.body.appendChild(dlg);
    gridEl = dlg.querySelector('.pz-grid'); statusEl = dlg.querySelector('.pz-status');
    lampL = dlg.querySelector('.pz-l .pz-lamp'); lampR = dlg.querySelector('.pz-r .pz-lamp');
    titleEl = dlg.querySelector('.pz-level'); nextBtn = dlg.querySelector('.pz-next'); hintBtn = dlg.querySelector('.pz-hint');
    dlg.querySelector('.arcade-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.querySelector('.pz-new').addEventListener('click', function () { start(level); });
    nextBtn.addEventListener('click', function () { start(Math.min(level + 1, LEVELS.length - 1)); });
    hintBtn.addEventListener('click', hint);
    gridEl.addEventListener('click', function (e) {
      var b = e.target.closest('.pz-tile'); if (!b || solved) return;
      var t = tiles[+b.dataset.i]; t.turns++; moves++;
      b.firstChild.style.transform = 'rotate(' + (t.turns * 90) + 'deg)';
      refresh();
    });
    gridEl.addEventListener('keydown', function (e) {   // arrow keys move between pieces
      var b = e.target.closest('.pz-tile'); if (!b) return;
      var i = +b.dataset.i, x = i % cols, y = Math.floor(i / cols), nx = x, ny = y;
      if (e.key === 'ArrowLeft') nx--; else if (e.key === 'ArrowRight') nx++; else if (e.key === 'ArrowUp') ny--; else if (e.key === 'ArrowDown') ny++; else return;
      e.preventDefault();
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) gridEl.children[ny * cols + nx].focus();
    });
  }

  function start(lv) {
    level = lv; generate(); moves = 0; solved = false; startedAt = Date.now();
    gridEl.style.setProperty('--cols', cols);
    gridEl.innerHTML = tiles.map(function (t, i) {
      return '<button type="button" class="pz-tile" data-i="' + i + '" aria-label="Pipe piece, row ' + (t.y + 1) + ' column ' + (t.x + 1) + '. Click to rotate">' +
        '<span class="pz-rot" style="transform:rotate(' + (t.turns * 90) + 'deg)">' + pipeSvg(t.base) + '</span></button>';
    }).join('');
    // the CONFIG and PLAYERS markers sit beside the row where the signal enters and leaves
    [['.pz-l', srcRow], ['.pz-r', dstRow]].forEach(function (e) {
      var end = dlg.querySelector(e[0]);
      end.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
      end.firstChild.style.gridRow = String(e[1] + 1);
    });
    titleEl.textContent = 'Level ' + (level + 1) + ' of ' + LEVELS.length;
    nextBtn.hidden = true; hintBtn.hidden = false;
    refresh();
  }

  function refresh() {
    var f = flow(), cells = gridEl.children;
    for (var i = 0; i < tiles.length; i++) cells[i].classList.toggle('is-lit', !!f.lit[tiles[i].x + ',' + tiles[i].y]);
    lampL.classList.toggle('is-lit', !!f.lit['0,' + srcRow]);
    lampR.classList.toggle('is-lit', f.win);
    if (f.win) {
      solved = true; var secs = Math.round((Date.now() - startedAt) / 1000);
      var last = level === LEVELS.length - 1;
      statusEl.textContent = (last ? 'All levels clear! ' : 'Deployed! ') + 'Solved in ' + moves + ' moves, ' + secs + 's. Live ops are green.';
      gridEl.classList.add('is-won'); nextBtn.hidden = last; hintBtn.hidden = true;
      Ach.unlock('puzzle');
      if (window.Cat && Cat.say) Cat.say(last ? 'Three for three. I would hire you. I have no budget. I am a ginger cat.' : 'Pipeline fixed! I knocked something off the desk to celebrate.');
    } else {
      gridEl.classList.remove('is-won');
      statusEl.textContent = moves ? moves + ' moves. ' + (f.lit['0,' + srcRow] ? 'The signal is moving, keep going.' : 'Nothing is connected to CONFIG yet.') : 'Turn the pieces to carry the signal across.';
    }
  }

  // pulse one piece on the true path that is turned the wrong way
  function hint() {
    var wrong = tiles.filter(function (t) { return t.onPath && !isRight(t); });
    if (!wrong.length) return;
    var t = wrong[Math.floor(Math.random() * wrong.length)], b = gridEl.children[t.y * cols + t.x];
    b.classList.add('is-hint'); setTimeout(function () { b.classList.remove('is-hint'); }, 1600);
  }
  // a path piece is right when its current shape matches the shape of the path (turns that keep the same mask also count)
  function isRight(t) { return mask(t) === t.base; }

  function open() {
    if (!dlg) build();
    if (dlg.open) return;
    start(0); dlg.showModal();
  }
  return { open: open };
})();

document.querySelectorAll('[data-play="puzzle"]').forEach(function (b) {
  b.addEventListener('click', function () { Puzzle.open(); });
});
