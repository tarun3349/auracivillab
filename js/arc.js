/* Aura Civillab – home page photo cards: one straight row moving left to right.
   The card that is in the middle of the screen zooms up a little, then settles back
   as it moves on. Hover a card to pause. Remove this file to get a plain scrolling row. */
(function () {
  "use strict";
  var stage = document.getElementById("ps-arc");
  if (!stage) return;
  var cards = [].slice.call(stage.querySelectorAll(".arc-card"));
  if (!cards.length) return;

  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SPEED = 55;            // px per second
  var ZOOM = 0.2;            // extra scale for the centre card (0.2 = about 20% bigger than the others)
  var BASE = 0.94;           // scale of cards away from the centre
  var N = cards.length;
  var W, H, cx, y0, ch, maxW, L, T, sigma, base = [], ws = [];
  var off = 0, v = 0, target = SPEED, last = 0, raf = 0, visible = true;

  function build() {
    stage.classList.add("is-live");
    W = stage.clientWidth; cx = W / 2;
    ws = []; maxW = 0;
    cards.forEach(function (c) { c.style.transform = "none"; ws.push(c.offsetWidth); maxW = Math.max(maxW, c.offsetWidth); ch = c.offsetHeight; });
    H = Math.round(ch * (1 + ZOOM) + 96);
    stage.style.height = H + "px";
    y0 = H / 2;
    sigma = Math.max(150, W * 0.13);

    // spacing follows each pair's real widths, with room for the zoomed centre card
    base = []; var run = 0, maxGap = 0;
    for (var k = 0; k < N; k++) {
      base.push(run);
      var g = (ws[k] + ws[(k + 1) % N]) / 2 * 1.08 + 22;
      maxGap = Math.max(maxGap, g); run += g;
    }
    L = W + maxW;                       // from just off the left edge to just off the right edge
    T = Math.max(run, L + maxGap);
  }

  function place() {
    for (var i = 0; i < N; i++) {
      var c = cards[i];
      var u = (((off + base[i]) % T) + T) % T;
      if (u > L) { if (c._on) { c._on = false; c.classList.remove("on"); c.style.zIndex = ""; } continue; }
      var x = -maxW / 2 + u;                           // card centre
      var d = (x - cx) / sigma;
      var gau = Math.exp(-d * d);                      // 1 in the middle, fades to 0 either side
      var sc = BASE + ZOOM * gau;
      c.style.transform = "translate3d(" + (x - ws[i] / 2).toFixed(1) + "px," + (y0 - ch / 2).toFixed(1) + "px,0) scale(" + sc.toFixed(3) + ")";
      c.style.zIndex = String(Math.round(sc * 100));
      var glow = Math.pow(gau, 4);                                  // glow only on the card closest to the middle
      c.style.setProperty("--g", glow.toFixed(3));
      if (glow > 0.04) c.classList.add("glow"); else c.classList.remove("glow");
      c.style.opacity = "1";
      if (!c._on) { c._on = true; c.classList.add("on"); }
    }
  }

  function frame(t) {
    raf = 0;
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    v += (target - v) * Math.min(1, dt * 5);          // ease to a stop / back to speed
    off += v * dt;
    place();
    if (visible && !reduce) raf = requestAnimationFrame(frame);
  }
  function start() { if (!raf && visible && !reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* pause while a card is hovered / focused */
  cards.forEach(function (c) {
    c.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") target = 0; });
    c.addEventListener("pointerleave", function () { target = SPEED; });
    c.addEventListener("focusin", function () { target = 0; });
    c.addEventListener("focusout", function () { target = SPEED; });
  });

  /* only animate while on screen */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }, { rootMargin: "120px" }).observe(stage);
  }
  document.addEventListener("visibilitychange", function () { visible = !document.hidden; if (visible) start(); });

  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { build(); place(); }, 120); });

  build(); place(); start();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); place(); });
})();
