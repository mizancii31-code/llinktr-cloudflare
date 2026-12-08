/* Link Shortener & QR Studio Tools */
(function () {
  "use strict";

  const boot = window.LL.readBootstrap("tools-bootstrap");

  if (boot.mode === "shortener") {
    const form = document.getElementById("shortener-form");
    const resultBox = document.getElementById("shortener-result");
    const listEl = document.getElementById("short-links-list");
    const csrf = boot.csrf_token || "";

    async function loadList() {
      if (!listEl) return;
      try {
        const res = await window.LL.apiJson("/api/short-links");
        listEl.innerHTML = "";
        const items = res.short_links || [];
        if (items.length === 0) {
          listEl.appendChild(window.LL.createEl("p", "auth-subtitle", "Henüz kısa linkiniz yok."));
          return;
        }
        items.forEach(function (item) {
          const card = window.LL.createEl("div", "");
          card.style.cssText = "border:1px solid var(--border); border-radius:14px; padding:12px 14px; background:#090c11; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;";
          const left = document.createElement("div");
          left.style.minWidth = "0";
          const link = window.LL.createEl("a", "", window.location.origin + "/s/" + item.code);
          link.href = "/s/" + item.code;
          link.target = "_blank";
          link.rel = "noopener";
          link.style.cssText = "font-weight:700; color:var(--lime); display:block;";
          const sub = window.LL.createEl("div", "", (item.title ? item.title + " · " : "") + item.original_url);
          sub.style.cssText = "font-size:0.78rem; color:var(--text-muted); word-break:break-all;";
          left.appendChild(link);
          left.appendChild(sub);

          const right = document.createElement("div");
          right.style.cssText = "display:flex; gap:6px; align-items:center;";
          right.appendChild(window.LL.createEl("span", "badge badge-lime", item.clicks_count + " tık"));
          const del = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
          del.type = "button";
          del.addEventListener("click", async function () {
            try {
              await window.LL.apiJson("/api/short-links/" + item.id, { method: "DELETE" }, csrf);
              window.LL.showToast("Kısa link silindi.", "success");
              loadList();
            } catch (err) {
              window.LL.showToast(err.message, "error");
            }
          });
          right.appendChild(del);
          card.appendChild(left);
          card.appendChild(right);
          listEl.appendChild(card);
        });
      } catch (_err) {}
    }

    if (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          const res = await window.LL.apiJson(
            "/api/short-links",
            {
              method: "POST",
              body: JSON.stringify({
                original_url: document.getElementById("sh-url").value.trim(),
                custom_code: document.getElementById("sh-code").value.trim() || null,
                title: document.getElementById("sh-title").value.trim(),
              }),
            },
            csrf
          );
          const shortUrl = window.location.origin + "/s/" + res.short_link.code;
          resultBox.textContent = "Hazır Kısa Link: " + shortUrl;
          resultBox.classList.remove("hidden");
          form.reset();
          window.LL.showToast("Kısa link oluşturuldu!", "success");
          loadList();
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });
    }
    loadList();
  }

  if (boot.mode === "qr") {
    const form = document.getElementById("qr-studio-form");
    const img = document.getElementById("qr-preview-img");
    const dl = document.getElementById("qr-download-btn");
    if (form && img && dl) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const text = document.getElementById("qr-text").value.trim() || "https://llinktr.com";
        const dark = document.getElementById("qr-dark").value;
        const light = document.getElementById("qr-light").value;
        const base =
          "/api/public/qr.svg?text=" + encodeURIComponent(text) +
          "&dark=" + encodeURIComponent(dark) +
          "&light=" + encodeURIComponent(light);
        img.src = base + "&t=" + Date.now();
        dl.href = base + "&download=1";
        window.LL.showToast("QR kodu güncellendi.", "success");
      });
    }
  }
})();
