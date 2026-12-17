// Small, dependency-free interactions: handwritten notes, the notes toggle, a pitch
// you can pass the ball on, work filters, a count-up, and reveal-on-scroll.
(function () {
  "use strict";

  // 1. Every [data-note] element gets a hand-drawn marker box and a handwritten note.
  // The box path wobbles a little so it looks drawn, not generated.
  function wobble(seed) {
    let h = seed;
    const r = function () { h = (h * 9301 + 49297) % 233280; return (h / 233280) * 2 - 1; };
    const j = function (v) { return (v + r() * 1.4).toFixed(1); };
    return "M" + j(2) + "," + j(4) +
      " C" + j(30) + "," + j(1) + " " + j(70) + "," + j(4) + " " + j(98) + "," + j(2) +
      " C" + j(99) + "," + j(30) + " " + j(97) + "," + j(70) + " " + j(98) + "," + j(97) +
      " C" + j(70) + "," + j(99) + " " + j(30) + "," + j(96) + " " + j(3) + "," + j(98) +
      " C" + j(1) + "," + j(70) + " " + j(3) + "," + j(30) + " " + j(1) + "," + j(7);
  }
  document.querySelectorAll("[data-note]").forEach(function (el, i) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "mark");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", wobble(i * 7919 + 13));
    svg.appendChild(path);
    const note = document.createElement("span");
    note.className = "note";
    note.setAttribute("aria-hidden", "true");
    note.textContent = el.getAttribute("data-note");
    el.appendChild(svg);
    el.appendChild(note);
  });

  // Tapping my photo writes a different note each time.
  const portrait = document.querySelector(".portrait");
  const facts = [
    "#33 · captain",
    "from Madrid",
    "first in my family at college",
    "probably drafting a cold email",
    "big brother",
    "4.0, somehow",
    "¡hola!",
  ];
  let factIx = 0;
  if (portrait) {
    const pnote = portrait.querySelector(".note");
    setTimeout(function () { portrait.classList.add("on"); }, 700);
    portrait.querySelector(".portrait-btn").addEventListener("click", function () {
      factIx = (factIx + 1) % facts.length;
      portrait.classList.add("rescan");
      setTimeout(function () {
        pnote.textContent = facts[factIx];
        portrait.classList.remove("rescan");
      }, 120);
    });
  }

  // 2. "Show my notes": the button (or N) shows every note at once.
  const toggle = document.querySelector(".notes-toggle");
  function setNotes(on) {
    document.body.classList.toggle("notes", on);
    toggle.setAttribute("aria-pressed", String(on));
    toggle.lastChild.textContent = on ? " ✎ hide my notes" : " ✎ show my notes";
  }
  toggle.addEventListener("click", function () {
    setNotes(!document.body.classList.contains("notes"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key.toLowerCase() !== "n" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/input|textarea|select/i.test(e.target.tagName)) return;
    setNotes(!document.body.classList.contains("notes"));
  });

  // 3. The hero is a pitch. Click anywhere on it and the ball is passed there,
  // with a dashed pass line, the way a coach draws it.
  const hero = document.querySelector(".hero");
  const ball = document.querySelector(".ball");
  const passLine = document.querySelector(".pass-line");
  const hint = document.querySelector(".pitch-hint");
  if (hero && ball) {
    let bx = 0, by = 0, spin = 0, fade;
    function place(x, y) {
      ball.style.transform = "translate(" + (x - 11) + "px," + (y - 11) + "px)";
    }
    function home() {
      const r = hero.getBoundingClientRect();
      bx = r.width / 2; by = r.height / 2; place(bx, by);
    }
    ball.style.transition = "none"; home();
    requestAnimationFrame(function () { ball.style.transition = ""; });
    window.addEventListener("resize", home);
    hero.addEventListener("click", function (e) {
      if (e.target.closest("a, button, .portrait, .now, p, h1")) return;
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      const mx = (bx + x) / 2, my = (by + y) / 2 - Math.min(80, Math.hypot(x - bx, y - by) / 4);
      passLine.setAttribute("d", "M" + bx + "," + by + " Q" + mx + "," + my + " " + x + "," + y);
      passLine.classList.add("show");
      clearTimeout(fade);
      fade = setTimeout(function () { passLine.classList.remove("show"); }, 1400);
      spin += (x > bx ? 1 : -1) * Math.hypot(x - bx, y - by) * 1.2;
      ball.querySelector("svg").style.transform = "rotate(" + spin + "deg)";
      bx = x; by = y; place(x, y);
      if (hint) hint.innerHTML = "nice pass. <b>again?</b>";
    });
  }

  // 4. Work filter chips.
  const chips = document.querySelectorAll(".chip");
  const cards = document.querySelectorAll(".card[data-kind]");
  const count = document.querySelector("#work-count");
  function applyFilter(kind) {
    let shown = 0;
    cards.forEach(function (c) {
      const match = kind === "all" || c.dataset.kind.split(" ").includes(kind);
      c.classList.toggle("hide", !match);
      if (match) shown++;
    });
    chips.forEach(function (ch) { ch.setAttribute("aria-pressed", String(ch.dataset.kind === kind)); });
    if (count) count.textContent = shown + " shown";
  }
  chips.forEach(function (ch) {
    ch.addEventListener("click", function () { applyFilter(ch.dataset.kind); });
  });
  applyFilter("all");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 5. Count-up for the "400 emails" number when it scrolls into view.
  const big = document.querySelector("[data-count]");
  function countUp(el) {
    const target = Number(el.dataset.count);
    if (reduce) { el.textContent = target; return; }
    const start = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - start) / 1400);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  // 6. Reveal sections as they scroll in.
  const io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add("in");
      if (en.target.contains(big) && !big.dataset.done) { big.dataset.done = "1"; countUp(big); }
      io.unobserve(en.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) {
    if (reduce) el.classList.add("in"); else io.observe(el);
  });
  if (reduce && big) countUp(big);

  document.querySelector("#year").textContent = new Date().getFullYear();
})();

