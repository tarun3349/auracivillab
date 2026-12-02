/* Aura Civillab – photo card effects (Gallery page + Home photo strip ONLY)
   1. 3D tilt + moving glare on mouse devices
   2. Staggered scroll-reveal for gallery cards, fade-in for the home strip
   Remove this file and css/cards.css to go back to plain tiles. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

  var galleryCards = [].slice.call(document.querySelectorAll(".g-masonry .g-item"));
  var strip = document.querySelector(".photo-strip");
  var stripCards = [].slice.call(document.querySelectorAll(".ps-item:not([aria-hidden='true'])"));
  var allStripCards = [].slice.call(document.querySelectorAll(".ps-item"));
  if (!galleryCards.length && !strip) return;

  /* ---------- 1. tilt + glare ---------- */
  if (canHover && !reduce) {
    var MAX = 7; // degrees
    var tilt = function (el, strength) {
      var raf = 0, ev = null;
      function paint() {
        raf = 0;
        var r = el.getBoundingClientRect();
        var x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        el.style.setProperty("--ry", ((x - 0.5) * 2 * strength).toFixed(2) + "deg");
        el.style.setProperty("--rx", ((0.5 - y) * 2 * strength).toFixed(2) + "deg");
        el.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        el.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
      }
      el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") el.classList.add("is-tilting"); });
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        ev = e; if (!raf) raf = requestAnimationFrame(paint);
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
      });
    };
    galleryCards.forEach(function (c) { tilt(c, MAX); });
    allStripCards.forEach(function (c) { tilt(c, MAX * 0.7); });
  }

  /* ---------- 2. scroll reveal ---------- */
  if (!("IntersectionObserver" in window) || reduce) return; // cards stay visible
  root.classList.add("fx-on");

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      el.classList.add("fx-in");
      io.unobserve(el);
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

  // stagger inside each visible batch: delay depends on position in the column row
  var perRow = window.innerWidth > 1000 ? 4 : window.innerWidth > 700 ? 3 : 2;
  galleryCards.forEach(function (c, i) {
    c.style.setProperty("--d", ((i % perRow) * 0.09).toFixed(2) + "s");
    io.observe(c);
  });
  if (strip) io.observe(strip);
})();
