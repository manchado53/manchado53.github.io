/* ALL page motion: typed headline, count-up stats and a scroll rail.
   Borrowed from the feel of all-ai-network.org. Everything is already in the
   HTML, so with JS off or reduced motion the page simply shows the final state. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Type the headline, then leave a blinking caret.
  var h1 = document.querySelector('.all-h1');
  if (h1) {
    var caret = document.createElement('span');
    caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    if (!reduce) {
      h1.setAttribute('aria-label', h1.textContent.trim());
      h1.style.minHeight = h1.offsetHeight + 'px';
      var walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT), nodes = [], n;
      while ((n = walker.nextNode())) { nodes.push({ node: n, text: n.nodeValue }); n.nodeValue = ''; }
      var i = 0, j = 0;
      (function type() {
        if (i >= nodes.length) { h1.style.minHeight = ''; return; }
        var cur = nodes[i];
        cur.node.nodeValue = cur.text.slice(0, ++j);
        cur.node.parentNode.insertBefore(caret, cur.node.nextSibling);
        if (j >= cur.text.length) { i++; j = 0; }
        setTimeout(type, 38 + Math.random() * 40);
      })();
    }
    h1.appendChild(caret);
  }

  // 2. Count the hero numbers up the first time they show.
  var nums = document.querySelectorAll('.all-stats b[data-to]');
  function count(el) {
    var to = +el.dataset.to, pre = el.dataset.pre || '', suf = el.dataset.suf || '', t0 = performance.now();
    (function step(t) {
      var p = Math.min(1, (t - t0) / 1500), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
      el.textContent = pre + v + suf;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  if (!reduce && nums.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io.observe(el); });
  }

  // 3. Scroll rail: one dot per section, a gradient line fills as you read.
  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section'));
  if (sections.length < 3) return;
  var rail = document.createElement('nav');
  rail.className = 'rail'; rail.setAttribute('aria-label', 'Sections on this page');
  var fill = document.createElement('div'); fill.className = 'rail-fill'; rail.appendChild(fill);
  var dots = sections.map(function (s, k) {
    var h = s.querySelector('h1, h2'), name = k === 0 ? 'top' : (h ? h.textContent.trim() : 'section');
    if (!s.id) s.id = 'sec-' + k;
    var a = document.createElement('a');
    a.href = '#' + s.id; a.innerHTML = '<span></span>'; a.firstChild.textContent = name;
    a.setAttribute('aria-label', name);
    rail.appendChild(a);
    return a;
  });
  document.body.appendChild(rail);
  function place() {
    var docH = document.documentElement.scrollHeight - innerHeight;
    sections.forEach(function (s, k) { dots[k].style.top = Math.min(100, (s.offsetTop / (docH + innerHeight)) * 100) + '%'; });
  }
  function update() {
    var docH = document.documentElement.scrollHeight - innerHeight;
    fill.style.height = (docH > 0 ? Math.min(1, scrollY / docH) * 100 : 0) + '%';
    var mid = scrollY + innerHeight * 0.4, on = 0;
    sections.forEach(function (s, k) { if (s.offsetTop <= mid) on = k; });
    dots.forEach(function (d, k) { d.classList.toggle('on', k <= on); });
  }
  place(); update();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', function () { place(); update(); });
  addEventListener('load', function () { place(); update(); });
})();