// Drag the photo strip sideways with the mouse (touch already scrolls natively).
(function () {
  const strip = document.querySelector(".strip");
  if (!strip) return;
  let down = false, startX = 0, startLeft = 0, moved = false;
  strip.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "mouse") return;
    down = true; moved = false; startX = e.clientX; startLeft = strip.scrollLeft;
  });
  window.addEventListener("pointermove", function (e) {
    if (!down) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 4) { moved = true; strip.classList.add("dragging"); }
    strip.scrollLeft = startLeft - dx;
  });
  window.addEventListener("pointerup", function () {
    down = false; strip.classList.remove("dragging");
  });
  strip.addEventListener("click", function (e) { if (moved) e.preventDefault(); }, true);
})();

// ALL Network: the growth slider, share buttons, and click-to-load YouTube players.
(function () {
  "use strict";
  // Real numbers and goals from all-ai-network.org.
  const steps = [
    { n: "1", what: "club, 20 students at MSOE (2022)" },
    { n: "34", what: "campuses in 4 states (2027 goal)" },
    { n: "100", what: "campuses in 15 states (2028 goal)" },
    { n: "600", what: "campuses across the country (2031 goal)" },
  ];
  const range = document.getElementById("grow-year");
  const num = document.getElementById("grow-n");
  const what = document.getElementById("grow-what");
  if (range) {
    const show = function () { const s = steps[Number(range.value)]; num.textContent = s.n; what.textContent = s.what; };
    range.addEventListener("input", show);
    show();
  }

  const url = "https://all-ai-network.org";
  const copy = document.getElementById("share-copy");
  if (copy) copy.addEventListener("click", function () {
    navigator.clipboard.writeText(url).then(function () {
      copy.textContent = "Copied ✓";
      setTimeout(function () { copy.textContent = "Copy link"; }, 1800);
    });
  });
  const native = document.getElementById("share-native");
  if (native && navigator.share) {
    native.hidden = false;
    native.addEventListener("click", function () {
      navigator.share({ title: "ALL Applied AI Network", text: "Every student, at every school, should get to build real things with AI.", url: url }).catch(function () {});
    });
  }

  // Videos only load YouTube when someone presses play (faster page, no tracking before).
  document.querySelectorAll(".yt").forEach(function (b) {
    b.addEventListener("click", function () {
      const f = document.createElement("iframe");
      f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.id + "?autoplay=1&rel=0";
      f.title = b.getAttribute("aria-label");
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      b.replaceChildren(f);
    }, { once: true });
  });
})();

/* lightbox: click any taped photo to see it big; Esc or click to close */
(function () {
  var snaps = document.querySelectorAll('.snap');
  if (!snaps.length) return;
  var lb = document.createElement('div');
  lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Photo');
  lb.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure><button type="button">close ✕</button>';
  document.body.appendChild(lb);
  var img = lb.querySelector('img'), cap = lb.querySelector('figcaption'), btn = lb.querySelector('button'), last = null;
  function open(s) {
    var i = s.querySelector('img'); if (!i) return;
    last = s; img.src = i.currentSrc || i.src; img.alt = i.alt;
    var c = s.querySelector('figcaption'); cap.textContent = c ? c.textContent : '';
    lb.classList.add('open'); btn.focus();
  }
  function close() { lb.classList.remove('open'); if (last) last.focus(); }
  snaps.forEach(function (s) {
    if (!s.hasAttribute('tabindex')) s.setAttribute('tabindex', '0');
    s.addEventListener('click', function () { open(s); });
    s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(s); } });
  });
  lb.addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) close(); });
})();

/* story route: draw the line, fly the plane, land the photos */
(function () {
  var w = document.getElementById('route');
  if (!w) return;
  var fly = w.querySelector('#fly'), btn = w.querySelector('.replay'), t;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go() {
    if (still) { w.classList.add('go', 'landed'); return; }
    w.classList.remove('go', 'landed'); void w.offsetWidth; clearTimeout(t);
    w.classList.add('go');
    if (fly && fly.beginElement) fly.beginElement();
    t = setTimeout(function () { w.classList.add('landed'); }, 3200);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { go(); io.disconnect(); } }, { threshold: .4 });
    io.observe(w);
  } else go();
  if (btn) btn.addEventListener('click', go);
})();
