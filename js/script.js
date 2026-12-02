/* Aura Civillab – shared logic: category cards (home), product pages (per category), search, modal, nav */
(function () {
  const $ = (s) => document.querySelector(s);
  const page = document.body.dataset.page;               // "home" or "category"
  const esc = (s) => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const catById = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
  const plural = (n) => `${n} product${n === 1 ? "" : "s"}`;
  const matches = (p, q) => !q || (p.title + " " + p.code + " " + p.details + " " + p.standards).toLowerCase().includes(q);

  // ---- Product card: image on top, details underneath ----
  function productCard(p, showCategory) {
    const cat = catById[p.category] || {};
    const icon = cat.icon || "fa-flask";
    const img = p.image
      ? `<img src="${p.image}" alt="${esc(p.title)}" loading="lazy" onerror="this.parentNode.innerHTML='<i class=\\'fa-solid ${icon}\\'></i>'">`
      : `<i class="fa-solid ${icon}"></i>`;                // placeholder when a product has no photo
    const summary = p.details.length > 130 ? p.details.slice(0, 127).trim() + "…" : p.details;
    return `<article class="pcard">
      <button class="pimg" data-id="${p.id}" aria-label="View details: ${esc(p.title)}">${img}</button>
      <div class="pbody">
        ${showCategory ? `<a class="badge" href="${cat.page}">${esc(p.categoryName)}</a>` : ""}
        <p class="code">${esc(p.code)}</p>
        <h3>${esc(p.title)}</h3>
        <p class="summary">${esc(summary)}</p>
        <button class="link-btn" data-id="${p.id}">View full details <i class="fa-solid fa-arrow-right"></i></button>
      </div></article>`;
  }

  // ---- Home: category cards + site-wide search ----
  function initHome() {
    const grid = $("#category-grid"), results = $("#search-results"), count = $("#count"), search = $("#search");
    grid.innerHTML = CATEGORIES.map((c, i) => {
      const n = PRODUCTS.filter(p => p.category === c.id).length;
      return `<a class="cat-card" href="${c.page}">
        <span class="cat-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
        <span class="cat-icon tone-${c.tone}"><i class="fa-solid ${c.icon}"></i></span>
        <h3>${c.name}</h3>
        <p class="cat-desc">${c.blurb}</p>
        <ul class="cat-points">${c.points.map(t => `<li><i class="fa-solid fa-check"></i>${t}</li>`).join("")}</ul>
        <span class="cat-link">View ${plural(n)} <i class="fa-solid fa-arrow-right"></i></span>
      </a>`;
    }).join("");

    search.addEventListener("input", e => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) { grid.hidden = false; results.hidden = true; count.textContent = ""; return; }
      const list = PRODUCTS.filter(p => matches(p, q));
      grid.hidden = true; results.hidden = false;
      count.textContent = `${plural(list.length)} found`;
      results.innerHTML = list.length
        ? `<div class="grid">${list.map(p => productCard(p, true)).join("")}</div>`
        : `<p class="empty">No products match your search.</p>`;
    });
  }

  // ---- Category page: only this category's products ----
  function initCategory() {
    const cat = catById[document.body.dataset.cat];
    const items = PRODUCTS.filter(p => p.category === cat.id);
    const list = $("#product-list"), count = $("#count"), search = $("#search");
    $("#cat-chips").innerHTML = CATEGORIES.map(c =>
      `<a class="chip${c.id === cat.id ? " active" : ""}" href="${c.page}"${c.id === cat.id ? ' aria-current="page"' : ""}>${c.name}</a>`).join("");
    function render() {
      const q = search.value.trim().toLowerCase();
      const shown = items.filter(p => matches(p, q));
      count.textContent = q ? `${shown.length} of ${plural(items.length)} shown` : plural(items.length);
      list.innerHTML = shown.length
        ? `<div class="grid">${shown.map(p => productCard(p, false)).join("")}</div>`
        : `<p class="empty">No products in ${cat.name} match your search.</p>`;
    }
    search.addEventListener("input", render);
    render();
  }

  // ---- Details modal (shared) ----
  const modal = $("#modal");
  function openModal(id) {
    const p = PRODUCTS[id];
    $("#m-cat").textContent = p.categoryName;
    $("#m-title").textContent = p.title;
    $("#m-code").textContent = "Model: " + p.code;
    $("#m-std").textContent = p.standards ? "Standards: " + p.standards : "";
    $("#m-desc").textContent = p.details;
    const img = $("#m-img");
    if (p.image) { img.src = p.image; img.alt = p.title; img.hidden = false; } else { img.hidden = true; }
    $("#m-quote").href = "mailto:auracivillab@zohomail.in?subject=" + encodeURIComponent("Enquiry: " + p.title + " (" + p.code + ")");
    modal.hidden = false; document.body.style.overflow = "hidden";
  }
  function closeModal() { modal.hidden = true; document.body.style.overflow = ""; }
  document.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b && b.closest("#product-list, #search-results")) openModal(+b.dataset.id); });
  $("#modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.hidden) closeModal(); });

  // ---- Mobile nav ----
  const toggle = $("#menu-toggle"), menu = $("#nav-menu");
  toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", menu.classList.toggle("open")));
  menu.addEventListener("click", e => { if (e.target.tagName === "A") { menu.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); } });

  // ---- Footer ----
  $("#footer-cats").innerHTML = CATEGORIES.map(c => `<li><a href="${c.page}">${c.name}</a></li>`).join("");
  $("#year").textContent = new Date().getFullYear();

  if (page === "home") initHome(); else if (page === "category") initCategory();
})();
