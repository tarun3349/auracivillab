/* Aura Civillab – 3D tilt, magnetic buttons, hero cubes, toast + help pop-ups (loads last) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  const home = document.body.dataset.page === "home";
  const store = {
    get: k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------- Hero gallery: five photos that flip one after another ---------- */
  function buildFlip() {
    const SLIDES = [
      ["assets/hero-1.jpg", "Concrete compression testing machine with touch-screen control panel and PC"],
      ["assets/hero-2.jpg", "Aura compression testing machine with digital peak load indicator"],
      ["assets/hero-3.jpg", "Aura digital compression testing machine with hydraulic pump unit"],
      ["assets/hero-4.jpg", "Aura compression testing machine with load frame and control unit"],
      ["assets/hero-5.jpg", "Aura 2000 kN digital compression testing machine in a laboratory"]
    ];
    const front = document.createElement("div"); front.className = "front";
    const flip = document.createElement("div"); flip.className = "flip";
    const faces = [0, 1].map(k => {
      const f = document.createElement("div"); f.className = "face " + (k ? "back" : "frontface");
      f.innerHTML = '<img class="bg" alt="" aria-hidden="true" decoding="async"><img class="fg" decoding="async">';
      flip.appendChild(f); return f;
    });
    const dots = document.createElement("div"); dots.className = "dots";
    SLIDES.forEach((sl, i) => { const b = document.createElement("button"); b.type = "button"; b.setAttribute("aria-label", "Show photo " + (i + 1)); b.addEventListener("click", () => go(i)); dots.appendChild(b); });
    front.append(flip, dots);

    const setFace = (f, i) => {
      const [src, alt] = SLIDES[i];
      const bg = f.querySelector(".bg"), fg = f.querySelector(".fg");
      bg.src = src; fg.src = src; fg.alt = alt;
    };
    let cur = 0, angle = 0, timer = null, busy = false;
    setFace(faces[0], 0); faces[0].querySelector(".fg").setAttribute("fetchpriority", "high");
    const mark = () => [...dots.children].forEach((d, i) => d.classList.toggle("on", i === cur));
    mark();
    // warm the cache so every flip shows a ready picture
    setTimeout(() => SLIDES.forEach(s => { const im = new Image(); im.src = s[0]; }), 600);

    function go(n) {
      if (busy || n === cur) return;
      busy = true;
      const hidden = faces[(angle / 180) % 2 === 0 ? 1 : 0];
      setFace(hidden, n);
      const show = () => {
        angle += 180; flip.style.transform = "rotateY(" + angle + "deg)";
        cur = n; mark();
        setTimeout(() => { busy = false; }, reduce ? 0 : 1100);
      };
      const fg = hidden.querySelector(".fg");
      fg.complete ? show() : (fg.onload = fg.onerror = show);
    }
    const next = () => go((cur + 1) % SLIDES.length);
    let paused = false;
    const start = () => { if (reduce || timer) return; timer = setInterval(() => { if (!paused && !document.hidden) next(); }, 4200); };
    front.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") paused = true; });
    front.addEventListener("pointerleave", () => { paused = false; });
    setTimeout(start, 2500);
    return front;
  }

  /* ---------- Hero: 3D slab photo + spinning cubes that show real product model numbers ---------- */
  const heroImg = $(".hero-img");
  if (heroImg) {
    const img = $("img", heroImg);
    if (img) {
      const stage = document.createElement("div");
      stage.className = "hero-stage tilt";
      img.parentNode.insertBefore(stage, img);
      img.remove(); // the flipping photo gallery replaces the single illustration
      stage.appendChild(buildFlip());
      ["t", "b", "l", "r"].forEach(k => { const sd = document.createElement("i"); sd.className = "sd sd-" + k; sd.setAttribute("aria-hidden", "true"); stage.appendChild(sd); });
    }
    if (!reduce) {
      // model numbers from the catalogue (e.g. SL-CC-008); falls back to a fixed list if data.js is missing
      const all = (typeof PRODUCTS !== "undefined" ? PRODUCTS.map(p => p.code) : []).filter(c => /^SL-[A-Z]{2}-\d{3}$/.test(c));
      const FALL = [["SL-CC-008", "SL-CC-023", "SL-GT-001", "SL-GT-056", "SL-AG-004", "SL-BT-018"], ["SL-CC-066", "SL-GT-040", "SL-AG-009", "SL-BT-028", "SL-CC-110", "SL-GT-092"]];
      const pick = (i, off) => { if (all.length < 12) return FALL[i]; const step = Math.floor(all.length / 6); return Array.from({ length: 6 }, (_, k) => all[(off + k * step) % all.length]); };
      [["cw1", pick(0, 7)], ["cw2", pick(1, Math.floor(all.length / 12) + 3)]].forEach(([cls, faces]) => {
        const w = document.createElement("div");
        w.className = "cube-wrap " + cls; w.setAttribute("aria-hidden", "true");
        w.innerHTML = '<div class="cube">' + faces.map(c => { const i = c.lastIndexOf("-"); return "<i><small>" + c.slice(0, i) + "</small>" + c.slice(i + 1) + "</i>"; }).join("") + "</div>";
        heroImg.appendChild(w);
      });
    }
  }

  /* ---------- 3D tilt (cards): mouse hover, or finger press on touch screens. Magnetic buttons: mouse only ---------- */
  if (!reduce) {
    const TILTS = [[".cat-card", 8], [".pcard", 6], [".about article", 5], [".insta", 5], [".hero-stage", 9], [".svc-card", 6], [".dl-cover", 9], [".tm-photo", 5], ["#m-img", 7]];
    const SEL = TILTS.map(t => t[0]).join(",");
    let cur = null, rect = null, max = 6, btn = null, brect = null, ev = null, queued = false, pressing = false, t = 0;

    const leaveCard = () => {
      if (!cur) return;
      cur.classList.remove("tilting");
      ["--rx", "--ry", "--gx", "--gy"].forEach(v => cur.style.removeProperty(v));
      cur = null;
    };
    const leaveBtn = () => {
      if (!btn) return;
      btn.style.removeProperty("--mx"); btn.style.removeProperty("--my"); btn = null;
    };
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));

    function frame() {
      queued = false; if (!ev) return;
      const { clientX: x, clientY: y, target } = ev;

      // cards
      const el = target.closest ? target.closest(SEL) : null;
      if (cur && (!cur.isConnected || el !== cur)) leaveCard();
      if (el && el !== cur) {
        cur = el; rect = el.getBoundingClientRect();
        max = (TILTS.find(t => el.matches(t[0])) || [0, 6])[1];
        el.classList.add("tilt", "tilting");
      }
      if (cur) {
        const px = (x - rect.left) / rect.width, py = (y - rect.top) / rect.height;
        cur.style.setProperty("--ry", ((px - .5) * 2 * max).toFixed(2) + "deg");
        cur.style.setProperty("--rx", (-(py - .5) * 2 * max).toFixed(2) + "deg");
        cur.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        cur.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
      }

      // buttons
      const b = ev.pointerType === "mouse" && target.closest ? target.closest(".btn") : null;
      if (btn && b !== btn) leaveBtn();
      if (b && b !== btn) { btn = b; brect = b.getBoundingClientRect(); }
      if (btn) {
        btn.style.setProperty("--mx", clamp((x - brect.left - brect.width / 2) * .2, 7).toFixed(1) + "px");
        btn.style.setProperty("--my", clamp((y - brect.top - brect.height / 2) * .3, 5).toFixed(1) + "px");
      }
    }
    const queue = e => { ev = e; if (!queued) { queued = true; requestAnimationFrame(frame); } };
    document.addEventListener("pointermove", e => {
      if (e.pointerType === "mouse" || pressing) queue(e);
    }, { passive: true });
    document.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;
      clearTimeout(t); pressing = true; queue(e);
    }, { passive: true });
    const release = e => { if (e.pointerType === "mouse") return; pressing = false; t = setTimeout(() => { leaveCard(); leaveBtn(); }, 200); };
    document.addEventListener("pointerup", release, { passive: true });
    document.addEventListener("pointercancel", release, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { leaveCard(); leaveBtn(); });
    addEventListener("scroll", () => { if (cur) rect = cur.getBoundingClientRect(); if (btn) brect = btn.getBoundingClientRect(); }, { passive: true });
    addEventListener("blur", () => { leaveCard(); leaveBtn(); });
  }

  /* ---------- Touch screens: the card in the middle of the viewport shows its hover look ---------- */
  if (matchMedia("(hover:none)").matches && "IntersectionObserver" in window) {
    const SPOT = ".tm-photo, .tp, .ab-card, .svc-card, .cat-card, .pcard, .stat, .branch, .ph, .contact-list li";
    const spot = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle("is-active", e.isIntersecting)),
      { rootMargin: "-36% 0px -36% 0px", threshold: 0 });
    const seen = new WeakSet();
    const watch = root => root.querySelectorAll && root.querySelectorAll(SPOT).forEach(el => { if (!seen.has(el)) { seen.add(el); spot.observe(el); } });
    watch(document);
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watch(n); }))).observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- Toast pop-ups ---------- */
  let wrap = null;
  function toast(msg, icon) {
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; wrap.setAttribute("role", "status"); wrap.setAttribute("aria-live", "polite"); document.body.appendChild(wrap); }
    const t = document.createElement("div"); t.className = "toast";
    t.innerHTML = '<i class="fa-solid ' + icon + '"></i><span></span>'; t.lastChild.textContent = msg;
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 2600);
  }
  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="tel:"], a[href^="mailto:"], a[data-toast]'); if (!a) return;
    if (a.dataset.toast) return toast(a.dataset.toast, "fa-file-arrow-down");
    a.getAttribute("href").startsWith("tel:") ? toast("Opening your phone app…", "fa-phone") : toast("Opening your email app…", "fa-envelope");
  });

  /* ---------- Help bubble (pops up once per visit, easy to dismiss) ---------- */
  if (!store.get("aura-help")) {
    const pop = document.createElement("aside");
    pop.className = "help-pop"; pop.hidden = true; pop.setAttribute("aria-label", "Need help choosing equipment?");
    pop.innerHTML =
      '<button class="hp-x" aria-label="Dismiss">&times;</button>' +
      '<div class="hp-top"><span class="hp-ico"><i class="fa-solid fa-headset"></i></span>' +
      '<div><strong>Need help choosing?</strong><p>Tell us the test you need to run and we will suggest the right equipment.</p></div></div>' +
      '<a class="btn btn-primary" href="' + (home ? "#contact" : "index.html#contact") + '">Get a quote</a>';
    document.body.appendChild(pop);
    let shown = false;
    const show = () => {
      if (shown) return; shown = true; removeEventListener("scroll", onScroll);
      pop.hidden = false;
      setTimeout(() => { if (!pop.hidden) hide(); }, 14000);
    };
    const hide = () => { store.set("aura-help", "1"); pop.classList.add("out"); setTimeout(() => { pop.hidden = true; }, 280); };
    const onScroll = () => { const max = document.documentElement.scrollHeight - innerHeight; if (max > 0 && scrollY / max > .3) show(); };
    addEventListener("scroll", onScroll, { passive: true });
    setTimeout(show, 9000);
    pop.addEventListener("click", e => { if (e.target.closest(".hp-x, .btn")) hide(); });
  }
})();

