/* Animated location map: a pin travels along the route, nearby places pop up as it passes, and it settles at the office. */
(function () {
  const root = document.getElementById("amap");
  if (!root) return;
  const svg = root.querySelector(".amap-svg"), route = document.getElementById("amRoute"), fg = document.getElementById("amRouteFg"),
        pin = document.getElementById("amPin"), status = document.getElementById("amStatus"),
        pois = [...root.querySelectorAll(".am-poi")], stage = root.querySelector(".amap-stage"),
        replay = document.getElementById("amReplay"), live = document.getElementById("amLive");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = route.getTotalLength(), DURATION = 7000;
  let raf = 0, run = 0;
  fg.style.strokeDasharray = L;

  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const place = p => pin.setAttribute("transform", `translate(${p.x} ${p.y})`);
  const setStatus = t => { status.textContent = t; };

  function reset() {
    cancelAnimationFrame(raf); run++;
    root.classList.remove("arrived");
    pois.forEach(p => p.classList.remove("show"));
    fg.style.strokeDashoffset = L;
    place(route.getPointAtLength(0));
    setStatus("Starting from the bus stop…");
  }
  function arrive() {
    place(route.getPointAtLength(L)); fg.style.strokeDashoffset = 0;
    root.classList.add("arrived");
    setStatus("You have arrived · Aura Civillab");
    pois.filter(p => p.dataset.late).forEach((p, i) => setTimeout(() => p.classList.add("show"), 500 + i * 350));
  }
  function start() {
    reset();
    pois.find(p => p.dataset.r === "0" && !p.dataset.late).classList.add("show");
    if (reduce) { pois.forEach(p => p.classList.add("show")); arrive(); return; }
    const id = run, t0 = performance.now();
    (function tick(now) {
      if (id !== run) return;
      const k = Math.min(1, (now - t0) / DURATION), d = ease(k) * L, pt = route.getPointAtLength(d);
      place(pt); fg.style.strokeDashoffset = L - d;
      pois.forEach(p => {
        const r = +p.dataset.r;
        if (r && !p.dataset.late && !p.classList.contains("show") && Math.hypot(pt.x - p.dataset.x, pt.y - p.dataset.y) < r) {
          p.classList.add("show"); setStatus("Passing " + p.querySelector("text").textContent.replace(/\s+/g, " ").trim());
        }
      });
      if (k < 1) raf = requestAnimationFrame(tick); else arrive();
    })(t0);
  }

  // live Google map toggle
  let liveFrame = null;
  live.setAttribute("aria-pressed", "false");
  live.addEventListener("click", () => {
    const on = live.getAttribute("aria-pressed") !== "true";
    live.setAttribute("aria-pressed", on ? "true" : "false");
    live.innerHTML = on ? '<i class="fa-solid fa-route"></i> Animated view' : '<i class="fa-solid fa-map"></i> Live map';
    if (on) {
      cancelAnimationFrame(raf); run++;
      liveFrame = liveFrame || Object.assign(document.createElement("iframe"), {
        className: "amap-live", title: "Aura Civillab location map", loading: "lazy", referrerPolicy: "no-referrer-when-downgrade",
        src: "https://www.google.com/maps?q=2%2F275,+Udaya+Nagar,+Ganapathi,+Coimbatore,+Tamil+Nadu+641006&output=embed"
      });
      liveFrame.style.height = svg.getBoundingClientRect().height + "px";
      svg.style.display = "none"; status.style.display = "none"; stage.appendChild(liveFrame); replay.hidden = true;
    } else {
      liveFrame.remove(); svg.style.display = ""; status.style.display = ""; replay.hidden = false; start();
    }
  });
  replay.addEventListener("click", start);

  reset();
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { threshold: .45 });
    io.observe(root);
  } else start();
})();
