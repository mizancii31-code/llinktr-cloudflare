/* Help Center Category Filter, Search & Screenshot Zoom Lightbox */
(function () {
  "use strict";
  const input = document.getElementById("help-search");
  const catWrap = document.getElementById("help-cat-pills");
  const cards = document.querySelectorAll("#help-grid [data-help-text]");
  let activeCat = "all";

  function applyFilter() {
    const q = input ? input.value.trim().toLowerCase() : "";
    cards.forEach(function (card) {
      const hay = card.getAttribute("data-help-text") || "";
      const cCat = (card.getAttribute("data-help-cat") || "").toLowerCase();
      const matchCat = activeCat === "all" || cCat === activeCat;
      const matchQuery = !q || hay.includes(q);
      card.classList.toggle("hidden", !(matchCat && matchQuery));
    });
  }

  if (input) input.addEventListener("input", applyFilter);
  if (catWrap) {
    catWrap.querySelectorAll("[data-help-cat]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCat = btn.getAttribute("data-help-cat") || "all";
        catWrap.querySelectorAll("[data-help-cat]").forEach(function (b) {
          b.classList.toggle("active", b === btn);
        });
        applyFilter();
      });
    });
  }

  // Click-to-zoom lightbox on annotated UI guides
  const lb = document.getElementById("help-lightbox");
  const lbImg = document.getElementById("help-lightbox-img");
  const lbTitle = document.getElementById("help-lightbox-title");
  const lbClose = document.getElementById("help-lightbox-close");

  document.querySelectorAll("[data-help-zoom]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (!lb || !lbImg) return;
      lbImg.src = el.getAttribute("data-help-zoom") || "";
      if (lbTitle) lbTitle.textContent = el.getAttribute("data-help-caption") || "Görsel Rehber";
      lb.classList.remove("hidden");
    });
  });
  if (lbClose && lb) {
    lbClose.addEventListener("click", function () { lb.classList.add("hidden"); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) lb.classList.add("hidden");
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lb) lb.classList.add("hidden");
  });
})();