/* ---------- Floating WhatsApp bubble (all pages) ---------- */
(function () {
  const NUMBER = "919790333349"; // WhatsApp number in international format, no + or spaces
  const MSG = "Hello Aura Civillab, I would like to know more about your testing equipment.";
  const a = document.createElement("a");
  a.className = "wa-float";
  a.href = "https://wa.me/" + NUMBER + "?text=" + encodeURIComponent(MSG);
  a.target = "_blank"; a.rel = "noopener noreferrer"; a.setAttribute("aria-label", "Chat with Aura Civillab on WhatsApp");
  a.innerHTML = '<span class="wa-btn"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16.04 3C9.4 3 4 8.4 4 15.03c0 2.37.69 4.58 1.88 6.45L4 29l7.7-1.84a12.03 12.03 0 0 0 4.34.8C22.68 27.96 28 22.6 28 15.97 28 9.4 22.68 3 16.04 3zm0 22.1c-1.4 0-2.77-.37-3.96-1.06l-.28-.17-4.57 1.09 1.1-4.45-.19-.3a9.9 9.9 0 0 1-1.52-5.2c0-5.5 4.5-9.97 10.04-9.97 5.5 0 9.97 4.47 9.97 9.97 0 5.5-4.47 10.09-9.59 10.09zm5.5-7.5c-.3-.15-1.78-.88-2.05-.98-.28-.1-.48-.15-.68.15-.2.3-.78.98-.95 1.18-.18.2-.35.23-.65.08-.3-.15-1.27-.47-2.42-1.5-.9-.8-1.5-1.78-1.67-2.08-.18-.3-.02-.46.13-.6.14-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.68-1.64-.93-2.25-.25-.58-.5-.5-.68-.51h-.58c-.2 0-.53.08-.8.38-.28.3-1.05 1.03-1.05 2.5s1.08 2.9 1.23 3.1c.15.2 2.1 3.2 5.08 4.5.7.3 1.26.48 1.7.62.72.23 1.37.2 1.88.12.58-.08 1.78-.73 2.03-1.43.25-.7.25-1.3.18-1.43-.08-.12-.28-.2-.58-.35z"/></svg></span><span class="wa-tip">Chat with us on WhatsApp</span>';
  document.body.appendChild(a);
  // show the label briefly after a few seconds so visitors notice it
  setTimeout(() => { a.classList.add("show-tip"); setTimeout(() => a.classList.remove("show-tip"), 4500); }, 3500);
})();
