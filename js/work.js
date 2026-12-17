/* A toy for the research section: a 6x6 frozen lake.
   For every square we compute, with value iteration, the chance of reaching the goal
   after each of the four moves. The square is shaded by how much better the best move
   is than the others on average: a big gap means the choice there decides the outcome. This is an
   illustration of the idea, not the paper's method or data. */
(function () {
  var root = document.querySelector('.cce');
  if (!root) return;
  var N = 6, HOLES = [[1, 1], [1, 4], [3, 2], [4, 4], [2, 3]];
  var GOAL = [5, 5], START = [0, 0];
  var MOVES = [[-1, 0, '↑', 'up'], [0, 1, '→', 'right'], [1, 0, '↓', 'down'], [0, -1, '←', 'left']];
  var grid = root.querySelector('.cce-grid'), read = root.querySelector('.cce-read');
  var slider = root.querySelector('input'), out = root.querySelector('output');
  var isHole = {}; HOLES.forEach(function (h) { isHole[h[0] * N + h[1]] = true; });
  var idx = function (r, c) { return r * N + c; };
  var goalI = idx(GOAL[0], GOAL[1]);

  function step(r, c, m) {
    var nr = r + MOVES[m][0], nc = c + MOVES[m][1];
    if (nr < 0 || nr >= N || nc < 0 || nc >= N) return idx(r, c);
    return idx(nr, nc);
  }
  // chance of landing on each square after choosing move m (slip goes sideways)
  function outcomes(r, c, m, slip) {
    var o = {};
    function add(i, p) { o[i] = (o[i] || 0) + p; }
    add(step(r, c, m), 1 - slip);
    add(step(r, c, (m + 1) % 4), slip / 2);
    add(step(r, c, (m + 3) % 4), slip / 2);
    return o;
  }
  function solve(slip) {
    var V = new Array(N * N).fill(0), Q = [];
    V[goalI] = 1;
    for (var it = 0; it < 200; it++) {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        var i = idx(r, c);
        if (i === goalI || isHole[i]) continue;
        var best = 0;
        for (var m = 0; m < 4; m++) {
          var o = outcomes(r, c, m, slip), q = 0;
          for (var k in o) q += o[k] * V[k];
          if (q > best) best = q;
        }
        V[i] = best;
      }
    }
    for (var i2 = 0; i2 < N * N; i2++) {
      var rr = Math.floor(i2 / N), cc = i2 % N, qs = [];
      for (var m2 = 0; m2 < 4; m2++) {
        var o2 = outcomes(rr, cc, m2, slip), q2 = 0;
        for (var k2 in o2) q2 += o2[k2] * V[k2];
        qs.push(q2);
      }
      Q.push(qs);
    }
    return { V: V, Q: Q };
  }

  var cells = [];
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'cell'; b.dataset.i = idx(r, c);
    var i = idx(r, c);
    if (isHole[i]) { b.classList.add('hole'); b.textContent = '✕'; b.setAttribute('aria-label', 'hole'); }
    else if (i === goalI) { b.classList.add('goal'); b.textContent = '★'; b.setAttribute('aria-label', 'goal'); }
    else if (r === START[0] && c === START[1]) { b.classList.add('start'); b.textContent = 'S'; }
    grid.appendChild(b); cells.push(b);
  }

  var model;
  function pct(x) { return Math.round(x * 100) + '%'; }
  function draw() {
    var slip = slider.value / 100;
    out.textContent = slider.value + '%';
    model = solve(slip);
    var max = 0.0001, cons = [];
    for (var i = 0; i < N * N; i++) {
      if (isHole[i] || i === goalI) { cons.push(0); continue; }
      // how much better the best move is than the average of the other three
      var q = model.Q[i].slice().sort(function (a, b) { return b - a; }), gap = q[0] - (q[1] + q[2] + q[3]) / 3;
      cons.push(gap); if (gap > max) max = gap;
    }
    cells.forEach(function (b, i) {
      if (isHole[i] || i === goalI) return;
      // blend from ice blue (223,233,238) to red (200,16,46) by how much the choice matters
      var t = cons[i] / max;
      b.style.backgroundColor = 'rgb(' + Math.round(223 + (200 - 223) * t * 0.92) + ',' +
        Math.round(233 + (16 - 233) * t * 0.92) + ',' + Math.round(238 + (46 - 238) * t * 0.92) + ')';
      b.style.color = t > 0.55 ? '#fff' : '';
      b.dataset.c = cons[i];
      if (!b.classList.contains('start')) b.textContent = '';
      b.setAttribute('aria-label', 'square ' + (Math.floor(i / N) + 1) + ',' + (i % N + 1) + ': choice matters ' + pct(cons[i]));
    });
  }
  function explain(i) {
    if (isHole[i]) { read.textContent = 'A hole. Fall in and the game is over.'; return; }
    if (i === goalI) { read.textContent = 'The goal.'; return; }
    var q = model.Q[i], best = 0, worst = 0;
    for (var m = 1; m < 4; m++) { if (q[m] > q[best]) best = m; if (q[m] < q[worst]) worst = m; }
    read.innerHTML = 'Go <b>' + MOVES[best][3] + ' ' + MOVES[best][2] + '</b> and you reach the goal <b>' + pct(q[best]) +
      '</b> of the time. Go <b>' + MOVES[worst][3] + ' ' + MOVES[worst][2] + '</b> and it\'s <b>' + pct(q[worst]) + '</b>.' +
      (+cells[i].dataset.c < 0.1 ? ' Here the choice barely matters.' : +cells[i].dataset.c > 0.45 ? ' This one decides the game.' : '');
  }
  cells.forEach(function (b, i) {
    b.addEventListener('mouseenter', function () { explain(i); });
    b.addEventListener('focus', function () { explain(i); });
    b.addEventListener('click', function () { explain(i); });
  });
  slider.addEventListener('input', function () { draw(); read.textContent = 'Hover a square.'; });
  draw();
})();
