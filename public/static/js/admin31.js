/* llinktr.com Super Admin31 Multi-Page Console Controller */
(function () {
  "use strict";

  const boot = window.LL.readBootstrap("admin31-bootstrap");
  const csrf = boot.csrf_token || "";
  const activeNav = boot.active_nav || "overview";
  const currentUserId = boot.current_user_id;
  const root = document.getElementById("admin31-root");

  document.getElementById("a31-logout-btn").addEventListener("click", async function () {
    await window.LL.apiJson("/api/auth/logout", { method: "POST" }, csrf);
    window.location.href = "/admin31/giris";
  });

  function fieldRow(label, inputEl) {
    const f = window.LL.createEl("div", "field");
    const l = document.createElement("label");
    l.textContent = label;
    f.appendChild(l);
    f.appendChild(inputEl);
    return f;
  }

  function projectTurkeySvg(lat, lng) {
    const x = 24 + ((Number(lng) - 25.6) / (44.8 - 25.6)) * 752;
    const y = 310 - ((Number(lat) - 35.8) / (42.2 - 35.8)) * 284;
    return {
      x: Math.min(765, Math.max(35, x)),
      y: Math.min(305, Math.max(30, y)),
    };
  }

  function renderTurkeySvgMap(geoList) {
    const NS = "http://www.w3.org/2000/svg";
    const wrap = window.LL.createEl("div", "turkey-map-box");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 800 340");
    svg.setAttribute("class", "turkey-svg-map");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Türkiye Ziyaretçi Yoğunluk Haritası");

    // Subtle coordinate grid
    for (let gx = 80; gx < 800; gx += 80) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", gx); l.setAttribute("y1", 10);
      l.setAttribute("x2", gx); l.setAttribute("y2", 330);
      l.setAttribute("stroke", "rgba(214,255,0,0.06)");
      svg.appendChild(l);
    }
    for (let gy = 60; gy < 330; gy += 60) {
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", 10); l.setAttribute("y1", gy);
      l.setAttribute("x2", 790); l.setAttribute("y2", gy);
      l.setAttribute("stroke", "rgba(214,255,0,0.06)");
      svg.appendChild(l);
    }

    // Thrace + Anatolia realistic vector silhouette
    const thrace = document.createElementNS(NS, "path");
    thrace.setAttribute("class", "turkey-land");
    thrace.setAttribute("d", "M 54,48 L 104,38 L 146,52 L 154,70 L 116,84 L 82,102 L 66,86 L 46,66 Z");
    svg.appendChild(thrace);

    const anatolia = document.createElementNS(NS, "path");
    anatolia.setAttribute("class", "turkey-land");
    anatolia.setAttribute(
      "d",
      "M 142,88 L 198,80 L 245,74 L 288,82 L 336,64 L 385,56 L 435,72 L 495,86 L 560,88 L 620,82 L 675,62 L 732,68 L 764,95 L 774,142 L 760,185 L 772,224 L 740,256 L 670,262 L 605,270 L 542,272 L 482,278 L 435,286 L 408,308 L 386,296 L 372,276 L 325,286 L 265,296 L 210,308 L 152,292 L 110,276 L 74,236 L 66,184 L 74,138 L 96,108 L 128,100 Z"
    );
    svg.appendChild(anatolia);

    // Sea of Marmara & Lake Van hints
    const marmara = document.createElementNS(NS, "path");
    marmara.setAttribute("class", "turkey-marmara");
    marmara.setAttribute("d", "M 92,98 Q 124,84 150,90 Q 144,104 114,104 Z");
    svg.appendChild(marmara);

    const vanLake = document.createElementNS(NS, "ellipse");
    vanLake.setAttribute("class", "turkey-marmara");
    vanLake.setAttribute("cx", "698");
    vanLake.setAttribute("cy", "192");
    vanLake.setAttribute("rx", "20");
    vanLake.setAttribute("ry", "12");
    svg.appendChild(vanLake);

    const readout = window.LL.createEl("div", "turkey-readout");
    const rLeft = window.LL.createEl("span", "", "Şehir seçerek trafik detayını inceleyin");
    const rRight = window.LL.createEl("strong", "", "");
    readout.appendChild(rLeft);
    readout.appendChild(rRight);

    function showCity(pt) {
      rLeft.textContent = pt.city + " (Türkiye)";
      rRight.textContent = pt.count + " görüntüleme / tıklama";
      rRight.style.color = "var(--lime)";
    }

    const pts = (geoList && geoList.length) ? geoList : [{ city: "İstanbul", lat: 41.0082, lng: 28.9784, count: 0 }];
    const maxCnt = Math.max.apply(null, pts.map(function (p) { return p.count || 1; }).concat([1]));
    showCity(pts[0]);

    pts.forEach(function (pt, idx) {
      const pos = projectTurkeySvg(pt.lat, pt.lng);
      const r = Math.round(10 + ((pt.count || 0) / maxCnt) * 7);
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "turkey-pin-group");

      const pulse = document.createElementNS(NS, "circle");
      pulse.setAttribute("class", "turkey-pin-pulse");
      pulse.setAttribute("cx", pos.x);
      pulse.setAttribute("cy", pos.y);
      pulse.setAttribute("r", r + 5);
      pulse.style.animationDelay = (idx * 0.35) + "s";

      const core = document.createElementNS(NS, "circle");
      core.setAttribute("class", "turkey-pin-core");
      core.setAttribute("cx", pos.x);
      core.setAttribute("cy", pos.y);
      core.setAttribute("r", r);

      const num = document.createElementNS(NS, "text");
      num.setAttribute("class", "turkey-pin-text");
      num.setAttribute("x", pos.x);
      num.setAttribute("y", pos.y);
      num.textContent = String(pt.count || 0);

      const lbl = document.createElementNS(NS, "text");
      lbl.setAttribute("class", "turkey-pin-city");
      lbl.setAttribute("x", pos.x);
      lbl.setAttribute("y", pos.y - r - 7);
      lbl.textContent = pt.city;

      const ttl = document.createElementNS(NS, "title");
      ttl.textContent = pt.city + ": " + pt.count + " etkileşim";

      g.appendChild(ttl);
      g.appendChild(pulse);
      g.appendChild(core);
      g.appendChild(num);
      g.appendChild(lbl);
      g.addEventListener("mouseenter", function () { showCity(pt); });
      g.addEventListener("click", function () { showCity(pt); });
      svg.appendChild(g);
    });

    wrap.appendChild(svg);
    wrap.appendChild(readout);
    return wrap;
  }

  // 1. OVERVIEW + ANALYTICS + TURKEY MAP
  async function renderOverview(preset) {
    const data = await window.LL.apiJson("/api/admin31/analytics?preset=" + encodeURIComponent(preset || "7d"));
    const k = data.kpis || {};
    root.innerHTML = "";

    // Filter Bar
    const filterCard = window.LL.createEl("div", "admin-card");
    const filterRow = document.createElement("div");
    filterRow.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;";
    filterRow.appendChild(window.LL.createEl("span", "", "Tarih Aralığı: " + data.range.start + " → " + data.range.end));
    const btnGroup = document.createElement("div");
    btnGroup.style.cssText = "display:flex; gap:6px; flex-wrap:wrap;";
    [["today", "Bugün"], ["7d", "Son 7 Gün"], ["30d", "Son 30 Gün"], ["month", "Bu Ay"]].forEach(function (pair) {
      const b = window.LL.createEl("button", "btn btn-sm " + ((preset || "7d") === pair[0] ? "btn-primary" : "btn-outline"), pair[1]);
      b.type = "button";
      b.addEventListener("click", function () { renderOverview(pair[0]); });
      btnGroup.appendChild(b);
    });
    filterRow.appendChild(btnGroup);
    filterCard.appendChild(filterRow);
    root.appendChild(filterCard);

    // KPI Grid
    const kpiGrid = window.LL.createEl("div", "admin-kpi-grid");
    [
      ["Toplam Kullanıcı", k.total_users],
      ["Bio Sayfası (Yayında)", (k.published_pages || 0) + " / " + (k.total_pages || 0)],
      ["Toplam Blok / Kısa Link", (k.total_blocks || 0) + " / " + (k.total_short_links || 0)],
      ["Görüntüleme / Tıklama", (k.total_views || 0) + " / " + (k.total_clicks || 0)],
    ].forEach(function (pair) {
      const card = window.LL.createEl("div", "admin-kpi");
      card.appendChild(window.LL.createEl("div", "admin-kpi-label", pair[0]));
      card.appendChild(window.LL.createEl("div", "admin-kpi-val", String(pair[1] || 0)));
      kpiGrid.appendChild(card);
    });
    root.appendChild(kpiGrid);

    // 2-Col: Chart + Turkey Map
    const two = window.LL.createEl("div", "admin-grid-2");

    // Left: Time Series + Live Activity
    const leftCol = document.createElement("div");
    const chartCard = window.LL.createEl("div", "admin-card");
    chartCard.appendChild(window.LL.createEl("h3", "", "Zaman Dağılımı (Görüntüleme & Tıklama)")).style.marginTop = "0";
    const bars = window.LL.createEl("div", "chart-bars");
    const series = data.time_series || [];
    const maxVal = Math.max.apply(null, series.map(function (s) { return (s.views || 0) + (s.clicks || 0); }).concat([1]));
    series.forEach(function (s) {
      const col = window.LL.createEl("div", "chart-bar-col");
      const total = (s.views || 0) + (s.clicks || 0);
      const fill = window.LL.createEl("div", "chart-bar-fill");
      fill.style.height = Math.max(10, Math.round((total / maxVal) * 100)) + "%";
      fill.title = s.day + ": " + total + " etkileşim";
      col.appendChild(fill);
      col.appendChild(window.LL.createEl("span", "chart-bar-label", String(s.day).slice(5)));
      bars.appendChild(col);
    });
    chartCard.appendChild(bars);
    leftCol.appendChild(chartCard);

    const liveCard = window.LL.createEl("div", "admin-card");
    liveCard.appendChild(window.LL.createEl("h3", "", "Canlı Özet & Öne Çıkanlar")).style.marginTop = "0";
    const lv = data.live || {};
    const rows = [
      ["En Popüler Sayfa", lv.top_page ? "/@" + lv.top_page.slug + " (" + lv.top_page.views_count + " gör.)" : "-"],
      ["En Çok Tıklanan Blok", lv.top_block ? lv.top_block.title + " (" + lv.top_block.clicks_count + " tık)" : "-"],
      ["Okunmamış İletişim Formu", String(k.unread_messages || 0) + " mesaj"],
    ];
    rows.forEach(function (r) {
      const line = document.createElement("div");
      line.style.cssText = "display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border); font-size:0.88rem;";
      line.appendChild(window.LL.createEl("span", "", r[0]));
      line.appendChild(window.LL.createEl("strong", "", r[1]));
      liveCard.appendChild(line);
    });
    leftCol.appendChild(liveCard);
    two.appendChild(leftCol);

    // Right: Local Interactive SVG Turkey Visitor Map
    const mapCard = window.LL.createEl("div", "admin-card");
    mapCard.appendChild(window.LL.createEl("h3", "", "Türkiye Ziyaretçi Haritası")).style.marginTop = "0";
    mapCard.appendChild(renderTurkeySvgMap(data.geo || []));

    const geoList = document.createElement("div");
    geoList.style.cssText = "display:flex; flex-wrap:wrap; gap:8px; margin-top:12px;";
    (data.geo || []).slice(0, 8).forEach(function (pt) {
      geoList.appendChild(window.LL.createEl("span", "badge badge-lime", pt.city + ": " + pt.count));
    });
    mapCard.appendChild(geoList);
    two.appendChild(mapCard);

    root.appendChild(two);
  }

  // 2. USERS
  async function renderUsers(query) {
    const res = await window.LL.apiJson("/api/admin31/users?q=" + encodeURIComponent(query || ""));
    root.innerHTML = "";
    const card = window.LL.createEl("div", "admin-card");
    const search = document.createElement("input");
    search.className = "input";
    search.type = "search";
    search.placeholder = "Kullanıcı ara...";
    search.value = query || "";
    search.style.maxWidth = "320px";
    search.style.marginBottom = "14px";
    search.addEventListener("input", function () { renderUsers(search.value); });
    card.appendChild(search);

    const wrap = window.LL.createEl("div", "table-scroll");
    const tbl = window.LL.createEl("table", "admin-table");
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["ID", "Kullanıcı", "Rol", "Sayfalar", "Durum", "İşlemler"].forEach(function (h) { hr.appendChild(window.LL.createEl("th", "", h)); });
    thead.appendChild(hr);
    tbl.appendChild(thead);

    const tbody = document.createElement("tbody");
    (res.users || []).forEach(function (u) {
      const tr = document.createElement("tr");
      tr.appendChild(window.LL.createEl("td", "", "#" + u.id));
      const uCell = document.createElement("td");
      uCell.appendChild(window.LL.createEl("div", "", u.full_name + " (@" + u.username + ")"));
      uCell.appendChild(window.LL.createEl("div", "", u.email)).style.cssText = "font-size:0.78rem; color:var(--text-muted);";
      tr.appendChild(uCell);
      tr.appendChild(window.LL.createEl("td", "", u.role));
      tr.appendChild(window.LL.createEl("td", "", u.page_count + " sayfa · " + u.total_views + " gör."));
      const st = document.createElement("td");
      st.appendChild(window.LL.createEl("span", u.is_active ? "badge badge-success" : "badge badge-danger", u.is_active ? "Aktif" : "Askıda"));
      tr.appendChild(st);

      const act = document.createElement("td");
      const row = window.LL.createEl("div", "action-row");
      const eBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "E-posta Değiştir");
      eBtn.type = "button";
      eBtn.addEventListener("click", async function () {
        const nextEmail = window.prompt("@" + u.username + " için yeni e-posta / Gmail adresini girin:", u.email || "");
        if (nextEmail === null) return;
        const trimmed = String(nextEmail).trim();
        if (!trimmed || trimmed === String(u.email || "").trim()) return;
        try {
          await window.LL.apiJson("/api/admin31/users/" + u.id, { method: "PATCH", body: JSON.stringify({ email: trimmed }) }, csrf);
          window.LL.showToast("Kullanıcı e-postası güncellendi.", "success");
          renderUsers(search.value);
        } catch (err) { window.LL.showToast(err.message, "error"); }
      });
      row.appendChild(eBtn);
      if (u.id !== currentUserId) {
        const tBtn = window.LL.createEl("button", "btn btn-outline btn-sm", u.is_active ? "Askıya Al" : "Aktifleştir");
        tBtn.type = "button";
        tBtn.addEventListener("click", async function () {
          try {
            await window.LL.apiJson("/api/admin31/users/" + u.id, { method: "PATCH", body: JSON.stringify({ is_active: !u.is_active }) }, csrf);
            window.LL.showToast("Kullanıcı durumu güncellendi.", "success");
            renderUsers(search.value);
          } catch (err) { window.LL.showToast(err.message, "error"); }
        });
        const dBtn = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
        dBtn.type = "button";
        dBtn.addEventListener("click", async function () {
          if (!window.confirm("@" + u.username + " silinsin mi?")) return;
          try {
            await window.LL.apiJson("/api/admin31/users/" + u.id, { method: "DELETE" }, csrf);
            window.LL.showToast("Kullanıcı silindi.", "success");
            renderUsers(search.value);
          } catch (err) { window.LL.showToast(err.message, "error"); }
        });
        row.appendChild(tBtn);
        row.appendChild(dBtn);
      } else {
        row.appendChild(window.LL.createEl("span", "badge badge-lime", "Mevcut Oturum"));
      }
      act.appendChild(row);
      tr.appendChild(act);
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    card.appendChild(wrap);
    root.appendChild(card);
  }

  // 3. PAGES
  async function renderPages(query) {
    const res = await window.LL.apiJson("/api/admin31/pages?q=" + encodeURIComponent(query || ""));
    root.innerHTML = "";
    const card = window.LL.createEl("div", "admin-card");
    const search = document.createElement("input");
    search.className = "input";
    search.type = "search";
    search.placeholder = "Sayfa slug, başlık veya sahip ara...";
    search.value = query || "";
    search.style.maxWidth = "340px";
    search.style.marginBottom = "14px";
    search.addEventListener("input", function () { renderPages(search.value); });
    card.appendChild(search);

    const wrap = window.LL.createEl("div", "table-scroll");
    const tbl = window.LL.createEl("table", "admin-table");
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["Adres", "Başlık & Sahip", "Tema / Düzen", "Trafik", "Durum", "İşlemler"].forEach(function (h) { hr.appendChild(window.LL.createEl("th", "", h)); });
    thead.appendChild(hr);
    tbl.appendChild(thead);

    const tbody = document.createElement("tbody");
    (res.pages || []).forEach(function (p) {
      const tr = document.createElement("tr");
      const sCell = document.createElement("td");
      const a = window.LL.createEl("a", "", "/@" + p.slug);
      a.href = "/@" + p.slug;
      a.target = "_blank";
      a.rel = "noopener";
      a.style.cssText = "color:var(--lime); font-weight:700;";
      sCell.appendChild(a);
      tr.appendChild(sCell);

      const tCell = document.createElement("td");
      tCell.appendChild(window.LL.createEl("div", "", p.title));
      tCell.appendChild(window.LL.createEl("div", "", "@" + p.owner_username)).style.cssText = "font-size:0.78rem; color:var(--text-muted);";
      tr.appendChild(tCell);
      tr.appendChild(window.LL.createEl("td", "", p.theme_id + " / " + p.layout_mode));
      tr.appendChild(window.LL.createEl("td", "", p.block_count + " blok · " + p.views_count + " gör. · " + p.total_clicks + " tık"));

      const st = document.createElement("td");
      st.appendChild(window.LL.createEl("span", p.is_published ? "badge badge-success" : "badge badge-danger", p.is_published ? "Yayında" : "Pasif"));
      tr.appendChild(st);

      const act = document.createElement("td");
      const row = window.LL.createEl("div", "action-row");
      const pBtn = window.LL.createEl("button", "btn btn-outline btn-sm", p.is_published ? "Durdur" : "Yayınla");
      pBtn.type = "button";
      pBtn.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/pages/" + p.id, { method: "PATCH", body: JSON.stringify({ is_published: !p.is_published }) }, csrf);
        renderPages(search.value);
      });
      const fBtn = window.LL.createEl("button", "btn btn-outline btn-sm", p.is_featured ? "Vitrinden Çıkar" : "Vitrine Al");
      fBtn.type = "button";
      fBtn.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/pages/" + p.id, { method: "PATCH", body: JSON.stringify({ is_featured: !p.is_featured }) }, csrf);
        renderPages(search.value);
      });
      const dBtn = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      dBtn.type = "button";
      dBtn.addEventListener("click", async function () {
        if (!window.confirm("/@" + p.slug + " kalıcı olarak silinsin mi?")) return;
        await window.LL.apiJson("/api/admin31/pages/" + p.id, { method: "DELETE" }, csrf);
        renderPages(search.value);
      });
      row.appendChild(pBtn);
      row.appendChild(fBtn);
      row.appendChild(dBtn);
      act.appendChild(row);
      tr.appendChild(act);
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    card.appendChild(wrap);
    root.appendChild(card);
  }

  // 4. GLOBAL THEME STUDIO (TEMA EKLE / YÖNET)
  async function renderThemes() {
    const res = await window.LL.apiJson("/api/admin31/themes");
    root.innerHTML = "";

    const createCard = window.LL.createEl("div", "admin-card");
    createCard.appendChild(window.LL.createEl("h2", "", "Yeni Global Tema Ekle (Tüm Kullanıcılar Kullanabilir)")).style.marginTop = "0";
    const form = document.createElement("form");
    form.style.cssText = "display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px;";

    const iName = Object.assign(document.createElement("input"), { className: "input", type: "text", required: true, placeholder: "Örn. Elektrik Mor Gece" });
    const iDesc = Object.assign(document.createElement("input"), { className: "input", type: "text", placeholder: "Kısa açıklama" });
    const sType = document.createElement("select");
    sType.className = "select";
    [["gradient", "Gradyan"], ["solid", "Düz Renk"], ["grid", "Izgara Desen"]].forEach(function (p) {
      const o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; sType.appendChild(o);
    });
    const sBtn = document.createElement("select");
    sBtn.className = "select";
    [["neon", "Neon"], ["solid", "Dolu"], ["glass", "Buzlu Cam"], ["outline", "Çerçeveli"], ["brutal", "Brutal"]].forEach(function (p) {
      const o = document.createElement("option"); o.value = p[0]; o.textContent = p[1]; sBtn.appendChild(o);
    });
    const cBg1 = Object.assign(document.createElement("input"), { className: "input", type: "color", value: "#0D0B1A" });
    const cBg2 = Object.assign(document.createElement("input"), { className: "input", type: "color", value: "#2A154D" });
    const cAccent = Object.assign(document.createElement("input"), { className: "input", type: "color", value: "#D6FF00" });
    const cText = Object.assign(document.createElement("input"), { className: "input", type: "color", value: "#F8FAFC" });
    [cBg1, cBg2, cAccent, cText].forEach(function (el) { el.style.height = "42px"; el.style.padding = "4px"; });

    form.appendChild(fieldRow("Tema Adı", iName));
    form.appendChild(fieldRow("Açıklama", iDesc));
    form.appendChild(fieldRow("Zemin Tipi", sType));
    form.appendChild(fieldRow("Buton Stili", sBtn));
    form.appendChild(fieldRow("Zemin Renk 1", cBg1));
    form.appendChild(fieldRow("Zemin Renk 2", cBg2));
    form.appendChild(fieldRow("Vurgu Rengi", cAccent));
    form.appendChild(fieldRow("Yazı Rengi", cText));

    const submitWrap = document.createElement("div");
    submitWrap.style.cssText = "grid-column: 1 / -1;";
    const subBtn = window.LL.createEl("button", "btn btn-primary", "Global Tema Olarak Yayınla");
    subBtn.type = "submit";
    submitWrap.appendChild(subBtn);
    form.appendChild(submitWrap);

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        await window.LL.apiJson(
          "/api/admin31/themes",
          {
            method: "POST",
            body: JSON.stringify({
              name: iName.value.trim(),
              description: iDesc.value.trim() || "Admin31 özel global teması",
              category: "custom",
              bg_type: sType.value,
              button_style: sBtn.value,
              bg_primary: cBg1.value,
              bg_secondary: cBg2.value,
              accent_color: cAccent.value,
              button_bg: cAccent.value,
              text_color: cText.value,
            }),
          },
          csrf
        );
        window.LL.showToast("Yeni global tema eklendi!", "success");
        renderThemes();
      } catch (err) { window.LL.showToast(err.message, "error"); }
    });
    createCard.appendChild(form);
    root.appendChild(createCard);

    // List All Themes
    const listCard = window.LL.createEl("div", "admin-card");
    listCard.appendChild(window.LL.createEl("h3", "", "Sistemdeki Tüm Temalar (" + (res.themes || []).length + ")")).style.marginTop = "0";
    const grid = document.createElement("div");
    grid.style.cssText = "display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:12px;";
    (res.themes || []).forEach(function (t) {
      const box = document.createElement("div");
      box.style.cssText = "border:1px solid var(--border); border-radius:14px; padding:12px; background:#0b0f15;";
      const sw = document.createElement("div");
      sw.style.cssText = "height:52px; border-radius:10px; margin-bottom:8px; border:1px solid rgba(255,255,255,0.14);";
      sw.style.background = t.bg_css;
      sw.style.backgroundSize = t.bg_size || "auto";
      box.appendChild(sw);
      box.appendChild(window.LL.createEl("div", "", t.name)).style.fontWeight = "700";
      box.appendChild(window.LL.createEl("div", "", t.scope + " · " + t.category)).style.cssText = "font-size:0.76rem; color:var(--text-muted); margin-bottom:8px;";
      if (t.scope !== "builtin") {
        const del = window.LL.createEl("button", "btn btn-danger btn-sm", "Temayı Sil");
        del.type = "button";
        del.addEventListener("click", async function () {
          await window.LL.apiJson("/api/admin31/themes/" + t.id, { method: "DELETE" }, csrf);
          window.LL.showToast("Tema silindi.", "success");
          renderThemes();
        });
        box.appendChild(del);
      }
      grid.appendChild(box);
    });
    listCard.appendChild(grid);
    root.appendChild(listCard);
  }

  // 5. HOME CMS & SHOWCASE MANAGEMENT
  async function renderHomeCms() {
    const res = await window.LL.apiJson("/api/admin31/home-settings");
    const s = res.settings || {};
    const allPages = res.pages || [];
    root.innerHTML = "";

    // Card A: Live Hero Showcase Selector + Direct Builder Link
    const heroCard = window.LL.createEl("div", "admin-card");
    heroCard.appendChild(window.LL.createEl("h2", "", "Ana Sayfa Telefon Vitrini (Canlı Link Sayfası)")).style.marginTop = "0";
    const heroHint = window.LL.createEl("p", "", "Ana sayfa açıldığında ziyaretçilere gösterilen canlı telefon vitrinini buradan seçebilir veya doğrudan Bio Stüdyo'da düzenleyebilirsiniz.");
    heroHint.style.cssText = "color:var(--text-muted); font-size:0.88rem; margin:0 0 12px;";
    heroCard.appendChild(heroHint);

    const selShowcase = document.createElement("select");
    selShowcase.className = "select";
    const curSlug = (s.hero_showcase_slug || "llinktr").toLowerCase();
    allPages.forEach(function (p) {
      if (!p.is_published) return;
      const opt = document.createElement("option");
      opt.value = p.slug;
      opt.textContent = "/@" + p.slug + " — " + p.title + " (" + p.views_count + " gör.)";
      if (p.slug.toLowerCase() === curSlug) opt.selected = true;
      selShowcase.appendChild(opt);
    });

    const heroActions = document.createElement("div");
    heroActions.style.cssText = "display:flex; gap:10px; flex-wrap:wrap; align-items:center; margin-top:10px;";
    const editHeroBtn = window.LL.createEl("a", "btn btn-primary btn-sm", "Seçili Vitrin Sayfasını Stüdyoda Düzenle ↗");
    function syncHeroEditHref() {
      const found = allPages.find(function (p) { return p.slug.toLowerCase() === selShowcase.value.toLowerCase(); });
      if (found) {
        editHeroBtn.href = "/builder/" + found.id;
        editHeroBtn.target = "_blank";
        editHeroBtn.rel = "noopener";
      }
    }
    syncHeroEditHref();
    selShowcase.addEventListener("change", syncHeroEditHref);
    heroCard.appendChild(fieldRow("Ana Sayfada Gösterilecek Link Sayfası", selShowcase));
    heroActions.appendChild(editHeroBtn);
    heroCard.appendChild(heroActions);
    root.appendChild(heroCard);

    // Card B: Hero Texts & Image Form
    const card = window.LL.createEl("div", "admin-card");
    card.appendChild(window.LL.createEl("h2", "", "Ana Sayfa Başlık & CTA Metinleri")).style.marginTop = "0";
    const form = document.createElement("form");
    const iBadge = Object.assign(document.createElement("input"), { className: "input", value: s.hero_badge || "" });
    const iTitle = Object.assign(document.createElement("input"), { className: "input", value: s.hero_title || "" });
    const iSub = Object.assign(document.createElement("textarea"), { className: "textarea", value: s.hero_subtitle || "" });
    const iCta = Object.assign(document.createElement("input"), { className: "input", value: s.hero_cta_text || "Ücretsiz Başla" });
    const iImg = Object.assign(document.createElement("input"), { className: "input", value: s.hero_image || "/static/assets/brand/hero-phone.jpg" });

    form.appendChild(fieldRow("Üst Rozet Yazısı", iBadge));
    form.appendChild(fieldRow("Hero Ana Başlık", iTitle));
    form.appendChild(fieldRow("Hero Alt Açıklama", iSub));
    form.appendChild(fieldRow("Ana CTA Buton Yazısı", iCta));
    form.appendChild(fieldRow("Hero Görsel Yolu (Önerilen: 1200×900 px)", iImg));
    const save = window.LL.createEl("button", "btn btn-primary", "Ana Sayfa Ayarlarını Kaydet");
    save.type = "submit";
    form.appendChild(save);

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        await window.LL.apiJson(
          "/api/admin31/home-settings",
          {
            method: "PUT",
            body: JSON.stringify({
              hero_badge: iBadge.value.trim(),
              hero_title: iTitle.value.trim(),
              hero_subtitle: iSub.value.trim(),
              hero_cta_text: iCta.value.trim(),
              hero_image: iImg.value.trim(),
              hero_showcase_slug: selShowcase.value || "llinktr",
            }),
          },
          csrf
        );
        window.LL.showToast("Ana sayfa metinleri ve vitrin seçimi güncellendi!", "success");
      } catch (err) { window.LL.showToast(err.message, "error"); }
    });
    card.appendChild(form);
    root.appendChild(card);

    // Card C: Featured Example Profiles Control
    const featCard = window.LL.createEl("div", "admin-card");
    featCard.appendChild(window.LL.createEl("h2", "", "Sektörel Örnek Profiller Bölümü (Ana Sayfa)")).style.marginTop = "0";
    const featHint = window.LL.createEl("p", "", "Ana sayfadaki 'Sektörel Örnek Profiller' (#ornekler) alanında yalnızca burada işaretlediğiniz yayınlanmış sayfalar görünür.");
    featHint.style.cssText = "color:var(--text-muted); font-size:0.86rem; margin:0 0 12px;";
    featCard.appendChild(featHint);

    allPages.forEach(function (p) {
      const row = window.LL.createEl("div", "featured-toggle-row");
      const left = document.createElement("div");
      const link = window.LL.createEl("a", "", "/@" + p.slug);
      link.href = "/@" + p.slug;
      link.target = "_blank";
      link.rel = "noopener";
      link.style.cssText = "color:var(--lime); font-weight:700;";
      left.appendChild(link);
      left.appendChild(window.LL.createEl("span", "", " · " + p.title + " (" + p.views_count + " gör.)")).style.cssText = "font-size:0.86rem; color:var(--text-muted);";
      if (!p.is_published) {
        const badge = window.LL.createEl("span", "badge badge-danger", "Pasif");
        badge.style.marginLeft = "8px";
        left.appendChild(badge);
      }

      const right = document.createElement("div");
      right.style.cssText = "display:flex; gap:8px; align-items:center;";
      const btn = window.LL.createEl("button", "btn btn-sm " + (p.is_featured ? "btn-primary" : "btn-outline"), p.is_featured ? "✓ Ana Sayfada Gösteriliyor" : "+ Ana Sayfaya Ekle");
      btn.type = "button";
      btn.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/pages/" + p.id, { method: "PATCH", body: JSON.stringify({ is_featured: !p.is_featured }) }, csrf);
        window.LL.showToast("Örnek profil vitrini güncellendi.", "success");
        renderHomeCms();
      });
      right.appendChild(btn);
      row.appendChild(left);
      row.appendChild(right);
      featCard.appendChild(row);
    });
    root.appendChild(featCard);
  }

  // 6. BLOG & HELP CMS
  async function renderContentCms() {
    const [bRes, hRes] = await Promise.all([
      window.LL.apiJson("/api/admin31/blog"),
      window.LL.apiJson("/api/admin31/help"),
    ]);
    root.innerHTML = "";

    // Blog section
    const bCard = window.LL.createEl("div", "admin-card");
    bCard.appendChild(window.LL.createEl("h2", "", "Blog Yazıları (" + (bRes.posts || []).length + ")")).style.marginTop = "0";
    const bForm = document.createElement("form");
    bForm.style.cssText = "display:grid; grid-template-columns:repeat(auto-fit, minmax(210px,1fr)); gap:10px; margin-bottom:16px;";
    const bSlug = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "yeni-yazi-slug" });
    const bTitle = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Başlık" });
    const bCat = Object.assign(document.createElement("input"), { className: "input", value: "Rehber" });
    const bSum = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Kısa özet" });
    const bBody = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Ana paragraf metni" });
    bForm.appendChild(fieldRow("Slug", bSlug));
    bForm.appendChild(fieldRow("Başlık", bTitle));
    bForm.appendChild(fieldRow("Kategori", bCat));
    bForm.appendChild(fieldRow("Özet", bSum));
    bForm.appendChild(fieldRow("İçerik Paragrafı", bBody));
    const bBtn = window.LL.createEl("button", "btn btn-primary btn-sm", "+ Blog Yazısı Ekle");
    bBtn.type = "submit";
    bForm.appendChild(bBtn);
    bForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        await window.LL.apiJson("/api/admin31/blog", {
          method: "POST",
          body: JSON.stringify({
            slug: bSlug.value.trim(),
            title: bTitle.value.trim(),
            category: bCat.value.trim(),
            summary: bSum.value.trim(),
            sections: [{ heading: "Detaylar", body: bBody.value.trim() }],
          }),
        }, csrf);
        window.LL.showToast("Blog yazısı eklendi!", "success");
        renderContentCms();
      } catch (err) { window.LL.showToast(err.message, "error"); }
    });
    bCard.appendChild(bForm);
    (bRes.posts || []).forEach(function (p) {
      const r = document.createElement("div");
      r.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid var(--border); gap:10px;";
      r.appendChild(window.LL.createEl("span", "", p.title + " (/blog/" + p.slug + ")"));
      const d = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      d.type = "button";
      d.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/admin31/blog/" + p.id, { method: "DELETE" }, csrf);
          renderContentCms();
        } catch (err) { window.LL.showToast(err.message, "error"); }
      });
      r.appendChild(d);
      bCard.appendChild(r);
    });
    root.appendChild(bCard);

    // Help Center section (with Create Form)
    const hCard = window.LL.createEl("div", "admin-card");
    hCard.appendChild(window.LL.createEl("h2", "", "Yardım Merkezi Rehberleri (" + (hRes.articles || []).length + ")")).style.marginTop = "0";
    const hForm = document.createElement("form");
    hForm.style.cssText = "display:grid; grid-template-columns:repeat(auto-fit, minmax(210px,1fr)); gap:10px; margin-bottom:16px;";
    const hSlug = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "yeni-rehber-slug" });
    const hTitle = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Rehber başlığı" });
    const hCat = Object.assign(document.createElement("input"), { className: "input", value: "Başlangıç" });
    const hSum = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Kısa özet" });
    const hStep = Object.assign(document.createElement("input"), { className: "input", required: true, placeholder: "Adım 1 (virgülle ayırabilirsiniz)" });
    hForm.appendChild(fieldRow("Slug", hSlug));
    hForm.appendChild(fieldRow("Başlık", hTitle));
    hForm.appendChild(fieldRow("Kategori", hCat));
    hForm.appendChild(fieldRow("Özet", hSum));
    hForm.appendChild(fieldRow("Adımlar", hStep));
    const hBtn = window.LL.createEl("button", "btn btn-primary btn-sm", "+ Yardım Rehberi Ekle");
    hBtn.type = "submit";
    hForm.appendChild(hBtn);
    hForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        await window.LL.apiJson("/api/admin31/help", {
          method: "POST",
          body: JSON.stringify({
            slug: hSlug.value.trim(),
            title: hTitle.value.trim(),
            category: hCat.value.trim(),
            summary: hSum.value.trim(),
            steps: hStep.value.split(",").map(function (x) { return x.trim(); }).filter(Boolean),
          }),
        }, csrf);
        window.LL.showToast("Yardım rehberi eklendi!", "success");
        renderContentCms();
      } catch (err) { window.LL.showToast(err.message, "error"); }
    });
    hCard.appendChild(hForm);
    (hRes.articles || []).forEach(function (a) {
      const r = document.createElement("div");
      r.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid var(--border); gap:10px;";
      r.appendChild(window.LL.createEl("span", "", "[" + a.category + "] " + a.title));
      const d = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      d.type = "button";
      d.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/admin31/help/" + a.id, { method: "DELETE" }, csrf);
          renderContentCms();
        } catch (err) { window.LL.showToast(err.message, "error"); }
      });
      r.appendChild(d);
      hCard.appendChild(r);
    });
    root.appendChild(hCard);
  }

  // 7. SHORT LINKS & CONTACT MESSAGES
  async function renderTools() {
    const [sRes, mRes] = await Promise.all([
      window.LL.apiJson("/api/admin31/short-links"),
      window.LL.apiJson("/api/admin31/messages"),
    ]);
    root.innerHTML = "";

    const mCard = window.LL.createEl("div", "admin-card");
    mCard.appendChild(window.LL.createEl("h2", "", "İletişim Formu Gelen Kutusu (" + (mRes.messages || []).length + ")")).style.marginTop = "0";
    (mRes.messages || []).forEach(function (m) {
      const box = document.createElement("div");
      box.style.cssText = "border:1px solid var(--border); border-radius:12px; padding:12px; margin-bottom:10px; background:#0b0f15;";
      const top = document.createElement("div");
      top.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;";
      top.appendChild(window.LL.createEl("strong", "", m.name + " (" + m.email + ") — " + (m.subject || "Konusuz")));
      top.appendChild(window.LL.createEl("span", "badge badge-lime", m.status));
      box.appendChild(top);
      box.appendChild(window.LL.createEl("p", "", m.message)).style.cssText = "margin:8px 0; color:#cbd5e1; font-size:0.88rem;";
      const acts = window.LL.createEl("div", "action-row");
      const rBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "Okundu İşaretle");
      rBtn.type = "button";
      rBtn.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/messages/" + m.id, { method: "PATCH", body: JSON.stringify({ status: "read" }) }, csrf);
        renderTools();
      });
      const del = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      del.type = "button";
      del.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/messages/" + m.id, { method: "DELETE" }, csrf);
        renderTools();
      });
      acts.appendChild(rBtn);
      acts.appendChild(del);
      box.appendChild(acts);
      mCard.appendChild(box);
    });
    root.appendChild(mCard);

    const sCard = window.LL.createEl("div", "admin-card");
    sCard.appendChild(window.LL.createEl("h2", "", "Tüm Kısa Linkler (" + (sRes.short_links || []).length + ")")).style.marginTop = "0";
    (sRes.short_links || []).forEach(function (sl) {
      const r = document.createElement("div");
      r.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-top:1px solid var(--border); gap:10px; flex-wrap:wrap;";
      r.appendChild(window.LL.createEl("span", "", "/s/" + sl.code + " → " + sl.original_url + " (" + sl.clicks_count + " tık)"));
      const d = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      d.type = "button";
      d.addEventListener("click", async function () {
        await window.LL.apiJson("/api/admin31/short-links/" + sl.id, { method: "DELETE" }, csrf);
        renderTools();
      });
      r.appendChild(d);
      sCard.appendChild(r);
    });
    root.appendChild(sCard);
  }

  // 8. AUDIT LOGS
  async function renderLogs() {
    const res = await window.LL.apiJson("/api/admin31/logs");
    root.innerHTML = "";
    const card = window.LL.createEl("div", "admin-card");
    const wrap = window.LL.createEl("div", "table-scroll");
    const tbl = window.LL.createEl("table", "admin-table");
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["Tarih (UTC)", "Aktör", "İşlem", "Hedef", "Detay"].forEach(function (h) { hr.appendChild(window.LL.createEl("th", "", h)); });
    thead.appendChild(hr);
    tbl.appendChild(thead);
    const tbody = document.createElement("tbody");
    (res.logs || []).forEach(function (log) {
      const tr = document.createElement("tr");
      tr.appendChild(window.LL.createEl("td", "", log.created_at));
      tr.appendChild(window.LL.createEl("td", "", log.actor_username || "sistem"));
      tr.appendChild(window.LL.createEl("td", "", log.action));
      tr.appendChild(window.LL.createEl("td", "", log.target_type + " #" + log.target_id));
      tr.appendChild(window.LL.createEl("td", "", log.details_json));
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);
    card.appendChild(wrap);
    root.appendChild(card);
  }

  const runners = {
    overview: function () { return renderOverview("7d"); },
    users: function () { return renderUsers(""); },
    pages: function () { return renderPages(""); },
    themes: renderThemes,
    home: renderHomeCms,
    content: renderContentCms,
    tools: renderTools,
    logs: renderLogs,
  };

  (runners[activeNav] || runners.overview)().catch(function (err) {
    window.LL.showToast(err.message, "error");
  });

  if (activeNav === "overview") {
    setInterval(function () {
      if (document.hidden) return;
      renderOverview("7d").catch(function () {});
    }, 10000);
  }
})();
