/* Aura Civillab – scroll & click effects (loads after script.js) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------- 1. Scroll reveal ---------- */
  // selector -> [animation, stagger step in seconds]
  const REVEALS = [
    [".about article", "up", .12], [".section-head", "up", 0], [".search-wide", "up", 0],
    [".cat-card", "up", .1], [".pcard", "up", .06], [".branch", "left", .1], [".map", "right", 0],
    [".contact-grid > div", "up", .15], [".page-head .container > *", "up", .08], [".toolbar", "up", 0],
    [".footer-grid > div", "up", .12], [".empty", "up", 0]
  ];
  const io = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: .12, rootMargin: "0px 0px -6% 0px" }) : null;

  function tag(root) {
    REVEALS.forEach(([sel, kind, step]) => {
      $$(sel, root).forEach((el, i) => {
        if (el.classList.contains("reveal")) return;
        el.classList.add("reveal");
        if (kind !== "up") el.dataset.reveal = kind;
        // stagger within a visual row (cards wrap in rows of up to 4)
        el.style.setProperty("--d", (step * (i % 4)).toFixed(2) + "s");
        io ? io.observe(el) : el.classList.add("in");
      });
    });
  }
  tag(document);
  // product cards are rendered by script.js on search/filter – animate new ones too
  new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) tag(n.parentNode || document); })))
    .observe(document.body, { childList: true, subtree: true });

  /* ---------- 2. Scroll progress, header, parallax, back-to-top ---------- */
  const bar = document.createElement("div"); bar.className = "scroll-progress"; document.body.appendChild(bar);
  const topBtn = document.createElement("button");
  topBtn.className = "to-top"; topBtn.setAttribute("aria-label", "Back to top");
  topBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>'; document.body.appendChild(topBtn);
  topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  const header = $(".site-header"), heroImg = $(".hero-img");
  let ticking = false;
  function onScroll() {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    header.classList.toggle("scrolled", y > 10);
    topBtn.classList.toggle("show", y > 500);
    if (heroImg) {
      // gentle parallax on desktop only (saves battery on phones); always reset when the screen is narrow
      const on = !reduce && innerWidth >= 900;
      heroImg.style.transform = on ? `translateY(${Math.min(y * .12, 40).toFixed(1)}px)` : "";
    }
    ticking = false;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener("resize", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); // re-evaluate when resized / rotated
  onScroll();

  /* ---------- 3. Scrollspy (home page nav) ---------- */
  const links = $$('.nav-links a[href^="#"]');
  if (links.length && "IntersectionObserver" in window) {
    const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { links.forEach(a => a.classList.remove("active")); const a = map.get(e.target.id); a && a.classList.add("active"); }
    }), { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); s && spy.observe(s); });
  }

  /* ---------- 4. Click: ripple on buttons ---------- */
  document.addEventListener("pointerdown", e => {
    const t = e.target.closest(".btn, .chip, .link-btn, .icon-btn, .modal-close, .to-top");
    if (!t || reduce) return;
    const r = t.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2;
    const s = document.createElement("span"); s.className = "ripple";
    s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
    t.appendChild(s); s.addEventListener("animationend", () => s.remove());
  });

  /* ---------- 5. Click: anchor links flash the target section ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return;
    const h = $(".section-head, h2", t) || t;
    setTimeout(() => { h.classList.remove("flash"); void h.offsetWidth; h.classList.add("flash"); }, 450);
  });

  /* ---------- 6. Click: smooth page transitions between pages ---------- */
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href]");
    if (!a || reduce || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === "_blank" || a.hasAttribute("download")) return;
    const u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname === location.pathname || !/\.html$|\/$/.test(u.pathname)) return;
    e.preventDefault(); document.body.classList.add("leaving");
    setTimeout(() => { location.href = a.href; }, 260);
  });
  addEventListener("pageshow", ev => { if (ev.persisted) document.body.classList.remove("leaving"); }); // back button

  /* ---------- 7. Hamburger icon morph ---------- */
  const toggle = $("#menu-toggle"), menu = $("#nav-menu");
  if (toggle && menu) {
    const icon = $("i", toggle);
    new MutationObserver(() => {
      const open = menu.classList.contains("open");
      toggle.classList.toggle("is-open", open);
      icon.className = open ? "fa-solid fa-xmark" : "fa-solid fa-bars";
    }).observe(menu, { attributes: true, attributeFilter: ["class"] });
  }

  /* ---------- 7b. Phone niceties ---------- */
  // category chips scroll sideways on phones: bring the current one into view
  const act = $(".chip.active");
  if (act && act.parentElement) { const f = act.parentElement; f.scrollLeft = Math.max(0, act.offsetLeft - 16); }
  // shorter search hint on narrow screens so it isn't cut off
  const si = $("#search");
  if (si) {
    const full = si.placeholder, mq = window.matchMedia("(max-width: 520px)");
    const fit = () => { si.placeholder = mq.matches ? (document.body.dataset.page === "home" ? "Search products, model, standard" : full.replace(/^Search in /, "Search ")) : full; };
    fit(); mq.addEventListener ? mq.addEventListener("change", fit) : mq.addListener(fit);
  }

  /* ---------- 8. Modal: animate close (script.js hides it instantly otherwise) ---------- */
  const modal = $("#modal");
  if (modal && !reduce) {
    const hide = Object.getOwnPropertyDescriptor(Element.prototype, "hidden") || Object.getOwnPropertyDescriptor(HTMLElement.prototype, "hidden");
    let closing = false;
    Object.defineProperty(modal, "hidden", {
      configurable: true,
      get() { return hide.get.call(this); },
      set(v) {
        if (v && !closing && !hide.get.call(this)) {           // opening -> closing: play exit animation first
          closing = true; modal.classList.add("closing");
          setTimeout(() => { modal.classList.remove("closing"); hide.set.call(modal, true); closing = false; }, 220);
        } else if (!v) { modal.classList.remove("closing"); closing = false; hide.set.call(modal, false); }
        else hide.set.call(modal, v);
      }
    });
  }
})();
