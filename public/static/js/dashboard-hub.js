/* llinktr.com Member Pages Hub (/panel) */
(function () {
  "use strict";

  const boot = window.LL.readBootstrap("hub-bootstrap");
  const csrf = boot.csrf_token || "";
  const maxPages = boot.max_pages || 10;

  let allPages = [];

  const gridEl = document.getElementById("hub-pages-grid");
  const searchEl = document.getElementById("hub-search");
  const statusEl = document.getElementById("hub-status");
  const sortEl = document.getElementById("hub-sort");
  const limitBadge = document.getElementById("hub-limit-badge");
  const openCreateBtn = document.getElementById("btn-open-create");

  function renderKpis(shortCount) {
    const views = allPages.reduce(function (s, p) { return s + (p.views_count || 0); }, 0);
    const clicks = allPages.reduce(function (s, p) { return s + (p.total_clicks || 0); }, 0);
    const activeCnt = allPages.filter(function (p) { return p.is_published; }).length;
    const ctr = views > 0 ? ((clicks / views) * 100).toFixed(1) : "0";
    const sorted = allPages.slice().sort(function (a, b) { return (b.total_clicks || 0) - (a.total_clicks || 0); });
    const best = sorted[0];

    document.getElementById("kpi-views").textContent = String(views);
    document.getElementById("kpi-clicks").textContent = String(clicks);
    document.getElementById("kpi-best").textContent = best ? best.title : "-";
    document.getElementById("kpi-best-sub").textContent = best ? "/@" + best.slug + " · " + (best.total_clicks || 0) + " tık" : "İlk sayfanı aç";
    document.getElementById("kpi-active").textContent = activeCnt + " / " + allPages.length;
    document.getElementById("kpi-ctr").textContent = ctr + "%";
    limitBadge.textContent = allPages.length + " / " + maxPages + " Sayfa";
    openCreateBtn.disabled = allPages.length >= maxPages;
    openCreateBtn.textContent = allPages.length >= maxPages ? "Limit Doldu (10/10)" : "+ Yeni Bio Sayfası";

    const scEl = document.getElementById("hub-short-count");
    if (scEl) scEl.textContent = "(" + (shortCount || 0) + " kayıtlı kısa link)";
  }

  function renderPages() {
    const q = (searchEl.value || "").trim().toLowerCase();
    const st = statusEl.value;
    const sortBy = sortEl.value;

    const list = allPages
      .filter(function (p) {
        if (st === "published" && !p.is_published) return false;
        if (st === "draft" && p.is_published) return false;
        if (q && !(p.title + " " + p.slug).toLowerCase().includes(q)) return false;
        return true;
      })
      .sort(function (a, b) {
        if (sortBy === "views") return (b.views_count || 0) - (a.views_count || 0);
        if (sortBy === "clicks") return (b.total_clicks || 0) - (a.total_clicks || 0);
        if (sortBy === "title") return String(a.title).localeCompare(String(b.title), "tr");
        return String(b.updated_at).localeCompare(String(a.updated_at));
      });

    gridEl.innerHTML = "";
    if (list.length === 0) {
      gridEl.appendChild(window.LL.createEl("p", "auth-subtitle", "Aranan kritere uygun bio sayfası bulunamadı."));
      return;
    }

    list.forEach(function (p) {
      const theme = p.resolved_theme || {};
      const card = window.LL.createEl("article", "hub-page-card");

      // Header
      const head = document.createElement("div");
      head.style.cssText = "display:flex; justify-content:space-between; align-items:flex-start; gap:8px;";
      const info = document.createElement("div");
      info.style.minWidth = "0";
      info.appendChild(window.LL.createEl("div", "", p.title)).style.cssText = "font-weight:800; font-size:1.02rem; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;";
      const slugLine = window.LL.createEl("div", "", "llinktr.com/@" + p.slug);
      slugLine.style.cssText = "font-size:0.78rem; color:var(--lime); font-weight:700;";
      info.appendChild(slugLine);
      head.appendChild(info);
      const statusRight = document.createElement("div");
      statusRight.style.cssText = "display:flex; align-items:center; gap:8px; flex-shrink:0;";
      statusRight.appendChild(window.LL.createEl("span", p.is_published ? "badge badge-success" : "badge badge-muted", p.is_published ? "Yayında" : "Durduruldu"));
      const swBtn = window.LL.createEl("button", "ll-switch" + (p.is_published ? " is-on" : ""));
      swBtn.type = "button";
      swBtn.setAttribute("role", "switch");
      swBtn.setAttribute("aria-checked", String(Boolean(p.is_published)));
      swBtn.setAttribute("aria-label", p.is_published ? "Sayfayı durdur" : "Sayfayı aktifleştir");
      swBtn.title = p.is_published ? "Aktif (Durdurmak için tıklayın)" : "Durduruldu (Aktifleştirmek için tıklayın)";
      swBtn.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/pages/" + p.id, { method: "PATCH", body: JSON.stringify({ is_published: !p.is_published }) }, csrf);
          window.LL.showToast(p.is_published ? "Sayfa durduruldu." : "Sayfa yayına alındı.", "success");
          loadHub();
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });
      statusRight.appendChild(swBtn);
      head.appendChild(statusRight);
      card.appendChild(head);

      // Theme Mini Preview
      const preview = window.LL.createEl("div", "hub-page-preview");
      preview.style.background = theme.bg_css || "#07090c";
      preview.style.backgroundSize = theme.bg_size || "auto";
      const miniPhone = window.LL.createEl("div", "hub-mini-phone");
      miniPhone.style.background = theme.card_bg || "rgba(16,20,28,0.88)";
      const b1 = window.LL.createEl("div", "hub-mini-bar");
      b1.style.background = theme.accent_color || "#D6FF00";
      const b2 = window.LL.createEl("div", "hub-mini-bar");
      b2.style.background = "rgba(255,255,255,0.28)";
      miniPhone.appendChild(b1);
      miniPhone.appendChild(b2);
      preview.appendChild(miniPhone);
      card.appendChild(preview);

      // Metrics
      const metrics = window.LL.createEl("div", "hub-page-metrics");
      const m1 = window.LL.createEl("div", "hub-metric-box");
      m1.appendChild(window.LL.createEl("strong", "", String(p.views_count || 0)));
      m1.appendChild(document.createTextNode("Görüntü"));
      const m2 = window.LL.createEl("div", "hub-metric-box");
      m2.appendChild(window.LL.createEl("strong", "", String(p.total_clicks || 0)));
      m2.appendChild(document.createTextNode("Tıklama"));
      const m3 = window.LL.createEl("div", "hub-metric-box");
      m3.appendChild(window.LL.createEl("strong", "", (p.block_count || 0) + "/50"));
      m3.appendChild(document.createTextNode("Blok"));
      metrics.appendChild(m1);
      metrics.appendChild(m2);
      metrics.appendChild(m3);
      card.appendChild(metrics);

      // Actions (First class "Düzenle" -> /builder/{id})
      const actions = window.LL.createEl("div", "hub-card-actions");

      const editLink = window.LL.createEl("a", "btn btn-primary btn-sm", "Düzenle");
      editLink.href = "/builder/" + p.id;
      editLink.style.flex = "1";
      actions.appendChild(editLink);

      const liveLink = window.LL.createEl("a", "btn btn-outline btn-sm", "Gör ↗");
      liveLink.href = "/@" + p.slug;
      liveLink.target = "_blank";
      liveLink.rel = "noopener";
      actions.appendChild(liveLink);

      const anBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "Analiz");
      anBtn.type = "button";
      anBtn.addEventListener("click", function () { openAnalytics(p.id); });
      actions.appendChild(anBtn);

      const dupBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "Çoğalt");
      dupBtn.type = "button";
      dupBtn.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/pages/" + p.id + "/duplicate", { method: "POST" }, csrf);
          window.LL.showToast("Sayfa kopyalandı.", "success");
          loadHub();
        } catch (err) { window.LL.showToast(err.message, "error"); }
      });
      actions.appendChild(dupBtn);

      const delBtn = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      delBtn.type = "button";
      delBtn.addEventListener("click", async function () {
        if (!window.confirm("/@" + p.slug + " sayfasını ve tüm bloklarını silmek istiyor musunuz?")) return;
        try {
          await window.LL.apiJson("/api/pages/" + p.id, { method: "DELETE" }, csrf);
          window.LL.showToast("Sayfa silindi.", "success");
          loadHub();
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });
      actions.appendChild(delBtn);

      card.appendChild(actions);
      gridEl.appendChild(card);
    });
  }

  async function openAnalytics(pageId) {
    const modal = document.getElementById("analytics-modal");
    const body = document.getElementById("an-body");
    try {
      const res = await window.LL.apiJson("/api/pages/" + pageId);
      document.getElementById("an-title").textContent = "/@" + res.page.slug + " — Performans Analizi";
      body.innerHTML = "";
      const summary = window.LL.createEl("div", "hub-page-metrics");
      summary.style.marginBottom = "14px";
      [
        [res.analytics.views, "Görüntülenme"],
        [res.analytics.clicks, "Toplam Tıklama"],
        [res.analytics.ctr + "%", "CTR Oranı"],
      ].forEach(function (pair) {
        const box = window.LL.createEl("div", "hub-metric-box");
        box.appendChild(window.LL.createEl("strong", "", String(pair[0])));
        box.appendChild(document.createTextNode(pair[1]));
        summary.appendChild(box);
      });
      body.appendChild(summary);

      const list = document.createElement("div");
      list.style.cssText = "display:flex; flex-direction:column; gap:8px;";
      (res.blocks || []).forEach(function (b) {
        const row = document.createElement("div");
        row.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:8px 12px; border:1px solid var(--border); border-radius:10px;";
        row.appendChild(window.LL.createEl("span", "", b.title));
        row.appendChild(window.LL.createEl("span", "badge badge-lime", b.clicks_count + " tık"));
        list.appendChild(row);
      });
      body.appendChild(list);
      modal.classList.remove("hidden");
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  }

  async function loadHub() {
    const res = await window.LL.apiJson("/api/pages");
    allPages = res.pages || [];
    renderKpis(res.short_links_count || 0);
    renderPages();
  }

  // Create Page Modal
  const createModal = document.getElementById("create-page-modal");
  openCreateBtn.addEventListener("click", function () { createModal.classList.remove("hidden"); });
  document.getElementById("cp-close").addEventListener("click", function () { createModal.classList.add("hidden"); });
  document.getElementById("cp-cancel").addEventListener("click", function () { createModal.classList.add("hidden"); });

  document.getElementById("create-page-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    try {
      const res = await window.LL.apiJson(
        "/api/pages",
        {
          method: "POST",
          body: JSON.stringify({
            slug: document.getElementById("cp-slug").value.trim(),
            title: document.getElementById("cp-title").value.trim(),
            bio: document.getElementById("cp-bio").value.trim(),
            layout_mode: document.getElementById("cp-layout").value,
          }),
        },
        csrf
      );
      window.location.href = "/builder/" + res.page.id;
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  // Analytics & Account Modals
  document.getElementById("an-close").addEventListener("click", function () {
    document.getElementById("analytics-modal").classList.add("hidden");
  });
  const accModal = document.getElementById("account-modal");
  document.getElementById("btn-account-modal").addEventListener("click", function () { accModal.classList.remove("hidden"); });
  document.getElementById("acc-close").addEventListener("click", function () { accModal.classList.add("hidden"); });
  document.getElementById("account-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const emailInput = document.getElementById("acc-email");
    const newEmail = emailInput ? emailInput.value.trim().toLowerCase() : "";
    const initialEmail = emailInput ? (emailInput.getAttribute("data-initial-email") || "").trim().toLowerCase() : "";
    const curPw = document.getElementById("acc-cur-pw").value;
    const np = document.getElementById("acc-new-pw").value;
    const payload = { full_name: document.getElementById("acc-fullname").value.trim() };
    const emailChanged = Boolean(emailInput && newEmail && newEmail !== initialEmail);
    if (emailChanged) {
      if (!curPw) {
        window.LL.showToast("E-posta değişikliği için mevcut parolanızı girmelisiniz.", "error");
        return;
      }
      payload.email = newEmail;
      payload.current_password = curPw;
    }
    if (np) {
      if (!curPw) {
        window.LL.showToast("Parola değişikliği için mevcut parolanızı girmelisiniz.", "error");
        return;
      }
      payload.current_password = curPw;
      payload.new_password = np;
    }
    try {
      const res = await window.LL.apiJson("/api/auth/profile", { method: "PATCH", body: JSON.stringify(payload) }, csrf);
      if (emailInput && res.user && res.user.email) {
        emailInput.value = res.user.email;
        emailInput.setAttribute("data-initial-email", res.user.email);
      }
      document.getElementById("acc-cur-pw").value = "";
      document.getElementById("acc-new-pw").value = "";
      accModal.classList.add("hidden");
      window.LL.showToast("Hesap bilgileri güncellendi.", "success");
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  searchEl.addEventListener("input", renderPages);
  statusEl.addEventListener("change", renderPages);
  sortEl.addEventListener("change", renderPages);

  document.getElementById("btn-logout").addEventListener("click", async function () {
    await window.LL.apiJson("/api/auth/logout", { method: "POST" }, csrf);
    window.location.href = "/";
  });

  loadHub().catch(function (err) {
    window.LL.showToast(err.message, "error");
  });

  setInterval(function () {
    if (document.hidden) return;
    loadHub().catch(function () {});
  }, 10000);
})();
