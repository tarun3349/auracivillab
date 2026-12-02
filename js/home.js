/* Aura Civillab – home page: reveal blocks, animated counters (loads last on index.html) */
(function () {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // product total from the catalogue data, rounded down to the nearest 10
  const pc = document.querySelector("[data-count-products]");
  if (pc && typeof PRODUCTS !== "undefined") { pc.dataset.count = Math.floor(PRODUCTS.length / 10) * 10; pc.dataset.suffix = "+"; }

  function count(el) {
    const end = +el.dataset.count || 0, suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = end + suf; return; }
    const t0 = performance.now(), dur = 1500;
    (function tick(t) {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * e) + (p === 1 ? suf : "");
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  const seen = el => {
    el.classList.add("in");
    $$("[data-count]", el).forEach(count);
  };

  // stagger siblings (service cards) a little
  $$(".svc-grid").forEach(g => $$("[data-rv]", g).forEach((c, i) => c.style.setProperty("--d", (i * .1).toFixed(2) + "s")));

  const items = $$("[data-rv]");
  if (!("IntersectionObserver" in window)) { items.forEach(seen); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen(e.target); io.unobserve(e.target); } }),
    { threshold: .15, rootMargin: "0px 0px -5% 0px" });
  items.forEach(el => io.observe(el));
})();
