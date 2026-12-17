// Small, dependency-free interactions: detection boxes, vision mode, work filter,
// a count-up, and reveal-on-scroll.
(function () {
  "use strict";

  // 1. Give every [data-det] element a detection box with a label + a stable "confidence".
  function confidence(text) {
    let h = 0;
    for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return (0.86 + (h % 13) / 100).toFixed(2);
  }
  document.querySelectorAll("[data-det]").forEach(function (el) {
    const label = el.getAttribute("data-det");
    const box = document.createElement("span");
    box.className = "det-box";
    box.setAttribute("aria-hidden", "true");
    box.setAttribute("data-label", label + " " + confidence(label));
    box.innerHTML = "<i></i><i></i><i></i><i></i>";
    el.appendChild(box);
  });

  // The portrait "detects" Adrian a moment after load.
  const portrait = document.querySelector(".portrait");
  // Tapping the photo re-runs the "detector", which finds something new each time.
  const finds = [
    "person 0.99",
    "defender #33 0.97",
    "from madrid 0.99",
    "first-gen 1.00",
    "drafting a cold email 0.94",
    "big brother 0.98",
    "coffee needed 0.91",
  ];
  let findIx = 0;
  if (portrait) {
    const pbox = portrait.querySelector(".det-box");
    pbox.setAttribute("data-label", finds[0]);
    setTimeout(function () { portrait.classList.add("found"); }, 900);
    portrait.querySelector(".portrait-btn").addEventListener("click", function () {
      findIx = (findIx + 1) % finds.length;
      portrait.classList.remove("found");
      portrait.classList.add("rescan");
      setTimeout(function () {
        pbox.setAttribute("data-label", finds[findIx]);
        portrait.classList.remove("rescan");
        portrait.classList.add("found");
      }, 260);
    });
  }

  // 2. Vision mode: button or the "v" key shows every box at once + a crosshair readout.
  const toggle = document.querySelector(".vision-toggle");
  const cross = document.querySelector(".crosshair");
  function setVision(on) {
    document.body.classList.toggle("vision", on);
    toggle.setAttribute("aria-pressed", String(on));
  }
  toggle.addEventListener("click", function () {
    setVision(!document.body.classList.contains("vision"));
  });
  document.addEventListener("keydown", function (e) {
    if (e.key.toLowerCase() !== "v" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/input|textarea|select/i.test(e.target.tagName)) return;
    setVision(!document.body.classList.contains("vision"));
  });
  document.addEventListener("mousemove", function (e) {
    if (!document.body.classList.contains("vision")) return;
    cross.style.left = e.clientX + "px";
    cross.style.top = e.clientY + "px";
    cross.textContent = "x " + e.pageX + "  y " + Math.round(e.pageY);
  });

  // 3. Work filter chips.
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

  // 4. Count-up for the "400 emails" number when it scrolls into view.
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

  // 5. Reveal sections as they scroll in.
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
