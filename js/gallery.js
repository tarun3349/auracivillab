/* Gallery lightbox: click a photo to enlarge; arrows / swipe / keys to browse. */
(function () {
  const items = [...document.querySelectorAll("#gallery-photos .g-item")];
  if (!items.length) return;
  const lb = document.createElement("div");
  lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true"); lb.setAttribute("aria-label", "Photo viewer");
  lb.innerHTML = '<span class="lb-count"></span><button class="lb-close" aria-label="Close"><i class="fa-solid fa-xmark"></i></button>' +
    '<button class="lb-prev" aria-label="Previous photo"><i class="fa-solid fa-chevron-left"></i></button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="lb-next" aria-label="Next photo"><i class="fa-solid fa-chevron-right"></i></button>';
  document.body.appendChild(lb);
  const img = lb.querySelector("img"), cap = lb.querySelector("figcaption"), count = lb.querySelector(".lb-count");
  let i = 0, opener = null;

  function show(n) {
    i = (n + items.length) % items.length;
    const a = items[i];
    img.src = a.getAttribute("href"); img.alt = a.dataset.cap || "";
    cap.textContent = a.dataset.cap || ""; count.textContent = (i + 1) + " / " + items.length;
    new Image().src = items[(i + 1) % items.length].getAttribute("href"); // preload next
  }
  function open(n, el) { opener = el; show(n); lb.classList.add("open"); document.body.classList.add("lb-lock"); lb.querySelector(".lb-close").focus(); }
  function close() { lb.classList.remove("open"); document.body.classList.remove("lb-lock"); img.removeAttribute("src"); if (opener) opener.focus(); }

  items.forEach((a, n) => a.addEventListener("click", e => { e.preventDefault(); open(n, a); }));
  lb.querySelector(".lb-close").addEventListener("click", close);
  lb.querySelector(".lb-prev").addEventListener("click", () => show(i - 1));
  lb.querySelector(".lb-next").addEventListener("click", () => show(i + 1));
  lb.addEventListener("click", e => { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
  document.addEventListener("keydown", e => {
    if (!lb.classList.contains("open")) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") show(i - 1); else if (e.key === "ArrowRight") show(i + 1);
  });
  let x0 = null;
  lb.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1));
  });
  // only one video plays at a time
  const vids = [...document.querySelectorAll(".g-video video")];
  vids.forEach(v => v.addEventListener("play", () => vids.forEach(o => { if (o !== v) o.pause(); })));
})();
