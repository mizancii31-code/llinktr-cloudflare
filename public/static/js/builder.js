/* llinktr.com Bio Builder Studio v3 (/builder/{id})
   - Custom Logo-Dropdown Circular Social Media Manager
   - Smart URL Auto-Detector + 2-Pane Block Library (Real Brand Logos, Zero Locks)
   - Accordion Block Editor with Row Thumbnails/Badges, Optional Block Banners & Clear Image Tools
   - Drill-Down "Görünüm" Studio (< Tema w/ Integrated Arka Plan + 2-Choice Özel Tema, < Metin, < Efektler, < Renkler Custom Pickers)
   - Real-time Sticky Right Mobile Preview (XSS-safe DOM, Zero Click Badges)
*/
(function () {
  "use strict";

  const boot = window.LL.readBootstrap("builder-bootstrap");
  const csrf = boot.csrf_token || "";
  const pageId = boot.page_id;
  const maxBlocks = boot.max_blocks || 50;
  const platforms = boot.social_platforms || {};
  const commerce = boot.commerce_presets || {};
  const blockLabels = boot.block_types || {};
  const fontPairings = boot.font_pairings || [];
  const colorHarmonies = boot.color_harmonies || [];

  const GORUNUM_VIEWS = ["main", "tema", "ust", "metin", "sosyal", "efekt", "butonlar", "kartlar", "renkler", "altbilgi", "ozelcss"];

  const state = {
    page: null,
    resolvedTheme: null,
    blocks: [],
    themes: boot.themes || [],
    analytics: { views: 0, clicks: 0, ctr: 0, trend: [] },
    expandedBlockId: null,
    themeCategory: "all",
    libCategory: "all",
    gorunumView: "main",
    tcMode: "preset",
    draggedBlockId: null,
    hasUnsavedChanges: false,
    pendingBlockSaveFn: null,
    analyticsTimer: null,
    selectedLibSocialPlat: "instagram",
    deletedStack: [],
    pendingExitHref: "/panel",
    baselineSnapshot: null,
    selectedBlockIds: new Set(),
    lastSelectedBlockId: null,
  };

  function bindSafeBackdropClose(backdropEl, closeFn) {
    if (!backdropEl) return;
    let downOnBackdrop = false;
    backdropEl.addEventListener("mousedown", function (e) {
      downOnBackdrop = e.target === backdropEl;
    });
    backdropEl.addEventListener("click", function (e) {
      if (downOnBackdrop && e.target === backdropEl) {
        closeFn();
      }
      downOnBackdrop = false;
    });
  }

  const blocksListEl = document.getElementById("builder-blocks-list");
  const blockBadgeEl = document.getElementById("builder-block-badge");
  const previewStage = document.getElementById("builder-preview-stage");
  const previewContent = document.getElementById("builder-preview-content");
  const saveAllBtn = document.getElementById("btn-builder-save-all");
  const saveAllText = document.getElementById("btn-save-all-text");
  const refreshPreviewBtn = document.getElementById("btn-refresh-preview");
  const unsavedExitModal = document.getElementById("unsaved-exit-modal");
  const undoDeleteBtn = document.getElementById("btn-undo-delete");
  const bcModal = document.getElementById("block-composer-modal");
  const bcFields = document.getElementById("bc-fields");
  const bcTitleEl = document.getElementById("bc-modal-title");
  const bcForm = document.getElementById("block-composer-form");

  function syncUndoBtn() {
    if (!undoDeleteBtn) return;
    undoDeleteBtn.classList.toggle("hidden", state.deletedStack.length === 0);
  }

  function pushDeletedItem(entry) {
    state.deletedStack.push(entry);
    if (state.deletedStack.length > 25) state.deletedStack.shift();
    syncUndoBtn();
  }

  async function undoLastDelete() {
    const last = state.deletedStack.pop();
    syncUndoBtn();
    if (!last) return;
    try {
      if (last.kind === "block") {
        await window.LL.apiJson("/api/pages/" + pageId + "/blocks", { method: "POST", body: JSON.stringify(last.payload) }, csrf);
        await loadStudio(true);
        markDirty();
        window.LL.showToast("Son silinen blok geri getirildi (Ctrl+Z)", "success");
      } else if (last.kind === "social_icon") {
        const next = (state.page.social_icons || []).slice();
        const at = Math.min(Math.max(0, last.index), next.length);
        next.splice(at, 0, last.item);
        await patchPage({ social_icons: next }, "Silinen sosyal ikon geri getirildi (Ctrl+Z)");
      }
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  }

  if (undoDeleteBtn) {
    undoDeleteBtn.addEventListener("click", undoLastDelete);
  }

  function markDirty() {
    state.hasUnsavedChanges = true;
    if (saveAllText) saveAllText.textContent = "Kaydet •";
    if (saveAllBtn) saveAllBtn.classList.add("is-dirty");
  }

  function clearDirty() {
    state.hasUnsavedChanges = false;
    if (saveAllText) saveAllText.textContent = "Kaydet";
    if (saveAllBtn) saveAllBtn.classList.remove("is-dirty");
  }

  function syncStaticThumb(inputId, thumbId) {
    const inp = document.getElementById(inputId);
    const img = document.getElementById(thumbId);
    const box = document.getElementById(thumbId + "-box");
    if (!inp || !img || !box) return;
    const empty = box.querySelector(".img-thumb-empty");
    const val = (inp.value || "").trim();
    if (val) {
      img.src = val;
      img.classList.remove("hidden");
      if (empty) empty.classList.add("hidden");
    } else {
      img.classList.add("hidden");
      if (empty) empty.classList.remove("hidden");
    }
  }

  function switchStudioTab(target) {
    document.querySelectorAll("[data-studio-tab]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-studio-tab") === target);
    });
    ["blocks", "themes", "settings", "analytics"].forEach(function (name) {
      const el = document.getElementById("studio-tab-" + name);
      if (el) el.classList.toggle("hidden", name !== target);
    });
    if (state.analyticsTimer) {
      clearInterval(state.analyticsTimer);
      state.analyticsTimer = null;
    }
    if (target === "analytics") {
      refreshAnalytics(false);
      state.analyticsTimer = setInterval(function () {
        refreshAnalytics(false);
      }, 10000);
    }
  }

  document.querySelectorAll("[data-studio-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchStudioTab(btn.getAttribute("data-studio-tab"));
    });
  });

  function openGorunumView(viewName) {
    state.gorunumView = GORUNUM_VIEWS.includes(viewName) ? viewName : "main";
    GORUNUM_VIEWS.forEach(function (v) {
      const el = document.getElementById("g-view-" + v);
      if (el) el.classList.toggle("hidden", v !== state.gorunumView);
    });
  }

  document.querySelectorAll("[data-g-open]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openGorunumView(btn.getAttribute("data-g-open"));
    });
  });
  document.querySelectorAll("[data-g-back]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openGorunumView("main");
    });
  });

  async function patchPage(payload, toastMsg) {
    const res = await window.LL.apiJson(
      "/api/pages/" + pageId,
      { method: "PATCH", body: JSON.stringify(payload) },
      csrf
    );
    state.page = res.page;
    state.resolvedTheme = res.resolved_theme;
    renderAll();
    markDirty();
    const pill = document.getElementById("g-saved-pill");
    if (pill) pill.textContent = "✓ Hazır";
    if (toastMsg) window.LL.showToast(toastMsg, "success");
    return res;
  }

  async function safePatchPage(payload, toastMsg) {
    try {
      return await patchPage(payload, toastMsg);
    } catch (err) {
      window.LL.showToast(err.message, "error");
      return null;
    }
  }

  async function loadStudio(keepBaseline) {
    const [detail, themeRes] = await Promise.all([
      window.LL.apiJson("/api/pages/" + pageId),
      window.LL.apiJson("/api/themes"),
    ]);
    state.page = detail.page;
    state.resolvedTheme = detail.resolved_theme;
    state.blocks = detail.blocks || [];
    state.analytics = detail.analytics || { views: 0, clicks: 0, ctr: 0, trend: [] };
    state.themes = themeRes.themes || state.themes;
    if (!keepBaseline || !state.baselineSnapshot) {
      state.baselineSnapshot = {
        page: JSON.parse(JSON.stringify(detail.page)),
        blocks: JSON.parse(JSON.stringify(detail.blocks || [])),
      };
      state.dirtyOverrides = false;
      clearDirty();
    }
    renderAll();
  }

  async function refreshAnalytics(showToastFeedback) {
    try {
      const detail = await window.LL.apiJson("/api/pages/" + pageId);
      state.page = detail.page;
      state.resolvedTheme = detail.resolved_theme;
      state.blocks = detail.blocks || [];
      state.analytics = detail.analytics || { views: 0, clicks: 0, social_clicks: 0, ctr: 0, trend: [] };
      renderAnalyticsTab();
      state.blocks.forEach(function (blk) {
        const badge = blocksListEl.querySelector('[data-acc-clicks="' + blk.id + '"]');
        if (badge) badge.textContent = (blk.clicks_count || 0) + " tık";
      });
      if (showToastFeedback) window.LL.showToast("Analitik verileri canlı olarak yenilendi.", "success");
    } catch (err) {
      if (showToastFeedback) window.LL.showToast(err.message, "error");
    }
  }

  function renderAll() {
    if (!state.page) return;
    blockBadgeEl.textContent = state.blocks.length + " / " + maxBlocks + " Blok";
    const slugBadge = document.getElementById("builder-slug-badge");
    if (slugBadge) slugBadge.textContent = "/@" + state.page.slug;
    document.getElementById("builder-live-link").href = "/@" + state.page.slug;
    renderSocialBarManager();
    renderAccordionBlocks();
    renderGorunumTab();
    renderSettingsTab();
    renderAnalyticsTab();
    renderPreview();
  }

  // -------------------------------------------------------------------------
  // Custom Icon Picker Dropdown & Circular Social Media Bar Manager
  // -------------------------------------------------------------------------
  const sbPickerBtn = document.getElementById("sb-picker-btn");
  const sbPickerMenu = document.getElementById("sb-picker-menu");
  const sbPlatformInput = document.getElementById("sb-platform");
  const sbPickerLogo = document.getElementById("sb-picker-logo");
  const sbPickerLabel = document.getElementById("sb-picker-label");

  if (sbPickerBtn && sbPickerMenu) {
    sbPickerBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      const willOpen = sbPickerMenu.classList.contains("hidden");
      sbPickerMenu.classList.toggle("hidden", !willOpen);
      sbPickerBtn.setAttribute("aria-expanded", String(willOpen));
    });
    document.querySelectorAll("[data-sb-opt]").forEach(function (opt) {
      opt.addEventListener("click", function () {
        const val = opt.getAttribute("data-sb-opt");
        const lbl = opt.getAttribute("data-sb-label");
        const logo = opt.getAttribute("data-sb-logo");
        sbPlatformInput.value = val;
        sbPickerLabel.textContent = lbl;
        sbPickerLogo.src = logo;
        sbPickerLogo.alt = lbl;
        document.querySelectorAll("[data-sb-opt]").forEach(function (o) { o.classList.toggle("active", o === opt); });
        sbPickerMenu.classList.add("hidden");
        sbPickerBtn.setAttribute("aria-expanded", "false");
      });
    });
    document.addEventListener("click", function (e) {
      if (!sbPickerBtn.contains(e.target) && !sbPickerMenu.contains(e.target)) {
        sbPickerMenu.classList.add("hidden");
        sbPickerBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  function renderSocialBarManager() {
    const wrap = document.getElementById("social-bar-chips");
    if (!wrap) return;
    wrap.innerHTML = "";
    const list = state.page.social_icons || [];
    if (list.length === 0) {
      wrap.appendChild(window.LL.createEl("span", "", "Henüz yuvarlak sosyal ikon eklenmedi. Aşağıdan platform seçip ekleyin.")).style.cssText =
        "font-size:0.8rem; color:var(--text-muted);";
      return;
    }

    list.forEach(function (item, idx) {
      const meta = platforms[item.platform] || platforms.web || { label: item.platform, logo: "/static/assets/logos/web.png" };
      const chip = window.LL.createEl("div", "social-chip-pill");
      const circle = window.LL.createEl("span", "social-chip-circle");
      const img = document.createElement("img");
      img.src = meta.logo || "/static/assets/logos/web.png";
      img.alt = meta.label;
      circle.appendChild(img);
      chip.appendChild(circle);

      chip.appendChild(window.LL.createEl("span", "", meta.label));

      const acts = window.LL.createEl("span", "social-chip-actions");
      if (idx > 0) {
        const leftBtn = document.createElement("button");
        leftBtn.type = "button";
        leftBtn.textContent = "‹";
        leftBtn.title = "Sola taşı";
        leftBtn.addEventListener("click", async function () {
          const next = list.slice();
          const tmp = next[idx - 1];
          next[idx - 1] = next[idx];
          next[idx] = tmp;
          await safePatchPage({ social_icons: next }, "Sosyal sıra güncellendi.");
        });
        acts.appendChild(leftBtn);
      }
      if (idx < list.length - 1) {
        const rightBtn = document.createElement("button");
        rightBtn.type = "button";
        rightBtn.textContent = "›";
        rightBtn.title = "Sağa taşı";
        rightBtn.addEventListener("click", async function () {
          const next = list.slice();
          const tmp = next[idx + 1];
          next[idx + 1] = next[idx];
          next[idx] = tmp;
          await safePatchPage({ social_icons: next }, "Sosyal sıra güncellendi.");
        });
        acts.appendChild(rightBtn);
      }
      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.textContent = "×";
      delBtn.title = "Kaldır";
      delBtn.addEventListener("click", async function () {
        pushDeletedItem({ kind: "social_icon", item: Object.assign({}, item), index: idx });
        const next = list.filter(function (_x, j) { return j !== idx; });
        await safePatchPage({ social_icons: next }, meta.label + " kaldırıldı (Ctrl+Z ile geri alabilirsiniz).");
      });
      acts.appendChild(delBtn);
      chip.appendChild(acts);
      wrap.appendChild(chip);
    });
  }

  document.getElementById("social-bar-add-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const plat = sbPlatformInput.value;
    const rawUrl = document.getElementById("sb-url").value.trim();
    if (!rawUrl) return;
    try {
      const next = (state.page.social_icons || []).slice();
      next.push({ platform: plat, url: rawUrl });
      await patchPage({ social_icons: next }, "Yuvarlak sosyal ikon eklendi!");
      document.getElementById("sb-url").value = "";
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  document.getElementById("btn-jump-social-style").addEventListener("click", function () {
    switchStudioTab("themes");
    openGorunumView("sosyal");
  });

  // -------------------------------------------------------------------------
  // Smart URL Detector Hint
  // -------------------------------------------------------------------------
  const smartInput = document.getElementById("smart-url-input");
  const smartHint = document.getElementById("smart-detect-hint");
  if (smartInput && smartHint) {
    smartInput.addEventListener("input", function () {
      const v = smartInput.value.trim().toLowerCase();
      if (!v) {
        smartHint.textContent = "Örnek: https://instagram.com/hesabin, https://youtube.com/watch?v=..., https://trendyol.com/...";
        return;
      }
      if (v.includes("instagram.com")) smartHint.textContent = "Instagram sosyal medya bloğu olarak algılandı";
      else if (v.includes("youtube.com") || v.includes("youtu.be") || v.includes("vimeo.com")) smartHint.textContent = "Video / YouTube embed bloğu olarak algılandı";
      else if (v.includes("trendyol.com") || v.includes("shopier.com") || v.includes("hepsiburada.com") || v.includes("amazon") || v.includes("dolap.com") || v.includes("sahibinden.com")) smartHint.textContent = "Türkiye E-Ticaret Mağaza kartı olarak algılandı";
      else if (v.includes("maps") || v.includes("openstreetmap")) smartHint.textContent = "Harita Konum embed bloğu olarak algılandı";
      else if (v.includes("wa.me") || v.includes("whatsapp")) smartHint.textContent = "WhatsApp bloğu olarak algılandı";
      else smartHint.textContent = "Özel aksiyon butonu olarak eklenecek";
    });
  }

  document.getElementById("smart-add-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const raw = smartInput.value.trim();
    if (!raw) return;
    try {
      const res = await window.LL.apiJson(
        "/api/pages/" + pageId + "/blocks/smart",
        { method: "POST", body: JSON.stringify({ raw_url: raw }) },
        csrf
      );
      smartInput.value = "";
      state.expandedBlockId = res.block.id;
      await loadStudio(true);
      markDirty();
      window.LL.showToast("Blok akıllı algılama ile eklendi!", "success");
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  // -------------------------------------------------------------------------
  // Inline Accordion Blocks + Row Icons/Logos + Clear Sections + Block Banner
  // -------------------------------------------------------------------------
  function makeInlineField(labelText, inputType, value, placeholder) {
    const wrap = window.LL.createEl("div", "field");
    wrap.style.marginBottom = "10px";
    const lbl = document.createElement("label");
    lbl.textContent = labelText;
    wrap.appendChild(lbl);
    let inp;
    if (inputType === "checkbox") {
      wrap.style.flexDirection = "row";
      wrap.style.alignItems = "center";
      inp = document.createElement("input");
      inp.type = "checkbox";
      inp.checked = Boolean(value);
      inp.style.cssText = "width:18px; height:18px;";
    } else {
      inp = document.createElement("input");
      inp.className = "input";
      inp.type = inputType || "text";
      inp.value = value || "";
      if (placeholder) inp.placeholder = placeholder;
    }
    wrap.appendChild(inp);
    return { wrap: wrap, input: inp };
  }

  async function uploadOptimizedMedia(rawFile) {
    const prep = window.LL.prepareImageUpload
      ? await window.LL.prepareImageUpload(rawFile)
      : { file: rawFile, originalSize: rawFile.size, finalSize: rawFile.size, wasOptimized: false };
    const fd = new FormData();
    fd.append("file", prep.file);
    const res = await window.LL.apiJson("/api/media/upload", { method: "POST", body: fd }, csrf);
    return {
      url: res.url,
      wasOptimized: prep.wasOptimized,
      originalSize: prep.originalSize,
      finalSize: prep.finalSize,
    };
  }

  function makeImagePickerField(labelText, initialValue, recommendedText, placeholder, showBannerRatio) {
    const wrap = window.LL.createEl("div", "field");
    wrap.style.marginBottom = "8px";
    const lbl = document.createElement("label");
    lbl.textContent = labelText;
    wrap.appendChild(lbl);

    const row = window.LL.createEl("div", "img-thumb-row");
    const thumbBox = window.LL.createEl("div", "img-thumb-box");
    const thumbImg = document.createElement("img");
    thumbImg.alt = labelText;
    const thumbEmpty = window.LL.createEl("span", "img-thumb-empty", "Yok");
    thumbBox.appendChild(thumbImg);
    thumbBox.appendChild(thumbEmpty);

    const inp = document.createElement("input");
    inp.className = "input";
    inp.type = "text";
    inp.style.flex = "1";
    inp.value = initialValue || "";
    inp.placeholder = placeholder || "";

    const galBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "Galeri");
    galBtn.type = "button";
    galBtn.addEventListener("click", function () { openGalleryForInput(inp, updatePreview); });

    const upLabel = document.createElement("label");
    upLabel.className = "btn btn-outline btn-sm";
    upLabel.style.cursor = "pointer";
    upLabel.textContent = "Yükle";
    const fileInp = document.createElement("input");
    fileInp.type = "file";
    fileInp.accept = "image/*";
    fileInp.className = "hidden";
    upLabel.appendChild(fileInp);

    const clrBtn = window.LL.createEl("button", "btn-img-clear", "✕");
    clrBtn.type = "button";
    clrBtn.title = "Görseli kaldır";
    clrBtn.setAttribute("aria-label", "Görseli kaldır");

    row.appendChild(thumbBox);
    row.appendChild(inp);
    row.appendChild(galBtn);
    row.appendChild(upLabel);
    row.appendChild(clrBtn);
    wrap.appendChild(row);

    const hint = window.LL.createEl("div", "img-dim-hint", recommendedText);
    wrap.appendChild(hint);

    const prevImg = document.createElement("img");
    prevImg.className = "mini-banner-preview";
    if (!showBannerRatio) prevImg.style.aspectRatio = "16 / 9";
    function updatePreview() {
      const val = inp.value.trim();
      if (val) {
        thumbImg.src = val;
        thumbImg.classList.remove("hidden");
        thumbEmpty.classList.add("hidden");
        prevImg.src = val;
        prevImg.classList.remove("hidden");
      } else {
        thumbImg.classList.add("hidden");
        thumbEmpty.classList.remove("hidden");
        prevImg.classList.add("hidden");
      }
    }
    updatePreview();
    wrap.appendChild(prevImg);

    inp.addEventListener("input", function () {
      updatePreview();
      markDirty();
    });
    clrBtn.addEventListener("click", function () {
      inp.value = "";
      updatePreview();
      markDirty();
      window.LL.showToast("Görsel alanı temizlendi. Kaydet’e basın.", "info");
    });
    fileInp.addEventListener("change", async function () {
      const f = fileInp.files && fileInp.files[0];
      if (!f) return;
      try {
        const up = await uploadOptimizedMedia(f);
        inp.value = up.url;
        updatePreview();
        markDirty();
        const msg = up.wasOptimized && window.LL.formatBytes
          ? "Görsel optimize edildi (" + window.LL.formatBytes(up.originalSize) + " → " + window.LL.formatBytes(up.finalSize) + ") ve yüklendi!"
          : "Görsel yüklendi! Kaydet’e basarak uygulayın.";
        window.LL.showToast(msg, "success");
      } catch (err) {
        window.LL.showToast(err.message, "error");
      } finally {
        fileInp.value = "";
      }
    });

    return { wrap: wrap, input: inp, updatePreview: updatePreview };
  }

  function makeBlockRowThumb(b) {
    const cfg = b.config || {};
    if (b.block_type === "social") {
      const meta = platforms[cfg.platform] || platforms.web || { logo: "/static/assets/logos/web.png", label: "Sosyal" };
      if (!cfg.hide_icon) {
        const box = window.LL.createEl("span", "block-row-thumb is-logo");
        const img = document.createElement("img");
        img.src = cfg.custom_icon || meta.logo || "/static/assets/logos/web.png";
        img.alt = meta.label;
        box.appendChild(img);
        return box;
      }
    }
    if (b.block_type === "commerce") {
      const meta = commerce[cfg.store] || commerce.trendyol;
      if (!cfg.hide_icon) {
        const box = window.LL.createEl("span", "block-row-thumb is-logo");
        const img = document.createElement("img");
        img.src = cfg.custom_icon || meta.logo;
        img.alt = meta.label;
        box.appendChild(img);
        return box;
      }
    }
    if (b.block_type === "button" && cfg.custom_icon && !cfg.hide_icon) {
      const box = window.LL.createEl("span", "block-row-thumb is-logo");
      const img = document.createElement("img");
      img.src = cfg.custom_icon;
      img.alt = b.title;
      box.appendChild(img);
      return box;
    }
    if (b.block_type === "video") {
      const box = window.LL.createEl("span", "block-row-thumb is-logo");
      const img = document.createElement("img");
      img.src = "/static/assets/logos/youtube.png";
      img.alt = "Video";
      box.appendChild(img);
      return box;
    }
    if (b.block_type === "image_card" && cfg.image_url) {
      const box = window.LL.createEl("span", "block-row-thumb is-photo");
      const img = document.createElement("img");
      img.src = cfg.image_url;
      img.alt = b.title;
      box.appendChild(img);
      return box;
    }
    if (b.block_type === "logo" && cfg.image_url) {
      const box = window.LL.createEl("span", "block-row-thumb is-photo");
      const img = document.createElement("img");
      img.src = cfg.image_url;
      img.alt = b.title || "Logo";
      box.appendChild(img);
      return box;
    }
    if (b.block_type === "gallery" && Array.isArray(cfg.images) && cfg.images[0] && cfg.images[0].url) {
      const box = window.LL.createEl("span", "block-row-thumb is-photo");
      const img = document.createElement("img");
      img.src = cfg.images[0].url;
      img.alt = b.title;
      box.appendChild(img);
      return box;
    }
    const svgNameMap = {
      button: "link",
      map: "pin",
      contact: "phone",
      image_card: "image",
      gallery: "gallery",
      social_row: "circle",
    };
    if (svgNameMap[b.block_type]) {
      const box = window.LL.createEl("span", "block-row-thumb");
      box.appendChild(window.LL.svgIcon(svgNameMap[b.block_type]));
      return box;
    }
    const textMap = { text: "T", header: "H", divider: "—" };
    return window.LL.createEl("span", "block-row-thumb", textMap[b.block_type] || "•");
  }

  function makeSectionHeading(iconName, titleText) {
    const h = window.LL.createEl("div", "block-edit-section-title");
    h.style.cssText = "display:flex; align-items:center; gap:6px;";
    h.appendChild(window.LL.svgIcon(iconName, "ui-icon-sm"));
    h.appendChild(document.createTextNode(titleText));
    return h;
  }

  // Shared block form fields builder (used by BOTH Inline Accordion Editor & 2-Step Block Composer Modal)
  function buildBlockFormFields(container, b, onChangeCb) {
    const cfg = b.config || {};
    const onDirty = typeof onChangeCb === "function" ? onChangeCb : function () {};
    const pMeta = b.block_type === "social" ? (platforms[cfg.platform] || platforms.web || {}) : null;
    const cMeta = b.block_type === "commerce" ? (commerce[cfg.store] || {}) : null;

    const titlePlaceholders = {
      button: "Özel Link Butonu",
      header: "Öne Çıkanlar Başlığı",
      divider: "İsteğe bağlı ayırıcı yazısı (boş bırakılabilir)",
      text: "Örn. Duyuru veya Bilgi Başlığı (boş bırakılabilir)",
      logo: "Örn. Marka Adı (isteğe bağlı)",
      image_card: "Örn. Yeni Ürün Vitrini",
      social_row: "İsteğe bağlı başlık (boş bırakılabilir)",
      video: "Örn. Tanıtım Videomuz",
      gallery: "Örn. Ürün Galerimiz",
      map: "Örn. Mağaza Konumumuz",
      contact: "Örn. Doğrudan İletişim",
      social: pMeta && pMeta.label ? ("Örn. " + pMeta.label) : "Örn. Instagram",
      commerce: cMeta && cMeta.label ? ("Örn. " + cMeta.label + " Mağazam") : "Örn. Trendyol Mağazam",
    };

    const sec1 = window.LL.createEl("div", "block-edit-section");
    sec1.appendChild(makeSectionHeading("edit", "1. İçerik & Bağlantı"));
    const fTitle = makeInlineField(
      ["divider", "social_row", "text", "logo"].includes(b.block_type) ? "Başlık (İsteğe bağlı)" : "Görünen Başlık",
      "text",
      b.title || "",
      titlePlaceholders[b.block_type] || "Örn. Başlık"
    );
    sec1.appendChild(fTitle.wrap);

    let fSub = null;
    let textStyleState = null;
    if (b.block_type === "text") {
      const subWrap = window.LL.createEl("div", "field");
      subWrap.appendChild(document.createElement("label")).textContent = "Açıklama Metni (Alt alta satır ekleyebilirsiniz)";
      const subTa = document.createElement("textarea");
      subTa.className = "textarea";
      subTa.rows = 5;
      subTa.maxLength = 1200;
      subTa.placeholder = "Örn. Çalışma saatleri, adres veya kısa duyuru metninizi alt alta yazabilirsiniz.";
      subTa.value = b.subtitle || "";
      subTa.addEventListener("input", onDirty);
      subWrap.appendChild(subTa);
      sec1.appendChild(subWrap);
      fSub = { input: subTa, wrap: subWrap };

      const txGrid = window.LL.createEl("div", "inline-grid-2");
      const alWrap = window.LL.createEl("div", "field");
      alWrap.appendChild(document.createElement("label")).textContent = "Metin Hizalama";
      const alSel = document.createElement("select");
      alSel.className = "select";
      [["center", "Ortalanmış"], ["left", "Sola Yaslı"], ["right", "Sağa Yaslı"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.align || "center") === pair[0]) o.selected = true;
        alSel.appendChild(o);
      });
      alSel.addEventListener("change", onDirty);
      alWrap.appendChild(alSel);

      const szWrap = window.LL.createEl("div", "field");
      szWrap.appendChild(document.createElement("label")).textContent = "Yazı Boyutu";
      const szSel = document.createElement("select");
      szSel.className = "select";
      [["sm", "Küçük"], ["md", "Normal"], ["lg", "Büyük"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.text_size || "md") === pair[0]) o.selected = true;
        szSel.appendChild(o);
      });
      szSel.addEventListener("change", onDirty);
      szWrap.appendChild(szSel);
      txGrid.appendChild(alWrap);
      txGrid.appendChild(szWrap);
      sec1.appendChild(txGrid);
      sec1.appendChild(
        window.LL.createEl(
          "div",
          "img-dim-hint",
          "Kart rengi, yazı rengi, yazı tipi ve köşe yuvarlaklığı Görünüm ayarlarınızdan otomatik olarak alınır."
        )
      );
      textStyleState = { alignSel: alSel, sizeSel: szSel };
    }

    let fUrl = null;
    let mapEditorState = null;
    let dividerEditorState = null;
    let fImage = null;
    let fCta = null;
    let fBadge = null;
    let fHighlight = null;
    let fPhone = null;
    let fEmail = null;
    let fWa = null;
    let fAddr = null;
    let fSize = null;
    let fBanner = null;
    let iconEditorState = null;
    let galleryEditorState = null;
    let socialRowState = null;
    let logoEditorState = null;
    let igEditorState = null;
    let headerEditorState = null;

    if (b.block_type === "header") {
      fSub = makeInlineField("Alt Başlık (İsteğe bağlı)", "text", b.subtitle || "", "Örn. Kısa alt açıklama (boş bırakılabilir)");
      sec1.appendChild(fSub.wrap);

      const hasCfg = Boolean(cfg && cfg.heading_size);
      const curSize = ["sm", "md", "lg", "xl"].includes(cfg.heading_size) ? cfg.heading_size : "sm";
      const curAlign = ["left", "center", "right"].includes(cfg.align) ? cfg.align : (hasCfg ? "center" : "left");
      const curTone = ["text", "accent"].includes(cfg.tone) ? cfg.tone : (hasCfg ? "text" : "accent");
      const curUpper = hasCfg ? Boolean(cfg.uppercase) : true;

      const hGrid1 = window.LL.createEl("div", "inline-grid-2");
      const hSizeWrap = window.LL.createEl("div", "field");
      hSizeWrap.appendChild(document.createElement("label")).textContent = "Başlık Boyutu";
      const hSizeSel = document.createElement("select");
      hSizeSel.className = "select";
      [["sm", "Küçük (Etiket)"], ["md", "Orta (Standart)"], ["lg", "Büyük"], ["xl", "Çok Büyük (Vitrin)"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if (curSize === pair[0]) o.selected = true;
        hSizeSel.appendChild(o);
      });
      hSizeSel.addEventListener("change", onDirty);
      hSizeWrap.appendChild(hSizeSel);

      const hAlignWrap = window.LL.createEl("div", "field");
      hAlignWrap.appendChild(document.createElement("label")).textContent = "Hizalama";
      const hAlignSel = document.createElement("select");
      hAlignSel.className = "select";
      [["center", "Ortalanmış"], ["left", "Sola Yaslı"], ["right", "Sağa Yaslı"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if (curAlign === pair[0]) o.selected = true;
        hAlignSel.appendChild(o);
      });
      hAlignSel.addEventListener("change", onDirty);
      hAlignWrap.appendChild(hAlignSel);
      hGrid1.appendChild(hSizeWrap);
      hGrid1.appendChild(hAlignWrap);
      sec1.appendChild(hGrid1);

      const hGrid2 = window.LL.createEl("div", "inline-grid-2");
      const hToneWrap = window.LL.createEl("div", "field");
      hToneWrap.appendChild(document.createElement("label")).textContent = "Renk Tonu";
      const hToneSel = document.createElement("select");
      hToneSel.className = "select";
      [["text", "Ana Yazı Rengi"], ["accent", "Tema Vurgu Rengi"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if (curTone === pair[0]) o.selected = true;
        hToneSel.appendChild(o);
      });
      hToneSel.addEventListener("change", onDirty);
      hToneWrap.appendChild(hToneSel);

      const fUpper = makeInlineField("Tümü Büyük Harf", "checkbox", curUpper, "");
      fUpper.input.addEventListener("change", onDirty);
      hGrid2.appendChild(hToneWrap);
      hGrid2.appendChild(fUpper.wrap);
      sec1.appendChild(hGrid2);

      headerEditorState = { sizeSel: hSizeSel, alignSel: hAlignSel, toneSel: hToneSel, upperInput: fUpper.input };
    }

    if (b.block_type === "logo") {
      fSub = makeInlineField("Kısa Alt Açıklama (İsteğe bağlı)", "text", b.subtitle || "", "Örn. Yetkili Bayi / Stüdyo");
      sec1.appendChild(fSub.wrap);
      fUrl = makeInlineField("Tıklanınca Açılacak Link (İsteğe bağlı)", "text", b.url || "", "Örn. https://siteniz.com");
      sec1.appendChild(fUrl.wrap);

      const fLogoImg = makeImagePickerField(
        "Yuvarlak Logo Görseli",
        cfg.image_url || "",
        "Önerilen boyut: 400×400 px (1:1 Kare PNG/JPG) · Galeri veya Yükle seçebilirsiniz",
        "/static/assets/images/avatar-selin.jpg",
        false
      );
      sec1.appendChild(fLogoImg.wrap);

      const lgGrid = window.LL.createEl("div", "inline-grid-2");
      const lsWrap = window.LL.createEl("div", "field");
      lsWrap.appendChild(document.createElement("label")).textContent = "Logo Boyutu";
      const lsSel = document.createElement("select");
      lsSel.className = "select";
      [["sm", "Küçük (68px)"], ["md", "Orta (92px)"], ["lg", "Büyük (120px)"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.logo_size || "md") === pair[0]) o.selected = true;
        lsSel.appendChild(o);
      });
      lsSel.addEventListener("change", onDirty);
      lsWrap.appendChild(lsSel);

      const lshWrap = window.LL.createEl("div", "field");
      lshWrap.appendChild(document.createElement("label")).textContent = "Şekil";
      const lshSel = document.createElement("select");
      lshSel.className = "select";
      [["circle", "Tam Yuvarlak"], ["rounded", "Yumuşak Kare"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.logo_shape || "circle") === pair[0]) o.selected = true;
        lshSel.appendChild(o);
      });
      lshSel.addEventListener("change", onDirty);
      lshWrap.appendChild(lshSel);
      lgGrid.appendChild(lsWrap);
      lgGrid.appendChild(lshWrap);
      sec1.appendChild(lgGrid);

      const lgGrid2 = window.LL.createEl("div", "inline-grid-2");
      const fitWrap = window.LL.createEl("div", "field");
      fitWrap.appendChild(document.createElement("label")).textContent = "Görsel Yerleşimi";
      const fitSel = document.createElement("select");
      fitSel.className = "select";
      [["cover", "Çerçeveyi Doldur (Cover)"], ["contain", "Logoyu Tam Sığdır (Contain)"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.logo_fit || "cover") === pair[0]) o.selected = true;
        fitSel.appendChild(o);
      });
      fitSel.addEventListener("change", onDirty);
      fitWrap.appendChild(fitSel);

      const tsWrap = window.LL.createEl("div", "field");
      tsWrap.appendChild(document.createElement("label")).textContent = "Başlık Yazı Boyutu";
      const tsSel = document.createElement("select");
      tsSel.className = "select";
      [["sm", "Küçük"], ["md", "Orta"], ["lg", "Büyük"], ["xl", "Çok Büyük"]].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.title_size || "md") === pair[0]) o.selected = true;
        tsSel.appendChild(o);
      });
      tsSel.addEventListener("change", onDirty);
      tsWrap.appendChild(tsSel);
      lgGrid2.appendChild(fitWrap);
      lgGrid2.appendChild(tsWrap);
      sec1.appendChild(lgGrid2);

      logoEditorState = { imgField: fLogoImg, sizeSel: lsSel, shapeSel: lshSel, fitSel: fitSel, titleSizeSel: tsSel };
    }

    if (["social", "button", "commerce", "image_card", "video"].includes(b.block_type)) {
      let urlPh = "Örn. https://...";
      if (b.block_type === "social" && pMeta) {
        urlPh = "Örn. " + (pMeta.placeholder || "https://...");
      } else if (b.block_type === "commerce" && cMeta && cMeta.placeholder) {
        urlPh = "Örn. " + cMeta.placeholder;
      } else if (b.block_type === "video") {
        urlPh = "Örn. https://www.youtube.com/watch?v=...";
      } else if (b.block_type === "button" || b.block_type === "image_card") {
        urlPh = "Örn. https://siteniz.com";
      }
      fUrl = makeInlineField(
        b.block_type === "social" && cfg.platform === "phone" ? "Telefon Numarası" : "Hedef Bağlantı URL",
        "text",
        b.url || "",
        urlPh
      );
      sec1.appendChild(fUrl.wrap);
    }

    if (b.block_type === "social" && cfg.platform === "instagram") {
      const igBox = window.LL.createEl("div", "field");
      igBox.style.cssText = "margin-top:8px; padding:12px; border-radius:12px; border:1px solid var(--border); background:rgba(255,255,255,0.02);";
      igBox.appendChild(document.createElement("label")).textContent = "Instagram Kart Görünümü (İsteğe bağlı)";
      const igModeSel = document.createElement("select");
      igModeSel.className = "select";
      [
        ["none", "Standart Bağlantı Kartı"],
        ["embed", "Resmi Gönderi / Reel Önizleme + Altında Link (API Anahtarsız)"],
        ["image", "1 Görsel Yükle + Altında Instagram Linki"],
      ].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        if ((cfg.ig_preview_mode || "none") === pair[0]) o.selected = true;
        igModeSel.appendChild(o);
      });
      igBox.appendChild(igModeSel);

      const igPostWrap = window.LL.createEl("div", "field");
      igPostWrap.style.marginTop = "10px";
      const fIgPost = makeInlineField(
        "Instagram Gönderi veya Reel Linki",
        "text",
        cfg.ig_post_url || "",
        "Örn. https://www.instagram.com/p/KOD/ veya /reel/KOD/"
      );
      igPostWrap.appendChild(fIgPost.wrap);

      const igImgWrap = window.LL.createEl("div", "field");
      igImgWrap.style.marginTop = "10px";
      const fIgImg = makeImagePickerField(
        "Instagram Vitrinde Gösterilecek 1 Görsel",
        cfg.ig_image_url || "",
        "Önerilen: 1080×1080 px (1:1 Kare) veya 4:3 · Altında Instagram profil linkiniz çıkar",
        "/static/assets/images/showcase-creator.jpg",
        true
      );
      igImgWrap.appendChild(fIgImg.wrap);

      function syncIgModeUI() {
        const m = igModeSel.value;
        igPostWrap.classList.toggle("hidden", m !== "embed");
        igImgWrap.classList.toggle("hidden", m !== "image");
      }
      igModeSel.addEventListener("change", function () {
        syncIgModeUI();
        onDirty();
      });
      syncIgModeUI();

      igBox.appendChild(igPostWrap);
      igBox.appendChild(igImgWrap);
      sec1.appendChild(igBox);
      igEditorState = { modeSel: igModeSel, postInput: fIgPost.input, imgField: fIgImg };
    }

    // Divider Rich Editor (Style, Thickness, Color)
    if (b.block_type === "divider") {
      const divSec = window.LL.createEl("div", "inline-grid-2");
      const stWrap = window.LL.createEl("div", "field");
      stWrap.appendChild(document.createElement("label")).textContent = "Çizgi Stili";
      const dStyleSel = document.createElement("select");
      dStyleSel.className = "select";
      [
        ["solid", "Tek Düz Çizgi (Kesintisiz)"],
        ["split", "Ortası Boş Çizgi (—  —)"],
        ["dashed", "Kesikli Çizgi (- - -)"],
        ["dotted", "Noktalı Çizgi (···)"],
        ["double", "Çift Çizgi (==)"],
        ["gradient", "Degrade / Neon Geçiş"],
        ["wave", "Dalgalı Çizgi (~)"],
        ["diamond", "Elmas Merkez Ayraç"],
        ["none", "Görünmez Boşluk (Çizgisiz)"],
      ].forEach(function (pair) {
        const o = document.createElement("option");
        o.value = pair[0];
        o.textContent = pair[1];
        dStyleSel.appendChild(o);
      });
      dStyleSel.value = cfg.line_style || "solid";
      dStyleSel.addEventListener("change", onDirty);
      stWrap.appendChild(dStyleSel);

      const colWrap = window.LL.createEl("div", "field");
      colWrap.appendChild(document.createElement("label")).textContent = "Çizgi Rengi (İsteğe bağlı)";
      const colRow = document.createElement("div");
      colRow.style.cssText = "display:flex; gap:6px; align-items:center;";
      const dColorInp = document.createElement("input");
      dColorInp.type = "color";
      dColorInp.className = "input";
      dColorInp.style.cssText = "width:52px; height:38px; padding:3px;";
      dColorInp.value = /^#[0-9a-fA-F]{6}$/.test(cfg.color || "") ? cfg.color : "#D6FF00";
      let dUseCustomColor = Boolean(cfg.color);
      dColorInp.addEventListener("input", function () { dUseCustomColor = true; onDirty(); });
      const dResetCol = window.LL.createEl("button", "btn btn-outline btn-xs", dUseCustomColor ? "Temaya Dön" : "Tema Rengi");
      dResetCol.type = "button";
      dResetCol.addEventListener("click", function () {
        dUseCustomColor = false;
        dResetCol.textContent = "Tema Rengi";
        onDirty();
      });
      colRow.appendChild(dColorInp);
      colRow.appendChild(dResetCol);
      colWrap.appendChild(colRow);

      divSec.appendChild(stWrap);
      divSec.appendChild(colWrap);
      sec1.appendChild(divSec);

      const thWrap = window.LL.createEl("div", "field");
      thWrap.appendChild(document.createElement("label")).textContent = "Çizgi Kalınlığı";
      const thRow = window.LL.createEl("div", "divider-thick-row");
      let dThick = Number(cfg.thickness) || 2;
      [1, 2, 3, 4, 6].forEach(function (px) {
        const tb = window.LL.createEl("button", "divider-thick-btn" + (dThick === px ? " active" : ""), px + "px");
        tb.type = "button";
        tb.addEventListener("click", function () {
          dThick = px;
          thRow.querySelectorAll(".divider-thick-btn").forEach(function (el) {
            el.classList.toggle("active", el === tb);
          });
          onDirty();
        });
        thRow.appendChild(tb);
      });
      thWrap.appendChild(thRow);
      sec1.appendChild(thWrap);

      dividerEditorState = {
        getState: function () {
          return {
            line_style: dStyleSel.value,
            thickness: dThick,
            color: dUseCustomColor ? dColorInp.value : "",
          };
        },
      };
    }

    // Multi-Pin & Single Colored Store Map Editor
    if (b.block_type === "map") {
      const initialLocs = Array.isArray(cfg.locations) && cfg.locations.length
        ? cfg.locations.map(function (l) {
            return {
              name: l.name || "",
              query: l.query || "",
              color: l.color || "#EF4444",
              lat: l.lat != null ? Number(l.lat) : null,
              lng: l.lng != null ? Number(l.lng) : null,
              pinned: Boolean(l.pinned),
            };
          })
        : [{
            name: b.title || "",
            query: cfg.query || "",
            color: cfg.pin_color || "#EF4444",
            lat: cfg.lat != null ? Number(cfg.lat) : null,
            lng: cfg.lng != null ? Number(cfg.lng) : null,
            pinned: Boolean(cfg.pinned),
          }];

      let mapMode = cfg.map_mode === "multi" || initialLocs.length > 1 ? "multi" : "single";
      const modeTabs = window.LL.createEl("div", "map-mode-tabs");
      const btnSingle = window.LL.createEl("button", "pill-toggle" + (mapMode === "single" ? " active" : ""), "Tekli Konum");
      btnSingle.type = "button";
      const btnMulti = window.LL.createEl("button", "pill-toggle" + (mapMode === "multi" ? " active" : ""), "Çoklu Mağaza Konumu");
      btnMulti.type = "button";
      modeTabs.appendChild(btnSingle);
      modeTabs.appendChild(btnMulti);
      sec1.appendChild(modeTabs);

      const locListEl = window.LL.createEl("div", "map-loc-list");
      sec1.appendChild(locListEl);

      const addLocBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "+ Yeni Mağaza Konumu Ekle");
      addLocBtn.type = "button";
      sec1.appendChild(addLocBtn);
      sec1.appendChild(window.LL.createEl("div", "img-dim-hint", "Google Haritalar linki, maps.app.goo.gl kısa linki, enlem,boylam veya adres yazıp 'Konumu Bul' ya da haritada pini sürükleyerek tam noktayı seçebilirsiniz."));

      const PIN_SWATCHES = ["#EF4444", "#D6FF00", "#3B82F6", "#10B981", "#F59E0B", "#A855F7"];

      function renderMapLocations() {
        locListEl.innerHTML = "";
        const visibleList = mapMode === "single" ? [initialLocs[0]] : initialLocs;
        addLocBtn.classList.toggle("hidden", mapMode === "single" || initialLocs.length >= 12);

        visibleList.forEach(function (loc, idx) {
          const row = window.LL.createEl("div", "map-loc-row");
          const rHead = window.LL.createEl("div", "map-loc-head");
          rHead.appendChild(window.LL.createEl("span", "badge badge-lime", mapMode === "multi" ? "Mağaza #" + (idx + 1) : "Konum Pini"));
          if (mapMode === "multi" && initialLocs.length > 1) {
            const rm = window.LL.createEl("button", "btn-img-clear", "✕");
            rm.type = "button";
            rm.title = "Konumu çıkar";
            rm.addEventListener("click", function () {
              initialLocs.splice(idx, 1);
              renderMapLocations();
              onDirty();
            });
            rHead.appendChild(rm);
          }
          row.appendChild(rHead);

          const nameInp = document.createElement("input");
          nameInp.className = "input";
          nameInp.type = "text";
          nameInp.value = loc.name;
          nameInp.placeholder = "Örn. Kadıköy Şubesi";
          nameInp.addEventListener("input", function () { loc.name = nameInp.value; onDirty(); });

          const qInp = document.createElement("input");
          qInp.className = "input";
          qInp.type = "text";
          qInp.value = loc.query;
          qInp.placeholder = "Örn. https://maps.app.goo.gl/... veya açık adres / koordinat";
          qInp.addEventListener("input", function () {
            loc.query = qInp.value;
            loc.pinned = false;
            onDirty();
          });

          // Interactive Konumu Bul + Drag-to-Adjust Mini Map Controls
          const ctrlRow = document.createElement("div");
          ctrlRow.style.cssText = "display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:6px;";
          const findBtn = window.LL.createEl("button", "btn btn-outline btn-xs", "Konumu Bul");
          findBtn.type = "button";
          const pickBtn = window.LL.createEl("button", "btn btn-outline btn-xs", "Haritada Pini Ayarla");
          pickBtn.type = "button";
          const coordBadge = window.LL.createEl(
            "span",
            "badge badge-muted",
            loc.lat != null && loc.lng != null ? ((loc.pinned ? "Sabit Pin · " : "") + Number(loc.lat).toFixed(5) + ", " + Number(loc.lng).toFixed(5)) : "Henüz çözümlenmedi"
          );
          ctrlRow.appendChild(findBtn);
          ctrlRow.appendChild(pickBtn);
          ctrlRow.appendChild(coordBadge);

          const pickerBox = document.createElement("div");
          pickerBox.className = "hidden";
          pickerBox.style.cssText = "width:100%; height:190px; border-radius:10px; overflow:hidden; margin-top:8px; border:1px solid var(--border);";

          let pickerMap = null;
          let pickerMarker = null;

          function ensurePickerMap(latVal, lngVal) {
            if (!window.L) return;
            const cLat = Number(latVal) || 41.0082;
            const cLng = Number(lngVal) || 28.9784;
            if (!pickerMap) {
              pickerMap = window.L.map(pickerBox, { zoomControl: true, scrollWheelZoom: false }).setView([cLat, cLng], 16);
              window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                maxZoom: 19,
                attribution: "&copy; OpenStreetMap",
              }).addTo(pickerMap);
              pickerMarker = window.L.marker([cLat, cLng], { draggable: true }).addTo(pickerMap);
              function syncFromLatLng(ll) {
                loc.lat = Number(ll.lat.toFixed(6));
                loc.lng = Number(ll.lng.toFixed(6));
                loc.pinned = true;
                coordBadge.textContent = "Sabit Pin · " + loc.lat.toFixed(5) + ", " + loc.lng.toFixed(5);
                onDirty();
              }
              pickerMarker.on("dragend", function () {
                syncFromLatLng(pickerMarker.getLatLng());
              });
              pickerMap.on("click", function (ev) {
                pickerMarker.setLatLng(ev.latlng);
                syncFromLatLng(ev.latlng);
              });
            } else {
              pickerMap.setView([cLat, cLng], 16);
              if (pickerMarker) pickerMarker.setLatLng([cLat, cLng]);
            }
            setTimeout(function () {
              try { pickerMap.invalidateSize(); } catch (_e) {}
            }, 140);
          }

          pickBtn.addEventListener("click", function () {
            const willShow = pickerBox.classList.contains("hidden");
            pickerBox.classList.toggle("hidden", !willShow);
            if (willShow) ensurePickerMap(loc.lat, loc.lng);
          });

          findBtn.addEventListener("click", async function () {
            const rawQ = qInp.value.trim();
            if (!rawQ) {
              window.LL.showToast("Önce adres veya Google Haritalar linki girin.", "error");
              return;
            }
            findBtn.disabled = true;
            findBtn.textContent = "Aranıyor...";
            try {
              const res = await window.LL.apiJson("/api/maps/resolve", {
                method: "POST",
                body: JSON.stringify({ query: rawQ }),
              }, csrf);
              const found = res.location;
              if (found) {
                loc.lat = Number(found.lat);
                loc.lng = Number(found.lng);
                loc.pinned = true;
                coordBadge.textContent = "Bulundu · " + loc.lat.toFixed(5) + ", " + loc.lng.toFixed(5);
                pickerBox.classList.remove("hidden");
                ensurePickerMap(loc.lat, loc.lng);
                onDirty();
                window.LL.showToast("Konum doğrulandı! İsterseniz pini harita üzerinde sürükleyebilirsiniz.", "success");
              }
            } catch (err) {
              window.LL.showToast(err.message || "Konum bulunamadı.", "error");
            } finally {
              findBtn.disabled = false;
              findBtn.textContent = "Konumu Bul";
            }
          });

          const colorRow = window.LL.createEl("div", "pin-color-row");
          colorRow.appendChild(window.LL.createEl("span", "", "Pin Rengi:")).style.cssText = "font-size:0.78rem; color:var(--text-muted); margin-right:4px;";
          const customCol = document.createElement("input");
          customCol.type = "color";
          customCol.value = loc.color || "#EF4444";
          customCol.style.cssText = "width:30px; height:24px; border:none; background:none; padding:0; cursor:pointer;";

          PIN_SWATCHES.forEach(function (hex) {
            const sw = window.LL.createEl("button", "pin-color-swatch" + (String(loc.color).toUpperCase() === hex ? " active" : ""));
            sw.type = "button";
            sw.style.background = hex;
            sw.title = hex;
            sw.addEventListener("click", function () {
              loc.color = hex;
              customCol.value = hex;
              colorRow.querySelectorAll(".pin-color-swatch").forEach(function (s) { s.classList.toggle("active", s === sw); });
              onDirty();
            });
            colorRow.appendChild(sw);
          });
          customCol.addEventListener("input", function () {
            loc.color = customCol.value.toUpperCase();
            colorRow.querySelectorAll(".pin-color-swatch").forEach(function (s) { s.classList.remove("active"); });
            onDirty();
          });
          colorRow.appendChild(customCol);

          if (mapMode === "multi") row.appendChild(nameInp);
          row.appendChild(qInp);
          row.appendChild(ctrlRow);
          row.appendChild(pickerBox);
          row.appendChild(colorRow);
          locListEl.appendChild(row);
        });
      }

      btnSingle.addEventListener("click", function () {
        mapMode = "single";
        btnSingle.classList.add("active");
        btnMulti.classList.remove("active");
        renderMapLocations();
        onDirty();
      });
      btnMulti.addEventListener("click", function () {
        mapMode = "multi";
        btnMulti.classList.add("active");
        btnSingle.classList.remove("active");
        if (initialLocs.length < 2) {
          initialLocs.push({ name: "", query: "", color: "#3B82F6", lat: null, lng: null, pinned: false });
        }
        renderMapLocations();
        onDirty();
      });
      addLocBtn.addEventListener("click", function () {
        if (initialLocs.length >= 12) return;
        const nextCol = PIN_SWATCHES[initialLocs.length % PIN_SWATCHES.length];
        initialLocs.push({ name: "", query: "", color: nextCol, lat: null, lng: null, pinned: false });
        renderMapLocations();
        onDirty();
      });

      renderMapLocations();
      mapEditorState = {
        getState: function () {
          function formatLoc(l, fallbackName) {
            const out = {
              name: (l.name || "").trim() || fallbackName,
              query: (l.query || "").trim(),
              color: l.color,
            };
            if (l.pinned && l.lat != null && l.lng != null) {
              out.pinned = true;
              out.lat = Number(l.lat);
              out.lng = Number(l.lng);
            }
            return out;
          }
          const list = mapMode === "single"
            ? [formatLoc(initialLocs[0], fTitle.input.value.trim() || "Mağaza Konumu")]
            : initialLocs.map(function (l) { return formatLoc(l, "Mağaza"); }).filter(function (l) { return Boolean(l.query); });
          return { map_mode: mapMode, locations: list };
        },
      };
    }

    if (b.block_type === "contact") {
      const grid2 = window.LL.createEl("div", "inline-grid-2");
      fPhone = makeInlineField("Telefon", "text", cfg.phone || "", "+90 532 555 00 00");
      fEmail = makeInlineField("E-posta", "email", cfg.email || "", "ad@ornek.com");
      fWa = makeInlineField("WhatsApp", "text", cfg.whatsapp || "", "+905325550000");
      fAddr = makeInlineField("Adres", "text", cfg.address || "", "İstanbul");
      grid2.appendChild(fPhone.wrap);
      grid2.appendChild(fEmail.wrap);
      grid2.appendChild(fWa.wrap);
      grid2.appendChild(fAddr.wrap);
      sec1.appendChild(grid2);
    }
    container.appendChild(sec1);

    // Circular Social Row Block Editor (boxless, inline inside page)
    if (b.block_type === "social_row") {
      const secSR = window.LL.createEl("div", "block-edit-section");
      secSR.appendChild(makeSectionHeading("circle", "2. Sayfa İçi Yuvarlak İkonlar"));

      const styleRow = window.LL.createEl("div", "inline-grid-2");
      const sWrap = window.LL.createEl("div", "field");
      sWrap.appendChild(document.createElement("label")).textContent = "İkon Stili";
      const srStyle = document.createElement("select");
      srStyle.className = "select";
      [["glass", "Buzlu Cam"], ["solid", "Net Dolgulu"], ["outline", "Vurgu Çerçeveli"], ["brand", "Beyaz Rozet"]].forEach(function (pair) {
        const o = document.createElement("option"); o.value = pair[0]; o.textContent = pair[1]; srStyle.appendChild(o);
      });
      srStyle.value = cfg.style || "glass";
      sWrap.appendChild(srStyle);

      const szWrap = window.LL.createEl("div", "field");
      szWrap.appendChild(document.createElement("label")).textContent = "İkon Boyutu";
      const srSize = document.createElement("select");
      srSize.className = "select";
      [["sm", "Küçük (32px)"], ["md", "Orta (38px)"], ["lg", "Büyük (46px)"]].forEach(function (pair) {
        const o = document.createElement("option"); o.value = pair[0]; o.textContent = pair[1]; srSize.appendChild(o);
      });
      srSize.value = cfg.size || "md";
      szWrap.appendChild(srSize);

      styleRow.appendChild(sWrap);
      styleRow.appendChild(szWrap);
      secSR.appendChild(styleRow);

      const itemsListEl = window.LL.createEl("div", "social-row-editor-list");
      secSR.appendChild(itemsListEl);

      const srItems = Array.isArray(cfg.items) && cfg.items.length
        ? cfg.items.map(function (it) { return { platform: it.platform || "instagram", url: it.url || "" }; })
        : [
            { platform: "instagram", url: "" },
            { platform: "whatsapp", url: "" },
            { platform: "phone", url: "" },
          ];

      function renderSrItems() {
        itemsListEl.innerHTML = "";
        srItems.forEach(function (item, iIdx) {
          const row = window.LL.createEl("div", "social-row-item");
          const pBox = window.LL.createEl("div", "social-row-plat-select");
          const pLogo = document.createElement("img");
          const pMeta = platforms[item.platform] || platforms.web;
          pLogo.src = pMeta.logo;
          pLogo.alt = pMeta.label;
          const pSel = document.createElement("select");
          pSel.className = "select";
          Object.keys(platforms).forEach(function (k) {
            const o = document.createElement("option");
            o.value = k;
            o.textContent = platforms[k].label;
            pSel.appendChild(o);
          });
          pSel.value = item.platform;
          pBox.appendChild(pLogo);
          pBox.appendChild(pSel);

          const uInp = document.createElement("input");
          uInp.className = "input";
          uInp.type = "text";
          uInp.style.flex = "1";
          uInp.style.minWidth = "160px";
          uInp.value = item.url || "";
          uInp.placeholder = pMeta.placeholder || "https://...";

          pSel.addEventListener("change", function () {
            item.platform = pSel.value;
            const m = platforms[item.platform] || platforms.web;
            pLogo.src = m.logo;
            uInp.placeholder = m.placeholder || "https://...";
            onDirty();
          });
          uInp.addEventListener("input", function () {
            item.url = uInp.value;
            onDirty();
          });

          const rmBtn = window.LL.createEl("button", "btn-img-clear", "✕");
          rmBtn.type = "button";
          rmBtn.disabled = srItems.length <= 1;
          rmBtn.addEventListener("click", function () {
            if (srItems.length <= 1) return;
            srItems.splice(iIdx, 1);
            renderSrItems();
            onDirty();
          });

          row.appendChild(pBox);
          row.appendChild(uInp);
          row.appendChild(rmBtn);
          itemsListEl.appendChild(row);
        });
      }

      const addSrBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "+ İkon / Telefon / Konum Ekle");
      addSrBtn.type = "button";
      addSrBtn.style.marginTop = "8px";
      addSrBtn.addEventListener("click", function () {
        if (srItems.length >= 12) return;
        srItems.push({ platform: "phone", url: "" });
        renderSrItems();
        onDirty();
      });

      renderSrItems();
      secSR.appendChild(addSrBtn);
      container.appendChild(secSR);
      socialRowState = { srStyle: srStyle, srSize: srSize, srItems: srItems };
    }

    // Single-block Görsel Galerisi Editor (Carousel vs 2x2, Max 4 Images)
    if (b.block_type === "gallery") {
      const secGal = window.LL.createEl("div", "block-edit-section");
      secGal.appendChild(makeSectionHeading("gallery", "2. Galeri Görünümü & Fotoğraflar (Maks. 4)"));

      const topRow = window.LL.createEl("div", "inline-grid-2");
      const layoutWrap = window.LL.createEl("div", "field");
      layoutWrap.appendChild(document.createElement("label")).textContent = "Galeri Modu";
      const layoutSel = document.createElement("select");
      layoutSel.className = "select";
      [["carousel", "Kaydırmalı (Carousel)"], ["grid2x2", "2×2 Kare Izgara"]].forEach(function (pair) {
        const opt = document.createElement("option");
        opt.value = pair[0];
        opt.textContent = pair[1];
        layoutSel.appendChild(opt);
      });
      layoutSel.value = cfg.layout === "grid2x2" ? "grid2x2" : "carousel";
      layoutWrap.appendChild(layoutSel);

      const countWrap = window.LL.createEl("div", "field");
      countWrap.appendChild(document.createElement("label")).textContent = "Görsel Sayısı";
      const countBadge = window.LL.createEl("div", "badge badge-lime", "");
      countBadge.style.cssText = "width:fit-content; padding:8px 12px;";
      countWrap.appendChild(countBadge);

      topRow.appendChild(layoutWrap);
      topRow.appendChild(countWrap);
      secGal.appendChild(topRow);

      const ctrlRow = window.LL.createEl("div", "inline-grid-2");
      const navWrap = window.LL.createEl("div", "field");
      navWrap.appendChild(document.createElement("label")).textContent = "Kaydırma Butonları & Konum";
      const navSel = document.createElement("select");
      navSel.className = "select";
      [
        ["top_right", "Sağ Üstte Mini Butonlar (‹ ›)"],
        ["sides", "Sağ ve Sol Kenarlarda Şeffaf Oklar"],
        ["sides_dots", "Kenarlarda Oklar + Alt Nokta İmleçleri"],
        ["bottom", "Alt Kısımda Oklar & Noktalar"],
        ["none", "Buton Olmasın (Sadece Kaydırma)"],
      ].forEach(function (pair) {
        const opt = document.createElement("option");
        opt.value = pair[0];
        opt.textContent = pair[1];
        navSel.appendChild(opt);
      });
      navSel.value = cfg.nav_style || "top_right";
      navSel.addEventListener("change", onDirty);
      navWrap.appendChild(navSel);

      const autoWrap = window.LL.createEl("div", "field");
      autoWrap.appendChild(document.createElement("label")).textContent = "Otomatik Kaydırma Süresi";
      const autoSel = document.createElement("select");
      autoSel.className = "select";
      [
        ["0", "Kapalı (Manuel Kaydırma)"],
        ["3", "Her 3 Saniyede Bir"],
        ["5", "Her 5 Saniyede Bir"],
        ["10", "Her 10 Saniyede Bir"],
      ].forEach(function (pair) {
        const opt = document.createElement("option");
        opt.value = pair[0];
        opt.textContent = pair[1];
        autoSel.appendChild(opt);
      });
      autoSel.value = String(cfg.autoplay_sec || 0);
      autoSel.addEventListener("change", onDirty);
      autoWrap.appendChild(autoSel);

      ctrlRow.appendChild(navWrap);
      ctrlRow.appendChild(autoWrap);
      secGal.appendChild(ctrlRow);

      const slotsWrap = window.LL.createEl("div", "gallery-slots-list");
      secGal.appendChild(slotsWrap);

      const addSlotBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "+ Görsel Ekle");
      addSlotBtn.type = "button";
      secGal.appendChild(addSlotBtn);
      secGal.appendChild(window.LL.createEl("div", "img-dim-hint", "Önerilen boyut: 800×800 px (1:1 Kare) veya 4:3 · Tek blokta en fazla 4 görsel."));

      const slotsData = Array.isArray(cfg.images) && cfg.images.length
        ? cfg.images.slice(0, 4).map(function (it) { return { url: it.url || "", caption: it.caption || "" }; })
        : [{ url: "", caption: "" }];

      function renderGallerySlots() {
        slotsWrap.innerHTML = "";
        countBadge.textContent = slotsData.length + " / 4 Görsel";
        addSlotBtn.disabled = slotsData.length >= 4;

        slotsData.forEach(function (slot, sIdx) {
          const sRow = window.LL.createEl("div", "gallery-slot-row");
          const tBox = window.LL.createEl("div", "img-thumb-box");
          const tImg = document.createElement("img");
          const tEmpty = window.LL.createEl("span", "img-thumb-empty", "Yok");
          tBox.appendChild(tImg);
          tBox.appendChild(tEmpty);

          const fGrid = window.LL.createEl("div", "gallery-slot-fields");
          const uInp = document.createElement("input");
          uInp.className = "input";
          uInp.type = "text";
          uInp.value = slot.url;
          uInp.placeholder = "/static/assets/images/...";
          const cInp = document.createElement("input");
          cInp.className = "input";
          cInp.type = "text";
          cInp.maxLength = 80;
          cInp.value = slot.caption;
          cInp.placeholder = "Kısa başlık (isteğe bağlı)";
          fGrid.appendChild(uInp);
          fGrid.appendChild(cInp);

          function syncThumb() {
            const v = uInp.value.trim();
            slot.url = v;
            if (v) {
              tImg.src = v;
              tImg.classList.remove("hidden");
              tEmpty.classList.add("hidden");
            } else {
              tImg.classList.add("hidden");
              tEmpty.classList.remove("hidden");
            }
          }
          syncThumb();

          uInp.addEventListener("input", function () { syncThumb(); onDirty(); });
          cInp.addEventListener("input", function () { slot.caption = cInp.value; onDirty(); });

          const gBtn = window.LL.createEl("button", "btn btn-outline btn-xs", "Galeri");
          gBtn.type = "button";
          gBtn.addEventListener("click", function () {
            openGalleryForInput(uInp, function () { syncThumb(); onDirty(); });
          });

          const upLbl = document.createElement("label");
          upLbl.className = "btn btn-outline btn-xs";
          upLbl.style.cursor = "pointer";
          upLbl.textContent = "Yükle";
          const fUp = document.createElement("input");
          fUp.type = "file";
          fUp.accept = "image/*";
          fUp.className = "hidden";
          upLbl.appendChild(fUp);
          fUp.addEventListener("change", async function () {
            const f = fUp.files && fUp.files[0];
            if (!f) return;
            try {
              const up = await uploadOptimizedMedia(f);
              uInp.value = up.url;
              syncThumb();
              onDirty();
              if (up.wasOptimized && window.LL.formatBytes) {
                window.LL.showToast("Görsel optimize edildi (" + window.LL.formatBytes(up.originalSize) + " → " + window.LL.formatBytes(up.finalSize) + ").", "success");
              }
            } catch (err) {
              window.LL.showToast(err.message, "error");
            } finally {
              fUp.value = "";
            }
          });

          const rmBtn = window.LL.createEl("button", "btn-img-clear", "✕");
          rmBtn.type = "button";
          rmBtn.title = "Görseli çıkar";
          rmBtn.disabled = slotsData.length <= 1;
          rmBtn.addEventListener("click", function () {
            if (slotsData.length <= 1) return;
            slotsData.splice(sIdx, 1);
            renderGallerySlots();
            onDirty();
          });

          sRow.appendChild(tBox);
          sRow.appendChild(fGrid);
          sRow.appendChild(gBtn);
          sRow.appendChild(upLbl);
          sRow.appendChild(rmBtn);
          slotsWrap.appendChild(sRow);
        });
      }

      addSlotBtn.addEventListener("click", function () {
        if (slotsData.length >= 4) return;
        slotsData.push({ url: "", caption: "" });
        renderGallerySlots();
        onDirty();
      });

      renderGallerySlots();
      container.appendChild(secGal);
      galleryEditorState = { layoutSel: layoutSel, navSel: navSel, autoSel: autoSel, slotsData: slotsData };
    }

    // Section 2: Appearance, Size & Highlight
    if (["social", "button", "commerce", "image_card"].includes(b.block_type)) {
      const sec2 = window.LL.createEl("div", "block-edit-section");
      sec2.appendChild(makeSectionHeading("grid", "2. Kart Boyutu & Vurgu"));

      const sWrap = window.LL.createEl("div", "field");
      sWrap.appendChild(document.createElement("label")).textContent = "Bento Kutu Boyutu";
      fSize = document.createElement("select");
      fSize.className = "select";
      [["full", "2×1 Tam Genişlik (Tek Satır)"], ["half", "1×1 Yarım Kutu (Yan Yana Bento)"]].forEach(function (pair) {
        const opt = document.createElement("option");
        opt.value = pair[0];
        opt.textContent = pair[1];
        fSize.appendChild(opt);
      });
      fSize.value = b.size || "full";
      sWrap.appendChild(fSize);
      sec2.appendChild(sWrap);

      if (b.block_type === "button") {
        fBadge = makeInlineField("Sağ Rozet (İsteğe bağlı)", "text", cfg.badge || "", "Örn. Yeni");
        fHighlight = makeInlineField("Ana Vurgu Rengiyle Öne Çıkar", "checkbox", cfg.highlight || false, "");
        sec2.appendChild(fBadge.wrap);
        sec2.appendChild(fHighlight.wrap);
      }
      if (b.block_type === "image_card") {
        fImage = makeImagePickerField(
          "Vitrin Kartı Ana Görseli",
          cfg.image_url || "",
          "Önerilen boyut: 1200×675 px (16:9 Yatay) · JPG veya PNG",
          "Örn. /static/assets/images/card-design.jpg",
          false
        );
        fCta = makeInlineField("Buton Etiketi", "text", cfg.cta || "", "Örn. İncele");
        sec2.appendChild(fImage.wrap);
        sec2.appendChild(fCta.wrap);
      }
      container.appendChild(sec2);
    }

    // Section 3: Block Icon/Logo Customization + Optional Custom Banner
    if (["social", "commerce", "button", "text", "contact", "map"].includes(b.block_type)) {
      const sec3 = window.LL.createEl("div", "block-edit-section");
      sec3.appendChild(makeSectionHeading("image", "3. Blok İkonu & Özel Banner Görseli"));

      if (["social", "commerce", "button"].includes(b.block_type)) {
        const defaultLogo = (pMeta && pMeta.logo) || (cMeta && cMeta.logo) || "";
        let hideIcon = Boolean(cfg.hide_icon);
        let customIconVal = (cfg.custom_icon || "").trim();

        const iconWrap = window.LL.createEl("div", "field");
        const lblRow = document.createElement("div");
        lblRow.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;";
        lblRow.appendChild(document.createElement("label")).textContent = "Blok İkonu / Logo URL";
        const iconStatus = window.LL.createEl("span", "badge badge-muted", "");
        lblRow.appendChild(iconStatus);
        iconWrap.appendChild(lblRow);

        const row = window.LL.createEl("div", "img-thumb-row");
        const box = window.LL.createEl("div", "img-thumb-box");
        const img = document.createElement("img");
        const emptyEl = window.LL.createEl("span", "img-thumb-empty", "Gizli");
        box.appendChild(img);
        box.appendChild(emptyEl);

        const inp = document.createElement("input");
        inp.type = "text";
        inp.className = "input";
        inp.style.flex = "1";
        inp.value = hideIcon ? "" : (customIconVal || defaultLogo);
        inp.placeholder = defaultLogo || "İsteğe bağlı ikon URL (/static/assets/logos/...)";

        function syncIconUI() {
          const val = inp.value.trim();
          const activeSrc = hideIcon ? "" : (val || defaultLogo);
          if (activeSrc && !hideIcon) {
            img.src = activeSrc;
            img.classList.remove("hidden");
            emptyEl.classList.add("hidden");
            if (customIconVal && customIconVal !== defaultLogo) {
              iconStatus.textContent = "Özel İkon";
            } else if (defaultLogo && val === defaultLogo) {
              iconStatus.textContent = "Varsayılan Logo Aktif";
            } else if (val) {
              iconStatus.textContent = "Aktif İkon";
            } else {
              iconStatus.textContent = "Varsayılan Logo";
            }
          } else {
            img.classList.add("hidden");
            emptyEl.textContent = hideIcon ? "Gizli" : "Yok";
            emptyEl.classList.remove("hidden");
            iconStatus.textContent = hideIcon ? "İkon Gizlendi" : "İkonsuz";
          }
        }
        syncIconUI();

        inp.addEventListener("input", function () {
          const v = inp.value.trim();
          if (v) {
            hideIcon = false;
            customIconVal = (defaultLogo && v === defaultLogo) ? "" : v;
          } else {
            customIconVal = "";
            hideIcon = Boolean(defaultLogo);
          }
          syncIconUI();
          onDirty();
        });

        const galBtn = window.LL.createEl("button", "btn btn-outline btn-xs", "Galeri");
        galBtn.type = "button";
        galBtn.addEventListener("click", function () {
          openGalleryForInput(inp, function () {
            hideIcon = false;
            customIconVal = inp.value.trim();
            syncIconUI();
            onDirty();
          });
        });

        const upLbl = document.createElement("label");
        upLbl.className = "btn btn-outline btn-xs";
        upLbl.style.cursor = "pointer";
        upLbl.textContent = "Yükle";
        const fileIn = document.createElement("input");
        fileIn.type = "file";
        fileIn.accept = "image/*";
        fileIn.className = "hidden";
        upLbl.appendChild(fileIn);
        fileIn.addEventListener("change", async function () {
          const file = fileIn.files && fileIn.files[0];
          if (!file) return;
          try {
            const up = await uploadOptimizedMedia(file);
            hideIcon = false;
            customIconVal = up.url;
            inp.value = up.url;
            syncIconUI();
            onDirty();
            if (up.wasOptimized && window.LL.formatBytes) {
              window.LL.showToast("İkon optimize edildi (" + window.LL.formatBytes(up.originalSize) + " → " + window.LL.formatBytes(up.finalSize) + ").", "success");
            }
          } catch (err) {
            window.LL.showToast(err.message, "error");
          } finally {
            fileIn.value = "";
          }
        });

        const clrBtn = window.LL.createEl("button", "btn-img-clear", "✕");
        clrBtn.type = "button";
        clrBtn.title = "İkonu kaldır / gizle";
        clrBtn.addEventListener("click", function () {
          hideIcon = true;
          customIconVal = "";
          inp.value = "";
          syncIconUI();
          onDirty();
        });

        row.appendChild(box);
        row.appendChild(inp);
        row.appendChild(galBtn);
        row.appendChild(upLbl);
        row.appendChild(clrBtn);
        if (defaultLogo) {
          const defBtn = window.LL.createEl("button", "btn btn-outline btn-xs", "Varsayılan");
          defBtn.type = "button";
          defBtn.addEventListener("click", function () {
            hideIcon = false;
            customIconVal = "";
            inp.value = defaultLogo;
            syncIconUI();
            onDirty();
          });
          row.appendChild(defBtn);
        }
        iconWrap.appendChild(row);
        iconWrap.appendChild(window.LL.createEl("div", "img-dim-hint", "Önerilen boyut: 128×128 px (1:1 Kare PNG/SVG). İstediğiniz logoyu silebilir veya değiştirebilirsiniz."));
        sec3.appendChild(iconWrap);

        iconEditorState = {
          getState: function () {
            return { custom_icon: customIconVal, hide_icon: hideIcon };
          },
        };
      }

      fBanner = makeImagePickerField(
        "Bu bloğun üstüne özel banner görseli ekleyebilirsiniz",
        cfg.banner_url || "",
        "Önerilen boyut: 1200×400 px (3:1 Yatay Banner) · İstemiyorsanız ✕ ile kaldırabilirsiniz",
        "/static/assets/images/cover-studio.jpg",
        true
      );
      sec3.appendChild(fBanner.wrap);
      container.appendChild(sec3);
    }

    return function collectPayload() {
      const nextCfg = Object.assign({}, cfg);
      if (fBadge) nextCfg.badge = fBadge.input.value.trim();
      if (fHighlight) nextCfg.highlight = fHighlight.input.checked;
      if (fImage) nextCfg.image_url = fImage.input.value.trim();
      if (fCta) nextCfg.cta = fCta.input.value.trim() || "İncele";
      if (dividerEditorState) {
        const ds = dividerEditorState.getState();
        nextCfg.line_style = ds.line_style;
        nextCfg.thickness = ds.thickness;
        nextCfg.color = ds.color;
      }
      if (mapEditorState) {
        const ms = mapEditorState.getState();
        nextCfg.map_mode = ms.map_mode;
        nextCfg.locations = ms.locations;
        if (ms.locations.length) {
          nextCfg.query = ms.locations[0].query;
          nextCfg.pin_color = ms.locations[0].color;
        }
      }
      if (fPhone) {
        nextCfg.phone = fPhone.input.value.trim();
        nextCfg.email = fEmail.input.value.trim();
        nextCfg.whatsapp = fWa.input.value.trim();
        nextCfg.address = fAddr.input.value.trim();
      }
      if (fBanner) nextCfg.banner_url = fBanner.input.value.trim();
      if (textStyleState) {
        nextCfg.align = textStyleState.alignSel.value;
        nextCfg.text_size = textStyleState.sizeSel.value;
      }
      if (iconEditorState) {
        const is = iconEditorState.getState();
        nextCfg.custom_icon = is.custom_icon;
        nextCfg.hide_icon = Boolean(is.hide_icon);
      }
      if (galleryEditorState) {
        nextCfg.layout = galleryEditorState.layoutSel.value;
        nextCfg.nav_style = galleryEditorState.navSel.value;
        nextCfg.autoplay_sec = Number(galleryEditorState.autoSel.value || 0);
        nextCfg.images = galleryEditorState.slotsData
          .map(function (it) { return { url: (it.url || "").trim(), caption: (it.caption || "").trim() }; })
          .filter(function (it) { return Boolean(it.url); })
          .slice(0, 4);
      }
      if (socialRowState) {
        nextCfg.style = socialRowState.srStyle.value;
        nextCfg.size = socialRowState.srSize.value;
        nextCfg.items = socialRowState.srItems
          .map(function (it) { return { platform: it.platform, url: (it.url || "").trim() }; })
          .filter(function (it) { return Boolean(it.url); });
      }
      if (headerEditorState) {
        nextCfg.heading_size = headerEditorState.sizeSel.value;
        nextCfg.align = headerEditorState.alignSel.value;
        nextCfg.tone = headerEditorState.toneSel.value;
        nextCfg.uppercase = Boolean(headerEditorState.upperInput.checked);
      }
      if (logoEditorState) {
        nextCfg.image_url = logoEditorState.imgField.input.value.trim();
        nextCfg.logo_size = logoEditorState.sizeSel.value;
        nextCfg.logo_shape = logoEditorState.shapeSel.value;
        nextCfg.logo_fit = logoEditorState.fitSel.value;
        nextCfg.title_size = logoEditorState.titleSizeSel.value;
      }
      if (igEditorState) {
        const igM = igEditorState.modeSel.value;
        nextCfg.ig_preview_mode = igM;
        if (igM === "image") {
          nextCfg.ig_image_url = igEditorState.imgField.input.value.trim();
          delete nextCfg.ig_post_url;
          delete nextCfg.ig_embed_url;
        } else if (igM === "embed") {
          nextCfg.ig_post_url = igEditorState.postInput.value.trim();
          delete nextCfg.ig_image_url;
        } else {
          delete nextCfg.ig_post_url;
          delete nextCfg.ig_embed_url;
          delete nextCfg.ig_image_url;
        }
      }
      return {
        block_type: b.block_type,
        title: fTitle.input.value.trim(),
        subtitle: fSub ? fSub.input.value.trim() : (["button", "social", "commerce", "image_card"].includes(b.block_type) ? "" : (b.subtitle || "")),
        url: fUrl ? fUrl.input.value.trim() : (b.url || ""),
        size: fSize ? fSize.value : (b.size || "full"),
        config: nextCfg,
      };
    };
  }

  function handleBlockRangeSelect(e, blockId) {
    if (!e.shiftKey && !e.ctrlKey && !e.metaKey) return false;
    e.preventDefault();
    try {
      const sel = window.getSelection && window.getSelection();
      if (sel && sel.removeAllRanges) sel.removeAllRanges();
    } catch (_err) {}
    const orderedIds = state.blocks.map(function (x) { return x.id; });
    if (e.shiftKey && state.lastSelectedBlockId !== null) {
      const i1 = orderedIds.indexOf(state.lastSelectedBlockId);
      const i2 = orderedIds.indexOf(blockId);
      if (i1 >= 0 && i2 >= 0) {
        const start = Math.min(i1, i2);
        const end = Math.max(i1, i2);
        for (let k = start; k <= end; k++) {
          state.selectedBlockIds.add(orderedIds[k]);
        }
      } else {
        state.selectedBlockIds.add(blockId);
      }
    } else if (e.ctrlKey || e.metaKey) {
      if (state.selectedBlockIds.has(blockId)) {
        state.selectedBlockIds.delete(blockId);
      } else {
        state.selectedBlockIds.add(blockId);
      }
    } else {
      state.selectedBlockIds.add(blockId);
    }
    state.lastSelectedBlockId = blockId;
    renderAccordionBlocks();
    return true;
  }

  async function moveSelectedBlocks(dir) {
    const ids = state.blocks.map(function (x) { return x.id; });
    const selSet = state.selectedBlockIds;
    if (!selSet.size) return;
    if (dir === "up") {
      for (let i = 1; i < ids.length; i++) {
        if (selSet.has(ids[i]) && !selSet.has(ids[i - 1])) {
          const tmp = ids[i - 1];
          ids[i - 1] = ids[i];
          ids[i] = tmp;
        }
      }
    } else {
      for (let i = ids.length - 2; i >= 0; i--) {
        if (selSet.has(ids[i]) && !selSet.has(ids[i + 1])) {
          const tmp = ids[i + 1];
          ids[i + 1] = ids[i];
          ids[i] = tmp;
        }
      }
    }
    try {
      const res = await window.LL.apiJson("/api/pages/" + pageId + "/blocks/reorder", { method: "POST", body: JSON.stringify({ block_ids: ids }) }, csrf);
      state.blocks = res.blocks || [];
      markDirty();
      renderAll();
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  }

  function renderAccordionBlocks() {
    blocksListEl.innerHTML = "";
    state.pendingBlockSaveFn = null;
    if (state.blocks.length === 0) {
      blocksListEl.appendChild(window.LL.createEl("p", "auth-subtitle", "Henüz blok yok. Yukarıya bir link yapıştırın veya '+ Blok Kütüphanesi'ni açın."));
      return;
    }

    const validIds = new Set(state.blocks.map(function (x) { return x.id; }));
    Array.from(state.selectedBlockIds).forEach(function (sid) {
      if (!validIds.has(sid)) state.selectedBlockIds.delete(sid);
    });

    if (state.selectedBlockIds.size > 0) {
      const bulkBar = window.LL.createEl("div", "bulk-move-bar");
      bulkBar.id = "bulk-move-bar";
      const leftInfo = document.createElement("div");
      leftInfo.style.cssText = "display:flex; align-items:center; gap:8px; flex-wrap:wrap;";
      leftInfo.appendChild(window.LL.createEl("span", "badge badge-lime", state.selectedBlockIds.size + " blok seçili"));
      leftInfo.appendChild(window.LL.createEl("span", "", "Oklarla veya sürükleyerek toplu taşıyın (çıkmak için boşluğa tıklayın)")).style.cssText = "font-size:0.78rem; color:var(--text-muted);";

      const rightActs = window.LL.createEl("div", "bulk-move-actions");
      const bUp = window.LL.createEl("button", "btn btn-outline btn-xs", "↑ Toplu Yukarı");
      bUp.type = "button";
      bUp.addEventListener("click", function () { moveSelectedBlocks("up"); });
      const bDown = window.LL.createEl("button", "btn btn-outline btn-xs", "↓ Toplu Aşağı");
      bDown.type = "button";
      bDown.addEventListener("click", function () { moveSelectedBlocks("down"); });
      const bClr = window.LL.createEl("button", "btn btn-ghost btn-xs", "Seçimi Kapat");
      bClr.type = "button";
      bClr.addEventListener("click", function () {
        state.selectedBlockIds.clear();
        state.lastSelectedBlockId = null;
        renderAccordionBlocks();
      });
      rightActs.appendChild(bUp);
      rightActs.appendChild(bDown);
      rightActs.appendChild(bClr);
      bulkBar.appendChild(leftInfo);
      bulkBar.appendChild(rightActs);
      blocksListEl.appendChild(bulkBar);
    }

    state.blocks.forEach(function (b, idx) {
      const isExpanded = state.expandedBlockId === b.id;
      const isSelected = state.selectedBlockIds.has(b.id);
      const card = window.LL.createEl(
        "div",
        "block-acc-card" + (b.is_active ? "" : " inactive") + (isSelected ? " is-selected" : "")
      );
      card.draggable = true;
      card.dataset.blockId = String(b.id);

      card.addEventListener("dragstart", function () {
        state.draggedBlockId = b.id;
        card.classList.add("dragging");
      });
      card.addEventListener("dragend", function () {
        card.classList.remove("dragging");
        state.draggedBlockId = null;
      });
      card.addEventListener("dragover", function (e) {
        e.preventDefault();
        card.classList.add("drag-over");
      });
      card.addEventListener("dragleave", function () {
        card.classList.remove("drag-over");
      });
      card.addEventListener("drop", async function (e) {
        e.preventDefault();
        card.classList.remove("drag-over");
        if (!state.draggedBlockId || state.draggedBlockId === b.id) return;
        const ids = state.blocks.map(function (x) { return x.id; });
        let nextOrder = ids;
        if (state.selectedBlockIds.has(state.draggedBlockId) && state.selectedBlockIds.size > 1 && !state.selectedBlockIds.has(b.id)) {
          const movingGroup = ids.filter(function (id) { return state.selectedBlockIds.has(id); });
          const remaining = ids.filter(function (id) { return !state.selectedBlockIds.has(id); });
          const origDragIdx = ids.indexOf(state.draggedBlockId);
          const origDropIdx = ids.indexOf(b.id);
          let targetIdx = remaining.indexOf(b.id);
          if (origDragIdx < origDropIdx) targetIdx += 1;
          remaining.splice(targetIdx, 0, ...movingGroup);
          nextOrder = remaining;
        } else {
          const fromIdx = ids.indexOf(state.draggedBlockId);
          const toIdx = ids.indexOf(b.id);
          if (fromIdx < 0 || toIdx < 0) return;
          const moved = ids.splice(fromIdx, 1)[0];
          ids.splice(toIdx, 0, moved);
          nextOrder = ids;
        }
        try {
          await window.LL.apiJson("/api/pages/" + pageId + "/blocks/reorder", { method: "POST", body: JSON.stringify({ block_ids: nextOrder }) }, csrf);
          await loadStudio(true);
          markDirty();
          window.LL.showToast(
            state.selectedBlockIds.size > 1 && state.selectedBlockIds.has(state.draggedBlockId) ? "Seçili bloklar toplu taşındı." : "Blok sırası güncellendi.",
            "success"
          );
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });

      const head = window.LL.createEl("div", "block-acc-head");
      const dragHandle = window.LL.createEl("span", "block-drag-handle", "⋮⋮");
      dragHandle.title = "Sürükleyip bırak (Shift+Tıkla ile çoklu seç)";
      head.appendChild(dragHandle);
      head.appendChild(makeBlockRowThumb(b));

      const info = window.LL.createEl("div", "block-acc-info");
      info.addEventListener("click", function (e) {
        if (handleBlockRangeSelect(e, b.id)) return;
        state.lastSelectedBlockId = b.id;
        state.expandedBlockId = isExpanded ? null : b.id;
        renderAccordionBlocks();
      });
      const badges = document.createElement("div");
      badges.style.cssText = "display:flex; gap:6px; flex-wrap:wrap; margin-bottom:3px;";
      badges.appendChild(window.LL.createEl("span", "badge badge-lime", blockLabels[b.block_type] || b.block_type));
      if (state.page.layout_mode === "bento" && ["social", "button", "commerce", "image_card"].includes(b.block_type)) {
        badges.appendChild(window.LL.createEl("span", "badge badge-muted", b.size === "half" ? "1×1 Yarım" : "2×1 Tam"));
      }
      if (b.block_type === "gallery" && b.config) {
        const gCount = Array.isArray(b.config.images) ? b.config.images.length : 0;
        badges.appendChild(window.LL.createEl("span", "badge badge-muted", (b.config.layout === "grid2x2" ? "2×2 Izgara" : "Kaydırmalı") + " · " + gCount + "/4 Foto"));
      }
      if (b.config && b.config.banner_url) {
        badges.appendChild(window.LL.createEl("span", "badge badge-muted", "Banner ✓"));
      }
      const clkBadge = window.LL.createEl("span", "badge badge-muted", b.clicks_count + " tık");
      clkBadge.setAttribute("data-acc-clicks", String(b.id));
      badges.appendChild(clkBadge);
      info.appendChild(badges);
      info.appendChild(window.LL.createEl("div", "block-acc-title", b.title || (blockLabels[b.block_type] || "Başlıksız Blok")));
      if (b.url || b.subtitle) {
        info.appendChild(window.LL.createEl("div", "block-acc-sub", b.url || b.subtitle));
      }
      head.appendChild(info);

      const actions = document.createElement("div");
      actions.style.cssText = "display:flex; gap:5px; flex-wrap:wrap; align-items:center;";

      const upBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "↑");
      upBtn.type = "button";
      upBtn.title = "Yukarı taşı";
      upBtn.disabled = !isSelected && idx === 0;
      upBtn.addEventListener("click", function () {
        if (state.selectedBlockIds.has(b.id) && state.selectedBlockIds.size > 1) {
          moveSelectedBlocks("up");
        } else {
          moveBlock(b.id, "up");
        }
      });

      const downBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "↓");
      downBtn.type = "button";
      downBtn.title = "Aşağı taşı";
      downBtn.disabled = !isSelected && idx === state.blocks.length - 1;
      downBtn.addEventListener("click", function () {
        if (state.selectedBlockIds.has(b.id) && state.selectedBlockIds.size > 1) {
          moveSelectedBlocks("down");
        } else {
          moveBlock(b.id, "down");
        }
      });

      const copyRowBtn = window.LL.createEl("button", "btn btn-outline btn-sm");
      copyRowBtn.type = "button";
      copyRowBtn.title = "Bloğu Kopyala";
      copyRowBtn.setAttribute("aria-label", "Bloğu Kopyala");
      copyRowBtn.appendChild(window.LL.svgIcon("copy", "ui-icon-sm"));
      copyRowBtn.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/pages/" + pageId + "/blocks/" + b.id + "/duplicate", { method: "POST" }, csrf);
          await loadStudio(true);
          markDirty();
          window.LL.showToast("Blok kopyalandı!", "success");
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });

      const toggleBtn = window.LL.createEl("button", "btn btn-outline btn-sm", b.is_active ? "Gizle" : "Göster");
      toggleBtn.type = "button";
      toggleBtn.addEventListener("click", async function () {
        try {
          await window.LL.apiJson("/api/pages/" + pageId + "/blocks/" + b.id, { method: "PATCH", body: JSON.stringify({ is_active: !b.is_active }) }, csrf);
          await loadStudio(true);
          markDirty();
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });

      const editBtn = window.LL.createEl("button", "btn btn-outline btn-sm", isExpanded ? "Kapat" : "Düzenle");
      editBtn.type = "button";
      editBtn.addEventListener("click", function () {
        state.expandedBlockId = isExpanded ? null : b.id;
        renderAccordionBlocks();
      });

      const delBtn = window.LL.createEl("button", "btn btn-danger btn-sm", "Sil");
      delBtn.type = "button";
      delBtn.addEventListener("click", async function () {
        try {
          pushDeletedItem({
            kind: "block",
            payload: {
              block_type: b.block_type,
              title: b.title,
              subtitle: b.subtitle,
              url: b.url,
              size: b.size,
              is_active: Boolean(b.is_active),
              config: b.config || {},
            },
          });
          await window.LL.apiJson("/api/pages/" + pageId + "/blocks/" + b.id, { method: "DELETE" }, csrf);
          if (state.expandedBlockId === b.id) state.expandedBlockId = null;
          state.selectedBlockIds.delete(b.id);
          await loadStudio(true);
          markDirty();
          window.LL.showToast("Blok silindi (Ctrl+Z ile geri getirebilirsiniz).", "success");
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      });

      actions.appendChild(upBtn);
      actions.appendChild(downBtn);
      actions.appendChild(copyRowBtn);
      actions.appendChild(toggleBtn);
      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      head.appendChild(actions);
      card.appendChild(head);

      // Clear Structured Inline Accordion Editor (Shared Builder Helper)
      if (isExpanded) {
        const body = window.LL.createEl("form", "block-acc-body");
        body.addEventListener("input", markDirty);
        body.addEventListener("change", markDirty);

        const collectPayload = buildBlockFormFields(body, b, markDirty);

        const btnBar = document.createElement("div");
        btnBar.style.cssText = "display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;";
        const saveBtn = window.LL.createEl("button", "btn btn-primary btn-sm", "Bloğu Kaydet");
        saveBtn.type = "submit";
        const dupBtn = window.LL.createEl("button", "btn btn-outline btn-sm", "Çoğalt");
        dupBtn.type = "button";
        dupBtn.addEventListener("click", async function () {
          try {
            await window.LL.apiJson("/api/pages/" + pageId + "/blocks/" + b.id + "/duplicate", { method: "POST" }, csrf);
            await loadStudio(true);
            markDirty();
            window.LL.showToast("Blok çoğaltıldı.", "success");
          } catch (err) { window.LL.showToast(err.message, "error"); }
        });
        btnBar.appendChild(saveBtn);
        btnBar.appendChild(dupBtn);
        body.appendChild(btnBar);

        async function saveThisBlock() {
          const p = collectPayload();
          await window.LL.apiJson(
            "/api/pages/" + pageId + "/blocks/" + b.id,
            {
              method: "PATCH",
              body: JSON.stringify({
                title: p.title,
                subtitle: p.subtitle,
                url: p.url,
                size: p.size,
                config: p.config,
              }),
            },
            csrf
          );
        }

        state.pendingBlockSaveFn = saveThisBlock;

        body.addEventListener("submit", async function (e) {
          e.preventDefault();
          try {
            await saveThisBlock();
            await loadStudio(true);
            markDirty();
            window.LL.showToast("Blok güncellendi.", "success");
          } catch (err) {
            window.LL.showToast(err.message, "error");
          }
        });
        card.appendChild(body);
      }

      blocksListEl.appendChild(card);
    });
  }

  async function moveBlock(blockId, dir) {
    try {
      const res = await window.LL.apiJson(
        "/api/pages/" + pageId + "/blocks/" + blockId + "/move",
        { method: "POST", body: JSON.stringify({ direction: dir }) },
        csrf
      );
      state.blocks = res.blocks || [];
      markDirty();
      renderAll();
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  }

  // -------------------------------------------------------------------------
  // 2-Pane Competitor-Inspired Block Library Modal (Real Brand Logos, Zero Locks)
  // -------------------------------------------------------------------------
  const drawer = document.getElementById("library-drawer");
  const libSearch = document.getElementById("lib-search");
  const libGrid = document.getElementById("lib-grid");

  const CORE_ITEMS = [
    { cat: "core", title: "Özel Link Butonu", desc: "Herhangi bir web sitesine yönlendir", color: "#D6FF00", iconName: "link", payload: { block_type: "button", title: "", subtitle: "", url: "", config: { highlight: false, badge: "" } } },
    { cat: "core", title: "Ek Başlık / Bölüm Başlığı", desc: "Boyutu ve hizalaması ayarlanabilen sayfa içi başlık", color: "#334155", icon: "H", payload: { block_type: "header", title: "", subtitle: "", url: "", config: { heading_size: "md", align: "center", tone: "text", uppercase: false } } },
    { cat: "core", title: "Ayırıcı Çizgi", desc: "Stil, kalınlık ve renk seçilebilir ayraç", color: "#475569", icon: "—", payload: { block_type: "divider", title: "", url: "", config: { line_style: "solid", thickness: 2, color: "" } } },
    { cat: "core", title: "Açıklama & Başlık Kartı", desc: "Başlık ve çok satırlı açıklama kutusu (Tel, Adres, Duyuru)", color: "#0284C7", icon: "T", payload: { block_type: "text", title: "", subtitle: "", url: "", config: { align: "center", text_size: "md" } } },
    { cat: "core", title: "Görsel Ekle (Vitrin Kartı)", desc: "İstediğin görseli ekle, link & butonla sun", color: "#EC4899", iconName: "image", payload: { block_type: "image_card", title: "", subtitle: "", url: "", config: { image_url: "", cta: "" } } },
    {
      cat: "core",
      title: "Yuvarlak Sosyal İkonlar (Sayfa İçi)",
      desc: "Kutucuksuz sade dairesel ikon sırası ekle",
      color: "#16A34A",
      iconName: "circle",
      payload: {
        block_type: "social_row",
        title: "",
        subtitle: "",
        url: "",
        config: {
          style: "glass",
          size: "md",
          items: [
            { platform: "instagram", url: "" },
            { platform: "whatsapp", url: "" },
            { platform: "phone", url: "" },
          ],
        },
      },
    },
    { cat: "core", title: "Yuvarlak Logo / Marka", desc: "Sayfanın istediğiniz yerine dairesel veya yumuşak kare logo ekleyin", color: "#F59E0B", iconName: "circle", payload: { block_type: "logo", title: "", subtitle: "", url: "", config: { image_url: "", logo_size: "md", logo_shape: "circle", logo_fit: "cover" } } },
  ];

  const MEDIA_ITEMS = [
    { cat: "media", title: "YouTube / Vimeo Video", desc: "Sayfa içi oynatılabilen güvenli video", logo: "/static/assets/logos/youtube.png", payload: { block_type: "video", title: "", subtitle: "", url: "" } },
    {
      cat: "media",
      title: "Görsel Galerisi (Maks. 4)",
      desc: "Kaydırmalı veya 2×2 kare fotoğraf galerisi",
      color: "#8B5CF6",
      iconName: "gallery",
      payload: {
        block_type: "gallery",
        title: "",
        subtitle: "",
        url: "",
        config: {
          layout: "carousel",
          images: [
            { url: "", caption: "" },
          ],
        },
      },
    },
  ];

  const CONTACT_ITEMS = [
    { cat: "contact", title: "Harita Konum Embed", desc: "Tekli veya çoklu mağaza haritası + renkli pinler", color: "#2563EB", iconName: "pin", payload: { block_type: "map", title: "", subtitle: "", config: { map_mode: "single", pin_color: "#EF4444", query: "", locations: [{ name: "", query: "", color: "#EF4444" }] } } },
    { cat: "contact", title: "İletişim & WhatsApp Kartı", desc: "Telefon, e-posta, WhatsApp ve adres", logo: "/static/assets/logos/whatsapp.png", payload: { block_type: "contact", title: "", subtitle: "", config: { phone: "", email: "", whatsapp: "", address: "" } } },
  ];

  const SOCIAL_ITEMS = Object.keys(platforms).map(function (k) {
    const p = platforms[k];
    return {
      cat: "social",
      title: p.label,
      desc: "Sosyal medya / iletişim blok kartı",
      logo: p.logo,
      payload: { block_type: "social", title: "", subtitle: "", url: "", size: "half", config: { platform: k } },
    };
  });

  const COMMERCE_ITEMS = Object.keys(commerce).map(function (k) {
    const c = commerce[k];
    return {
      cat: "commerce",
      key: k,
      title: c.label,
      desc: c.badge,
      logo: c.logo,
      payload: { block_type: "commerce", title: "", subtitle: "", url: "", config: { store: k, badge: "" } },
    };
  });

  // 2-Step Block Composer Modal: Select -> Edit in clean popup -> Add to page
  let composerCollectFn = null;
  function openBlockComposer(payload, label) {
    if (!bcModal || !bcFields) return;
    drawer.classList.add("hidden");
    bcTitleEl.textContent = label + " — Ayarla & Ekle";
    bcFields.innerHTML = "";
    const cloned = JSON.parse(JSON.stringify(payload));
    composerCollectFn = buildBlockFormFields(bcFields, cloned, function () {});
    bcModal.classList.remove("hidden");
  }

  function closeBlockComposer() {
    if (bcModal) bcModal.classList.add("hidden");
    composerCollectFn = null;
  }

  if (bcModal && bcForm) {
    document.getElementById("bc-close").addEventListener("click", closeBlockComposer);
    document.getElementById("bc-cancel").addEventListener("click", closeBlockComposer);
    bindSafeBackdropClose(bcModal, closeBlockComposer);
    bcForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (typeof composerCollectFn !== "function") return;
      const body = composerCollectFn();
      try {
        const res = await window.LL.apiJson("/api/pages/" + pageId + "/blocks", { method: "POST", body: JSON.stringify(body) }, csrf);
        closeBlockComposer();
        state.expandedBlockId = res.block.id;
        await loadStudio(true);
        markDirty();
        window.LL.showToast((body.title || blockLabels[body.block_type] || "Yeni") + " bloğu eklendi!", "success");
      } catch (err) {
        window.LL.showToast(err.message, "error");
      }
    });
  }

  function makeLibItemBtn(it) {
    const btn = window.LL.createEl("button", "library-item-btn");
    btn.type = "button";
    if (it.logo) {
      const box = window.LL.createEl("span", "library-logo-box");
      const img = document.createElement("img");
      img.src = it.logo;
      img.alt = it.title;
      box.appendChild(img);
      btn.appendChild(box);
    } else {
      const badge = window.LL.createEl("span", "library-item-badge", it.iconName ? "" : (it.icon || "+"));
      if (it.iconName) badge.appendChild(window.LL.svgIcon(it.iconName));
      badge.style.background = it.color || "#334155";
      if (it.color === "#D6FF00") badge.style.color = "#080A0C";
      btn.appendChild(badge);
    }
    const meta = document.createElement("div");
    meta.style.minWidth = "0";
    meta.appendChild(window.LL.createEl("div", "", it.title)).style.cssText = "font-weight:700; font-size:0.86rem;";
    meta.appendChild(window.LL.createEl("div", "", it.desc)).style.cssText = "font-size:0.74rem; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;";
    btn.appendChild(meta);
    btn.addEventListener("click", function () { openBlockComposer(it.payload, it.title); });
    return btn;
  }

  function renderLibrary() {
    const q = (libSearch.value || "").trim().toLowerCase();
    libGrid.innerHTML = "";

    if (state.libCategory === "all" && !q) {
      const quickRow = window.LL.createEl("div", "lib-quick-tiles");
      [
        { iconName: "link", label: "Link", onClick: function () { openBlockComposer(CORE_ITEMS[0].payload, "Özel Link Butonu"); } },
        { iconText: "H", label: "Ek Başlık", onClick: function () { openBlockComposer(CORE_ITEMS[1].payload, "Ek Başlık / Bölüm Başlığı"); } },
        { iconText: "¶", label: "Açıklama", onClick: function () { openBlockComposer(CORE_ITEMS[3].payload, "Açıklama & Başlık Kartı"); } },
        { iconName: "circle", label: "Yuvarlak Logo", onClick: function () { openBlockComposer(CORE_ITEMS[6].payload, "Yuvarlak Logo / Marka"); } },
        { iconName: "image", label: "Görsel Ekle", onClick: function () { openBlockComposer(CORE_ITEMS[4].payload, "Görsel Ekle"); } },
        { iconName: "gallery", label: "Görsel Galeri", onClick: function () { openBlockComposer(MEDIA_ITEMS[1].payload, "Görsel Galerisi"); } },
        { iconName: "circle", label: "Yuvarlak İkonlar", onClick: function () { openBlockComposer(CORE_ITEMS[5].payload, "Sayfa İçi Yuvarlak İkonlar"); } },
      ].forEach(function (qt) {
        const tbtn = window.LL.createEl("button", "lib-quick-tile");
        tbtn.type = "button";
        const qIco = window.LL.createEl("span", "lib-quick-icon", qt.iconText || "");
        if (qt.iconName) qIco.appendChild(window.LL.svgIcon(qt.iconName));
        tbtn.appendChild(qIco);
        tbtn.appendChild(window.LL.createEl("span", "", qt.label));
        tbtn.addEventListener("click", qt.onClick);
        quickRow.appendChild(tbtn);
      });
      libGrid.appendChild(quickRow);
    }

    function filterByQ(arr) {
      return arr.filter(function (it) {
        return !q || (it.title + " " + it.desc).toLowerCase().includes(q);
      });
    }

    function appendSection(heading, arr) {
      const items = filterByQ(arr);
      if (!items.length) return;
      libGrid.appendChild(window.LL.createEl("div", "lib-section-label", heading));
      const g = window.LL.createEl("div", "library-grid");
      items.forEach(function (it) { g.appendChild(makeLibItemBtn(it)); });
      libGrid.appendChild(g);
    }

    if (state.libCategory === "all" || state.libCategory === "core") appendSection("Temel Bloklar", CORE_ITEMS);
    if (state.libCategory === "all" || state.libCategory === "media") appendSection("Medya & Video", MEDIA_ITEMS);
    if (state.libCategory === "all" || state.libCategory === "contact") appendSection("Konum & İletişim", CONTACT_ITEMS);

    if (state.libCategory === "all" || state.libCategory === "commerce") {
      const cItems = filterByQ(COMMERCE_ITEMS);
      if (cItems.length) {
        libGrid.appendChild(window.LL.createEl("div", "lib-section-label", "E-Ticaret & Türkiye Platformları (" + cItems.length + ")"));
        const cGrid = window.LL.createEl("div", "commerce-brand-grid");
        cItems.forEach(function (it) {
          const tile = window.LL.createEl("button", "commerce-brand-tile");
          tile.type = "button";
          const box = window.LL.createEl("span", "library-logo-box");
          const img = document.createElement("img");
          img.src = it.logo;
          img.alt = it.title;
          box.appendChild(img);
          tile.appendChild(box);
          tile.appendChild(window.LL.createEl("span", "", it.title));
          tile.addEventListener("click", function () { openBlockComposer(it.payload, it.title); });
          cGrid.appendChild(tile);
        });
        libGrid.appendChild(cGrid);
      }
    }

    if (state.libCategory === "all" || state.libCategory === "social") appendSection("Sosyal Medya Blokları (Tam Kart)", SOCIAL_ITEMS);
  }

  document.getElementById("btn-open-library").addEventListener("click", function () {
    renderLibrary();
    drawer.classList.remove("hidden");
  });
  document.getElementById("lib-close").addEventListener("click", function () { drawer.classList.add("hidden"); });
  bindSafeBackdropClose(drawer, function () { drawer.classList.add("hidden"); });
  libSearch.addEventListener("input", renderLibrary);
  libSearch.addEventListener("keydown", async function (e) {
    if (e.key === "Enter") {
      const val = libSearch.value.trim();
      if (val.includes(".") && (val.startsWith("http") || !val.includes(" "))) {
        e.preventDefault();
        try {
          const res = await window.LL.apiJson("/api/pages/" + pageId + "/blocks/smart", { method: "POST", body: JSON.stringify({ raw_url: val }) }, csrf);
          drawer.classList.add("hidden");
          libSearch.value = "";
          state.expandedBlockId = res.block.id;
          await loadStudio(true);
          markDirty();
          window.LL.showToast("URL akıllı blok olarak eklendi!", "success");
        } catch (err) {
          window.LL.showToast(err.message, "error");
        }
      }
    }
  });
  document.querySelectorAll("[data-lib-cat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.libCategory = btn.getAttribute("data-lib-cat");
      document.querySelectorAll("[data-lib-cat]").forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderLibrary();
    });
  });

  // -------------------------------------------------------------------------
  // Drill-Down "Görünüm" Studio + WCAG Contrast Fixer + Custom Colors
  // -------------------------------------------------------------------------
  function parseHexRgb(hex) {
    const clean = String(hex || "").replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
    return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
  }

  function relLuminance(rgb) {
    const ch = rgb.map(function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(hexA, hexB) {
    const a = parseHexRgb(hexA);
    const b = parseHexRgb(hexB);
    if (!a || !b) return 7.0;
    const l1 = relLuminance(a);
    const l2 = relLuminance(b);
    const hi = Math.max(l1, l2);
    const lo = Math.min(l1, l2);
    return (hi + 0.05) / (lo + 0.05);
  }

  function resolveThemeBgHex(t) {
    if (state.page && state.page.bg_color_override) return state.page.bg_color_override;
    if (!t) return "#07090C";
    const m = String(t.bg_css || "").match(/#([0-9a-fA-F]{6})/);
    if (m) return "#" + m[1];
    return t.is_dark === false ? "#F8FAFC" : "#07090C";
  }

  function resolveHexOrFallback(str, fallback) {
    const m = String(str || "").match(/#([0-9a-fA-F]{6})/);
    return m ? ("#" + m[1]) : fallback;
  }

  function renderGorunumTab() {
    const t = state.resolvedTheme || {};
    const headerLabels = {
      classic: "Classic",
      banner: "Banner",
      fade_banner: "Yumuşak Geçiş",
      minimal: "Minimal",
      card: "Kart",
    };
    const socialPosLabels = { top: "Üstte", bottom: "Altta" };
    const socialSizeLabels = { sm: "Küçük", md: "Orta", lg: "Büyük" };
    const effectLabels = {
      static: "Statik",
      float: "Yüzen Parıltı",
      glow: "Aurora Küre",
      reveal: "Dalga & Parlak",
      rain: "Neon Yağmur",
      touch_ripple: "Gökkuşağı Dalga",
      touch_sparks: "Renkli Kıvılcım",
      aurora_mesh: "Aurora Şöleni",
      starfield: "Kozmik Yıldız",
      matrix_rain: "Dijital Kod",
      floating_orbs: "Bokeh Küreler",
      cyber_net: "Siber Ağ",
      confetti_flow: "Konfeti Şöleni",
      snow_crystal: "Kar Kristalleri",
    };
    const btnLabels = { "": "Varsayılan", solid: "Dolu", glass: "Cam", outline: "Çerçeve", neon: "Neon", brutal: "Brutal" };
    const footerLabels = { standard: "Standart", minimal: "Minimal" };
    const activeFontId = (!state.page.font_pair || state.page.font_pair === "default") ? "modern" : state.page.font_pair;

    document.getElementById("g-theme-name").textContent = t.name || state.page.theme_id;
    const thumb = document.getElementById("g-theme-thumb");
    thumb.style.background = t.bg_css || "#07090c";
    thumb.style.color = t.text_color || "#ffffff";
    document.getElementById("g-val-header").textContent = headerLabels[state.page.header_style || "classic"] || "Classic";
    const fp = fontPairings.find(function (f) { return f.id === activeFontId; });
    document.getElementById("g-val-font").textContent = fp ? fp.name : "Modern Üretici";
    document.getElementById("g-val-bg").textContent = state.page.custom_bg_url ? "Özel Görsel" : "Tema Zemini";
    document.getElementById("g-val-social").textContent =
      (socialPosLabels[state.page.social_position || "top"] || "Üstte") + " · " + (socialSizeLabels[state.page.social_size || "md"] || "Orta");
    document.getElementById("g-val-effect").textContent = effectLabels[state.page.bg_effect || "static"] || "Statik";
    document.getElementById("g-val-button").textContent = btnLabels[state.page.button_style || ""] || "Varsayılan";
    document.getElementById("g-val-layout").textContent = state.page.layout_mode === "list" ? "Klasik Liste" : "Bento";
    document.getElementById("g-val-footer").textContent = footerLabels[state.page.footer_style || "standard"] || "Standart";

    // Themes Grid (< Tema) vs Integrated Background Image focus
    const grid = document.getElementById("builder-theme-grid");
    const bgPanel = document.getElementById("tema-bg-panel");
    const isBgMode = state.themeCategory === "bg_image";
    grid.classList.toggle("hidden", isBgMode);
    if (bgPanel) bgPanel.classList.toggle("is-highlighted", isBgMode);

    grid.innerHTML = "";
    const addTile = window.LL.createEl("button", "theme-choice-card");
    addTile.type = "button";
    const addInner = window.LL.createEl("div", "theme-phone-preview theme-custom-create");
    const addIco = document.createElement("div");
    addIco.style.cssText = "margin-bottom:6px; color:var(--lime);";
    addIco.appendChild(window.LL.svgIcon("palette"));
    addInner.appendChild(addIco);
    addInner.appendChild(window.LL.createEl("div", "", "+ Özel")).style.cssText = "font-size:0.84rem; font-weight:700;";
    addTile.appendChild(addInner);
    addTile.appendChild(window.LL.createEl("span", "", "Özel Tema")).style.cssText = "font-size:0.78rem; font-weight:700;";
    addTile.addEventListener("click", function () { document.getElementById("theme-creator-modal").classList.remove("hidden"); });
    grid.appendChild(addTile);

    const filtered = state.themes.filter(function (th) {
      return state.themeCategory === "all" || th.category === state.themeCategory;
    });
    filtered.forEach(function (th) {
      const card = window.LL.createEl("button", "theme-choice-card" + (state.page.theme_id === th.id ? " selected" : ""));
      card.type = "button";
      const phone = window.LL.createEl("div", "theme-phone-preview");
      phone.style.background = th.bg_css;
      phone.style.backgroundSize = th.bg_size || "auto";
      const aa = window.LL.createEl("div", "theme-aa", "Aa");
      aa.style.color = th.text_color || "#F8FAFC";
      const miniPill = window.LL.createEl("div", "theme-mini-pill");
      miniPill.style.background = th.button_bg || th.accent_color || "rgba(255,255,255,0.2)";
      miniPill.style.borderColor = th.card_border || "rgba(255,255,255,0.28)";
      phone.appendChild(aa);
      phone.appendChild(miniPill);
      card.appendChild(phone);
      card.appendChild(window.LL.createEl("div", "", th.name)).style.cssText = "font-weight:700; font-size:0.78rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;";
      card.addEventListener("click", async function () {
        await safePatchPage({
          theme_id: th.id,
          accent_color: "",
          text_color: "",
          button_style: "",
          card_bg_override: "",
          bg_color_override: "",
        }, "Tema uygulandı: " + th.name);
        state.dirtyOverrides = false;
      });
      grid.appendChild(card);
    });

    document.querySelectorAll("[data-header-opt]").forEach(function (btn) {
      btn.classList.toggle("selected", btn.getAttribute("data-header-opt") === (state.page.header_style || "classic"));
    });

    const fpTitle = document.getElementById("fp-title");
    const fpSlug = document.getElementById("fp-slug");
    const fpBio = document.getElementById("fp-bio");
    fpTitle.textContent = state.page.title;
    fpTitle.style.fontFamily = t.font_heading || "inherit";
    fpSlug.textContent = "@" + state.page.slug;
    fpSlug.style.fontFamily = t.font_body || "inherit";
    fpBio.textContent = state.page.bio || "Seçtiğiniz font eşleşmesi profil başlığına ve tüm bloklara uygulanır.";
    fpBio.style.fontFamily = t.font_body || "inherit";

    const fpGrid = document.getElementById("font-pair-grid");
    fpGrid.innerHTML = "";
    fontPairings.forEach(function (pair) {
      const btn = window.LL.createEl("button", "option-select-card" + (activeFontId === pair.id ? " selected" : ""));
      btn.type = "button";
      const h = window.LL.createEl("strong", "", pair.name);
      h.style.fontFamily = pair.heading;
      h.style.display = "block";
      const d = window.LL.createEl("div", "", pair.desc);
      d.style.cssText = "font-size:0.76rem; color:var(--text-muted); margin-top:4px;";
      d.style.fontFamily = pair.body;
      btn.appendChild(h);
      btn.appendChild(d);
      btn.addEventListener("click", function () {
        patchPage({ font_pair: pair.id }, "Yazı tipi tüm sayfaya uygulandı: " + pair.name);
      });
      fpGrid.appendChild(btn);
    });

    document.getElementById("g-bg-url").value = state.page.custom_bg_url || "";
    syncStaticThumb("g-bg-url", "g-bg-url-thumb");
    document.getElementById("g-social-pos").value = state.page.social_position || "top";
    document.getElementById("g-social-style").value = state.page.social_style || "glass";
    const sSizeSel = document.getElementById("g-social-size");
    if (sSizeSel) sSizeSel.value = state.page.social_size || "md";
    document.querySelectorAll("[data-effect-opt]").forEach(function (btn) {
      btn.classList.toggle("selected", btn.getAttribute("data-effect-opt") === (state.page.bg_effect || "static"));
    });
    document.getElementById("ov-button-style").value = state.page.button_style || "";
    document.getElementById("ov-radius").value = state.page.button_radius || "rounded";
    document.querySelectorAll("[data-layout-opt]").forEach(function (btn) {
      const active = btn.getAttribute("data-layout-opt") === state.page.layout_mode;
      btn.classList.toggle("btn-primary", active);
      btn.classList.toggle("btn-outline", !active);
    });
    document.querySelectorAll("[data-footer-opt]").forEach(function (btn) {
      btn.classList.toggle("selected", btn.getAttribute("data-footer-opt") === (state.page.footer_style || "standard"));
    });
    document.getElementById("g-custom-css").value = state.page.custom_css || "";

    // Colors + Live WCAG Contrast Banner (< Renkler)
    const bgHex = resolveThemeBgHex(t);
    const txtHex = resolveHexOrFallback(t.text_color, "#F8FAFC");
    document.getElementById("ov-bg-color").value = bgHex;
    document.getElementById("ov-card-color").value = resolveHexOrFallback(state.page.card_bg_override || t.card_bg, "#10141C");
    document.getElementById("ov-text-color").value = txtHex;
    document.getElementById("ov-accent").value = resolveHexOrFallback(t.accent_color, "#D6FF00");

    const ratio = contrastRatio(bgHex, txtHex);
    const banner = document.getElementById("contrast-banner");
    const cTitle = document.getElementById("contrast-title");
    const cDesc = document.getElementById("contrast-desc");
    const fixBtn = document.getElementById("btn-fix-contrast");
    if (ratio < 4.5) {
      banner.className = "contrast-banner warn";
      cTitle.textContent = "Düşük kontrast algılandı (" + ratio.toFixed(1) + ":1)";
      cDesc.textContent = "Metin veya buton tonları arka plana karışıyor. Tek tıkla okunabilirliği artırın.";
      fixBtn.classList.remove("hidden");
    } else {
      banner.className = "contrast-banner good";
      cTitle.textContent = "Yüksek okunabilirlik (WCAG " + ratio.toFixed(1) + ":1)";
      cDesc.textContent = "Metin ve arka plan kontrastı tüm ekranlarda net okunuyor.";
      fixBtn.classList.add("hidden");
    }

    const chGrid = document.getElementById("color-harmony-grid");
    chGrid.innerHTML = "";
    colorHarmonies.forEach(function (hm) {
      const btn = window.LL.createEl("button", "option-select-card");
      btn.type = "button";
      btn.appendChild(window.LL.createEl("strong", "", hm.name)).style.fontSize = "0.88rem";
      const bar = window.LL.createEl("div", "harmony-bar");
      [hm.text, hm.accent, hm.card, hm.btn_text].forEach(function (c) {
        const seg = document.createElement("span");
        seg.style.background = c;
        bar.appendChild(seg);
      });
      btn.appendChild(bar);
      btn.appendChild(window.LL.createEl("div", "", hm.desc)).style.cssText = "font-size:0.74rem; color:var(--text-muted);";
      btn.addEventListener("click", function () {
        safePatchPage({ accent_color: hm.accent, text_color: hm.text, card_bg_override: hm.card }, hm.name + " uyumu uygulandı.");
      });
      chGrid.appendChild(btn);
    });
  }

  // Event bindings for Görünüm sub-views
  document.querySelectorAll("[data-theme-cat]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.themeCategory = btn.getAttribute("data-theme-cat");
      document.querySelectorAll("[data-theme-cat]").forEach(function (b) { b.classList.toggle("active", b === btn); });
      renderGorunumTab();
    });
  });

  document.getElementById("btn-shuffle-theme").addEventListener("click", function () {
    if (!state.themes.length) return;
    const pool = state.themes.filter(function (th) { return th.id !== state.page.theme_id; });
    const pick = pool[Math.floor(Math.random() * pool.length)] || state.themes[0];
    safePatchPage({ theme_id: pick.id, accent_color: "", text_color: "", button_style: "", card_bg_override: "", bg_color_override: "" }, "Rastgele tema: " + pick.name);
  });

  document.querySelectorAll("[data-header-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      safePatchPage({ header_style: btn.getAttribute("data-header-opt") }, "Üst kısım düzeni güncellendi.");
    });
  });

  document.getElementById("btn-save-bg-url").addEventListener("click", function () {
    safePatchPage({ custom_bg_url: document.getElementById("g-bg-url").value.trim() }, "Arka plan görseli güncellendi.");
  });
  document.getElementById("btn-clear-bg-url").addEventListener("click", function () {
    document.getElementById("g-bg-url").value = "";
    safePatchPage({ custom_bg_url: "" }, "Özel arka plan görseli kaldırıldı.");
  });

  document.getElementById("g-social-pos").addEventListener("change", function () {
    safePatchPage({ social_position: this.value }, "Sosyal medya konumu güncellendi.");
  });
  document.getElementById("g-social-style").addEventListener("change", function () {
    safePatchPage({ social_style: this.value }, "Yuvarlak ikon stili güncellendi.");
  });
  document.getElementById("g-social-size").addEventListener("change", function () {
    safePatchPage({ social_size: this.value }, "Yuvarlak ikon boyutu güncellendi.");
  });
  document.getElementById("btn-edit-social-items").addEventListener("click", function () {
    switchStudioTab("blocks");
  });

  document.querySelectorAll("[data-effect-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      safePatchPage({ bg_effect: btn.getAttribute("data-effect-opt") }, "Efekt uygulandı! Sağ önizlemede canlı izleyebilirsiniz.");
    });
  });

  document.getElementById("btn-save-buttons").addEventListener("click", function () {
    safePatchPage({
      button_style: document.getElementById("ov-button-style").value,
      button_radius: document.getElementById("ov-radius").value,
    }, "Buton stili güncellendi.");
    state.dirtyOverrides = false;
  });

  document.querySelectorAll("[data-layout-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      safePatchPage({ layout_mode: btn.getAttribute("data-layout-opt") }, "Kart düzeni güncellendi.");
    });
  });

  document.getElementById("btn-toggle-custom-colors").addEventListener("click", function () {
    const box = document.getElementById("custom-colors-panel");
    box.classList.remove("hidden");
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  document.getElementById("btn-fix-contrast").addEventListener("click", function () {
    const t = state.resolvedTheme || {};
    const bgHex = resolveThemeBgHex(t);
    const cLight = contrastRatio(bgHex, "#F8FAFC");
    const cDark = contrastRatio(bgHex, "#0F172A");
    const bestText = cLight >= cDark ? "#F8FAFC" : "#0F172A";
    const bestAccent = cLight >= cDark ? "#D6FF00" : "#1D4ED8";
    safePatchPage({ text_color: bestText, accent_color: bestAccent }, "Kontrast WCAG seviyesine göre düzeltildi!");
  });

  document.getElementById("btn-apply-style-overrides").addEventListener("click", function () {
    safePatchPage({
      bg_color_override: document.getElementById("ov-bg-color").value,
      card_bg_override: document.getElementById("ov-card-color").value,
      text_color: document.getElementById("ov-text-color").value,
      accent_color: document.getElementById("ov-accent").value,
    }, "Özel site renkleriniz uygulandı!");
    state.dirtyOverrides = false;
  });

  document.getElementById("btn-reset-custom-colors").addEventListener("click", function () {
    safePatchPage({
      bg_color_override: "",
      card_bg_override: "",
      text_color: "",
      accent_color: "",
    }, "Tema varsayılan renklerine dönüldü.");
    state.dirtyOverrides = false;
  });

  document.querySelectorAll("[data-footer-opt]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      safePatchPage({ footer_style: btn.getAttribute("data-footer-opt") }, "Alt bilgi güncellendi.");
    });
  });

  document.getElementById("btn-save-custom-css").addEventListener("click", function () {
    safePatchPage({ custom_css: document.getElementById("g-custom-css").value }, "Özel CSS kaydedildi.");
  });
  document.getElementById("btn-clear-custom-css").addEventListener("click", function () {
    safePatchPage({ custom_css: "" }, "Özel CSS temizlendi.");
  });

  document.getElementById("btn-reset-style-overrides").addEventListener("click", function () {
    safePatchPage({
      accent_color: "",
      text_color: "",
      button_style: "",
      button_radius: "rounded",
      card_bg_override: "",
      bg_color_override: "",
      font_pair: "modern",
      header_style: "classic",
      bg_effect: "static",
      footer_style: "standard",
      custom_css: "",
    }, "Şablon varsayılanlarına dönüldü.");
    state.dirtyOverrides = false;
  });

  // User Custom Theme Creator Modal (2 Choices: Bizim Stiller vs Kendi Görselini Ekle)
  const tcModal = document.getElementById("theme-creator-modal");
  const tcPanelPreset = document.getElementById("tc-panel-preset");
  const tcPanelPhoto = document.getElementById("tc-panel-photo");

  document.querySelectorAll("[data-tc-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.tcMode = btn.getAttribute("data-tc-mode");
      document.querySelectorAll("[data-tc-mode]").forEach(function (b) { b.classList.toggle("active", b === btn); });
      tcPanelPreset.classList.toggle("hidden", state.tcMode !== "preset");
      tcPanelPhoto.classList.toggle("hidden", state.tcMode !== "photo");
    });
  });

  document.getElementById("btn-open-theme-creator").addEventListener("click", function () { tcModal.classList.remove("hidden"); });
  document.getElementById("tc-close").addEventListener("click", function () { tcModal.classList.add("hidden"); });
  bindSafeBackdropClose(tcModal, function () { tcModal.classList.add("hidden"); });
  bindSafeBackdropClose(document.getElementById("gallery-modal"), function () { document.getElementById("gallery-modal").classList.add("hidden"); });
  document.addEventListener("click", function (e) {
    if (state.selectedBlockIds.size > 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      if (!e.target.closest(".block-acc-card") && !e.target.closest("#bulk-move-bar")) {
        state.selectedBlockIds.clear();
        state.lastSelectedBlockId = null;
        renderAccordionBlocks();
      }
    }
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (state.selectedBlockIds.size > 0) {
        state.selectedBlockIds.clear();
        state.lastSelectedBlockId = null;
        renderAccordionBlocks();
      }
      tcModal.classList.add("hidden");
      document.getElementById("gallery-modal").classList.add("hidden");
      drawer.classList.add("hidden");
      closeBlockComposer();
      if (unsavedExitModal) unsavedExitModal.classList.add("hidden");
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
      const tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (state.deletedStack.length > 0) {
        e.preventDefault();
        undoLastDelete();
      }
    }
  });
  document.getElementById("theme-creator-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    try {
      const isPhoto = state.tcMode === "photo";
      const bgImgUrl = document.getElementById("tc-bg-image").value.trim();
      if (isPhoto && !bgImgUrl) {
        window.LL.showToast("Lütfen bir arka plan görseli seçin veya yükleyin.", "error");
        return;
      }
      const created = await window.LL.apiJson(
        "/api/themes/custom",
        {
          method: "POST",
          body: JSON.stringify({
            name: document.getElementById("tc-name").value.trim(),
            bg_type: isPhoto ? "photo" : document.getElementById("tc-bg-type").value,
            bg_image_url: isPhoto ? bgImgUrl : "",
            button_style: document.getElementById("tc-btn-style").value,
            bg_primary: document.getElementById("tc-bg1").value,
            bg_secondary: document.getElementById("tc-bg2").value,
            accent_color: document.getElementById("tc-accent").value,
            text_color: document.getElementById("tc-text").value,
          }),
        },
        csrf
      );
      await window.LL.apiJson(
        "/api/pages/" + pageId,
        { method: "PATCH", body: JSON.stringify({ theme_id: created.theme.id, accent_color: "", text_color: "", button_style: "", card_bg_override: "", bg_color_override: "", custom_bg_url: "" }) },
        csrf
      );
      tcModal.classList.add("hidden");
      document.getElementById("theme-creator-form").reset();
      await loadStudio(true);
      markDirty();
      window.LL.showToast("Özel temanız eklendi ve uygulandı!", "success");
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  // -------------------------------------------------------------------------
  // Settings, Media Clear/Reset & Analytics
  // -------------------------------------------------------------------------
  function renderSettingsTab() {
    document.getElementById("bs-slug").value = state.page.slug || "";
    document.getElementById("bs-title").value = state.page.title || "";
    document.getElementById("bs-bio").value = state.page.bio || "";
    document.getElementById("bs-avatar").value = state.page.avatar_url || "";
    document.getElementById("bs-cover").value = state.page.cover_url || "";
    document.getElementById("bs-custom-bg").value = state.page.custom_bg_url || "";
    document.getElementById("bs-published").checked = Boolean(state.page.is_published);
    syncStaticThumb("bs-avatar", "bs-avatar-thumb");
    syncStaticThumb("bs-cover", "bs-cover-thumb");
    syncStaticThumb("bs-custom-bg", "bs-custom-bg-thumb");
    syncStaticThumb("tc-bg-image", "tc-bg-image-thumb");
  }

  function refreshThumbForId(id) {
    if (id === "bs-avatar") syncStaticThumb("bs-avatar", "bs-avatar-thumb");
    if (id === "bs-cover") syncStaticThumb("bs-cover", "bs-cover-thumb");
    if (id === "bs-custom-bg") {
      const gBg = document.getElementById("g-bg-url");
      const bsBg = document.getElementById("bs-custom-bg");
      if (gBg && bsBg && gBg.value !== bsBg.value) gBg.value = bsBg.value;
      syncStaticThumb("bs-custom-bg", "bs-custom-bg-thumb");
      syncStaticThumb("g-bg-url", "g-bg-url-thumb");
    }
    if (id === "g-bg-url") {
      const gBg = document.getElementById("g-bg-url");
      const bsBg = document.getElementById("bs-custom-bg");
      if (gBg && bsBg && bsBg.value !== gBg.value) bsBg.value = gBg.value;
      syncStaticThumb("g-bg-url", "g-bg-url-thumb");
      syncStaticThumb("bs-custom-bg", "bs-custom-bg-thumb");
    }
    if (id === "tc-bg-image") syncStaticThumb("tc-bg-image", "tc-bg-image-thumb");
  }

  ["bs-avatar", "bs-cover", "bs-custom-bg", "g-bg-url", "tc-bg-image"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", function () { refreshThumbForId(id); markDirty(); });
  });

  ["builder-settings-form", "g-custom-css"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", markDirty);
  });

  function hexToRgbaSafe(hex, alpha) {
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return String(hex || "");
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  ["ov-bg-color", "ov-card-color", "ov-text-color", "ov-accent", "ov-button-style", "ov-radius"].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) {
      ["input", "change"].forEach(function (ev) {
        el.addEventListener(ev, function () {
          state.dirtyOverrides = true;
          state.resolvedTheme = state.resolvedTheme || {};
          if (id === "ov-bg-color") state.resolvedTheme.bg_css = "linear-gradient(180deg, " + el.value + " 0%, " + el.value + " 100%)";
          if (id === "ov-card-color") state.resolvedTheme.card_bg = el.value;
          if (id === "ov-text-color") {
            state.resolvedTheme.text_color = el.value;
            state.resolvedTheme.muted_color = hexToRgbaSafe(el.value, 0.84);
          }
          if (id === "ov-accent") {
            state.resolvedTheme.accent_color = el.value;
            state.resolvedTheme.button_bg = el.value;
            state.resolvedTheme.button_border = el.value;
          }
          if (id === "ov-button-style" && el.value) state.resolvedTheme.button_style = el.value;
          if (id === "ov-radius") {
            const radMap = { rounded: "18px", pill: "999px", sharp: "8px" };
            state.resolvedTheme.button_radius_css = radMap[el.value] || "18px";
          }
          renderPreview();
          markDirty();
        });
      });
    }
  });

  document.getElementById("builder-settings-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    try {
      await patchPage({
        slug: document.getElementById("bs-slug").value.trim(),
        title: document.getElementById("bs-title").value.trim(),
        bio: document.getElementById("bs-bio").value.trim(),
        avatar_url: document.getElementById("bs-avatar").value.trim(),
        cover_url: document.getElementById("bs-cover").value.trim(),
        custom_bg_url: document.getElementById("bs-custom-bg").value.trim(),
        is_published: document.getElementById("bs-published").checked,
      }, "Profil ayarları kaydedildi.");
      if (state.baselineSnapshot && state.page) {
        state.baselineSnapshot.page = JSON.parse(JSON.stringify(state.page));
      }
      clearDirty();
    } catch (err) {
      window.LL.showToast(err.message, "error");
    }
  });

  document.querySelectorAll("[data-clear-input]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const id = btn.getAttribute("data-clear-input");
      const inp = document.getElementById(id);
      if (inp) {
        inp.value = "";
        refreshThumbForId(id);
        markDirty();
        window.LL.showToast("Görsel kaldırıldı. Kaydet butonuna basarak onaylayın.", "info");
      }
    });
  });

  document.querySelectorAll("[data-reset-avatar]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const id = btn.getAttribute("data-reset-avatar");
      const inp = document.getElementById(id);
      if (inp) {
        inp.value = "/static/assets/images/avatar-selin.jpg";
        refreshThumbForId(id);
        markDirty();
        window.LL.showToast("Varsayılan avatar seçildi. Kaydet butonuna basın.", "info");
      }
    });
  });

  async function uploadToInput(fileInput, targetInputId) {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    try {
      const up = await uploadOptimizedMedia(file);
      document.getElementById(targetInputId).value = up.url;
      refreshThumbForId(targetInputId);
      markDirty();
      const msg = up.wasOptimized && window.LL.formatBytes
        ? "Görsel optimize edildi (" + window.LL.formatBytes(up.originalSize) + " → " + window.LL.formatBytes(up.finalSize) + ")! Kaydet/Uygula butonuna basın."
        : "Görsel yüklendi! Kaydet/Uygula butonuna basın.";
      window.LL.showToast(msg, "success");
    } catch (err) {
      window.LL.showToast(err.message, "error");
    } finally {
      fileInput.value = "";
    }
  }
  document.getElementById("up-avatar").addEventListener("change", function () { uploadToInput(this, "bs-avatar"); });
  document.getElementById("up-cover").addEventListener("change", function () { uploadToInput(this, "bs-cover"); });
  document.getElementById("up-custom-bg").addEventListener("change", function () { uploadToInput(this, "bs-custom-bg"); });
  document.getElementById("g-up-bg").addEventListener("change", function () { uploadToInput(this, "g-bg-url"); });
  document.getElementById("up-tc-bg").addEventListener("change", function () { uploadToInput(this, "tc-bg-image"); });

  const galleryModal = document.getElementById("gallery-modal");
  const galleryGrid = document.getElementById("gallery-grid");
  async function openGalleryForInput(targetInputEl, onPicked) {
    const res = await window.LL.apiJson("/api/media/gallery");
    galleryGrid.innerHTML = "";
    (res.items || []).forEach(function (it) {
      const btn = window.LL.createEl("button", "gallery-thumb");
      btn.type = "button";
      const img = document.createElement("img");
      img.src = it.url;
      img.alt = it.label;
      btn.appendChild(img);
      btn.appendChild(window.LL.createEl("span", "", it.label));
      btn.addEventListener("click", function () {
        targetInputEl.value = it.url;
        if (typeof onPicked === "function") onPicked();
        galleryModal.classList.add("hidden");
        window.LL.showToast("Görsel seçildi.", "success");
      });
      galleryGrid.appendChild(btn);
    });
    galleryModal.classList.remove("hidden");
  }
  document.querySelectorAll("[data-pick-gallery]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const id = btn.getAttribute("data-pick-gallery");
      const input = document.getElementById(id);
      if (input) openGalleryForInput(input, function () { refreshThumbForId(id); markDirty(); });
    });
  });
  document.getElementById("gm-close").addEventListener("click", function () { galleryModal.classList.add("hidden"); });

  function renderAnalyticsTab() {
    document.getElementById("bs-stat-views").textContent = String(state.analytics.views || 0);
    document.getElementById("bs-stat-clicks").textContent = String(state.analytics.clicks || 0);
    document.getElementById("bs-stat-ctr").textContent = String(state.analytics.ctr || 0) + "%";
    document.getElementById("bs-qr-img").src = "/@" + encodeURIComponent(state.page.slug) + "/qr.svg?t=" + Date.now();
    document.getElementById("bs-qr-dl").href = "/@" + encodeURIComponent(state.page.slug) + "/qr.svg?download=1";

    // Render 7-Day Views & Clicks Bar Chart
    const chartEl = document.getElementById("bs-analytics-chart");
    if (chartEl) {
      chartEl.innerHTML = "";
      const head = document.createElement("div");
      head.style.cssText = "display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;";
      head.appendChild(window.LL.createEl("strong", "", "Son 7 Günlük Canlı Etkileşim")).style.fontSize = "0.86rem";
      const legend = document.createElement("div");
      legend.style.cssText = "display:flex; gap:10px; font-size:0.74rem; color:var(--text-muted);";
      legend.appendChild(window.LL.createEl("span", "", "■ Görüntülenme")).style.color = "#38BDF8";
      legend.appendChild(window.LL.createEl("span", "", "■ Tıklama")).style.color = "var(--lime)";
      head.appendChild(legend);
      chartEl.appendChild(head);

      const trend = state.analytics.trend || [];
      const maxDay = Math.max.apply(null, trend.map(function (d) { return Math.max(d.views || 0, d.clicks || 0); }).concat([1]));
      const barsWrap = window.LL.createEl("div", "analytics-trend-bars");
      trend.forEach(function (d) {
        const col = window.LL.createEl("div", "analytics-day-col");
        const pair = window.LL.createEl("div", "analytics-bar-pair");
        const vBar = window.LL.createEl("div", "analytics-bar-view");
        vBar.style.height = Math.max(6, Math.round(((d.views || 0) / maxDay) * 76)) + "px";
        vBar.title = (d.label || d.day) + " Görüntülenme: " + (d.views || 0);
        const cBar = window.LL.createEl("div", "analytics-bar-click");
        cBar.style.height = Math.max(6, Math.round(((d.clicks || 0) / maxDay) * 76)) + "px";
        cBar.title = (d.label || d.day) + " Tıklama: " + (d.clicks || 0);
        pair.appendChild(vBar);
        pair.appendChild(cBar);
        col.appendChild(pair);
        col.appendChild(window.LL.createEl("span", "", d.label || String(d.day).slice(5))).style.cssText = "font-size:0.7rem; color:var(--text-muted);";
        barsWrap.appendChild(col);
      });
      chartEl.appendChild(barsWrap);
    }

    const list = document.getElementById("bs-analytics-list");
    list.innerHTML = "";
    const scClicks = state.analytics.social_clicks || 0;
    const maxClicks = Math.max.apply(null, state.blocks.map(function (b) { return b.clicks_count || 0; }).concat([scClicks, 1]));

    const srRow = window.LL.createEl("div", "analytics-block-row");
    const srTop = document.createElement("div");
    srTop.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px;";
    srTop.appendChild(window.LL.createEl("span", "", "Üst / Alt Yuvarlak Sosyal İkonlar")).style.fontWeight = "600";
    srTop.appendChild(window.LL.createEl("span", "badge badge-lime", scClicks + " tıklama"));
    const srTrack = window.LL.createEl("div", "analytics-block-track");
    const srFill = window.LL.createEl("div", "analytics-block-fill");
    srFill.style.width = (scClicks > 0 ? Math.max(6, Math.round((scClicks / maxClicks) * 100)) : 2) + "%";
    srTrack.appendChild(srFill);
    srRow.appendChild(srTop);
    srRow.appendChild(srTrack);
    list.appendChild(srRow);

    state.blocks.forEach(function (b) {
      const row = window.LL.createEl("div", "analytics-block-row");
      const top = document.createElement("div");
      top.style.cssText = "display:flex; justify-content:space-between; align-items:center; gap:8px;";
      top.appendChild(window.LL.createEl("span", "", b.title)).style.fontWeight = "600";
      top.appendChild(window.LL.createEl("span", "badge badge-lime", (b.clicks_count || 0) + " tıklama"));
      const track = window.LL.createEl("div", "analytics-block-track");
      const fill = window.LL.createEl("div", "analytics-block-fill");
      fill.style.width = (b.clicks_count > 0 ? Math.max(6, Math.round((b.clicks_count / maxClicks) * 100)) : 2) + "%";
      track.appendChild(fill);
      row.appendChild(top);
      row.appendChild(track);
      list.appendChild(row);
    });
  }

  document.getElementById("btn-refresh-analytics").addEventListener("click", function () {
    refreshAnalytics(true);
  });

  // -------------------------------------------------------------------------
  // Live Right Mobile Preview Renderer (Real Logos + Block Banners + Fonts + Effects + Zero Click Badges)
  // -------------------------------------------------------------------------
  function buildSocialBarEl(posClass) {
    const list = state.page.social_icons || [];
    if (!list.length) return null;
    const nav = window.LL.createEl("div", "bio-social-bar" + (posClass ? " " + posClass : ""));
    list.forEach(function (sc) {
      const meta = platforms[sc.platform] || platforms.web || { label: sc.platform, logo: "/static/assets/logos/web.png" };
      const a = window.LL.createEl("span", "bio-social-circle");
      a.title = meta.label;
      const img = document.createElement("img");
      img.src = meta.logo || "/static/assets/logos/web.png";
      img.alt = meta.label;
      img.width = 22;
      img.height = 22;
      a.appendChild(img);
      nav.appendChild(a);
    });
    return nav;
  }

  function wrapCardWithBanner(cardEl, innerEl, bannerUrl, altText) {
    if (!bannerUrl) {
      cardEl.appendChild(innerEl);
      return cardEl;
    }
    cardEl.classList.add("bio-card-has-banner");
    const bImg = document.createElement("img");
    bImg.className = "bio-card-banner";
    bImg.src = bannerUrl;
    bImg.alt = altText || "Banner";
    cardEl.appendChild(bImg);
    innerEl.className = "bio-card-banner-inner";
    cardEl.appendChild(innerEl);
    return cardEl;
  }

  function renderPreview() {
    if (Array.isArray(state.previewTimers)) {
      state.previewTimers.forEach(function (tid) { clearInterval(tid); });
    }
    state.previewTimers = [];

    const t = state.resolvedTheme || {};
    previewStage.style.setProperty("--bio-bg", t.bg_css || "#07090c");
    previewStage.style.setProperty("--bio-bg-size", t.bg_size || "auto");
    previewStage.style.setProperty("--bio-fade-color", t.fade_color || "#07090c");
    previewStage.style.setProperty("--bio-card", t.card_bg || "rgba(16,20,28,0.9)");
    previewStage.style.setProperty("--bio-border", t.card_border || "rgba(214,255,0,0.28)");
    previewStage.style.setProperty("--bio-text", t.text_color || "#F8FAFC");
    previewStage.style.setProperty("--bio-muted", t.muted_color || "#CBD5E1");
    previewStage.style.setProperty("--bio-accent", t.accent_color || "#D6FF00");
    previewStage.style.setProperty("--bio-btn-bg", t.button_bg || "#D6FF00");
    previewStage.style.setProperty("--bio-btn-text", t.button_text || "#07090C");
    previewStage.style.setProperty("--bio-btn-border", t.button_border || "#D6FF00");
    previewStage.style.setProperty("--bio-radius", t.button_radius_css || "18px");
    previewStage.style.setProperty("--bio-font-heading", t.font_heading || "var(--font-sans)");
    previewStage.style.setProperty("--bio-font-body", t.font_body || "var(--font-sans)");
    previewStage.setAttribute("data-bio-effect", t.bg_effect || "static");
    previewStage.className =
      "builder-phone-screen bio-stage btn-style-" + (t.button_style || "solid") +
      " bio-header-" + (t.header_style || "classic") +
      " bio-effect-" + (t.bg_effect || "static") +
      " social-style-" + (t.social_style || "glass") +
      " social-size-" + (t.social_size || "md");

    if (window.LLBioEffects) {
      window.LLBioEffects.mount(previewStage, t.bg_effect || "static");
    }

    let customStyleTag = document.getElementById("builder-preview-custom-css");
    if (!customStyleTag) {
      customStyleTag = document.createElement("style");
      customStyleTag.id = "builder-preview-custom-css";
      document.head.appendChild(customStyleTag);
    }
    const rawCustomCss = (t.custom_css || (state.page && state.page.custom_css) || "").replace(/<\/style/gi, "");
    customStyleTag.textContent = rawCustomCss ? ("#builder-preview-stage {\n" + rawCustomCss + "\n}") : "";

    previewContent.innerHTML = "";
    if (state.page.cover_url && t.header_style !== "minimal") {
      const cov = window.LL.createEl("div", "bio-cover");
      const img = document.createElement("img");
      img.src = state.page.cover_url;
      img.alt = state.page.title;
      cov.appendChild(img);
      previewContent.appendChild(cov);
    }

    const hero = window.LL.createEl("div", "bio-hero");
    const av = document.createElement("img");
    av.className = "bio-avatar";
    av.src = state.page.avatar_url || "/static/assets/images/avatar-selin.jpg";
    av.alt = state.page.title;
    hero.appendChild(av);
    hero.appendChild(window.LL.createEl("div", "bio-handle", "@" + state.page.slug));
    hero.appendChild(window.LL.createEl("h3", "bio-title", state.page.title));
    if (state.page.bio) hero.appendChild(window.LL.createEl("p", "bio-desc", state.page.bio));
    previewContent.appendChild(hero);

    if ((t.social_position || "top") === "top") {
      const topBar = buildSocialBarEl("");
      if (topBar) previewContent.appendChild(topBar);
    }

    const blocksWrap = window.LL.createEl("div", "bio-blocks layout-" + state.page.layout_mode);
    state.blocks.filter(function (b) { return b.is_active; }).forEach(function (b) {
      const wrap = window.LL.createEl("div", "bio-block" + (b.size === "half" ? " size-half" : ""));
      const cfg = b.config || {};

      if (b.block_type === "header") {
        const hasCfg = Boolean(cfg && cfg.heading_size);
        const hSize = ["sm", "md", "lg", "xl"].includes(cfg.heading_size) ? cfg.heading_size : "sm";
        const align = ["left", "center", "right"].includes(cfg.align) ? cfg.align : (hasCfg ? "center" : "left");
        const tone = ["text", "accent"].includes(cfg.tone) ? cfg.tone : (hasCfg ? "text" : "accent");
        const upper = hasCfg ? Boolean(cfg.uppercase) : true;
        const hBox = window.LL.createEl(
          "div",
          "bio-section-header bio-head-align-" + align + " bio-head-size-" + hSize + " bio-head-tone-" + tone + (upper ? " bio-head-upper" : "")
        );
        hBox.appendChild(window.LL.createEl("div", "bio-section-header-title", b.title));
        if (b.subtitle) hBox.appendChild(window.LL.createEl("div", "bio-section-header-sub", b.subtitle));
        wrap.appendChild(hBox);
      } else if (b.block_type === "divider") {
        const dStyle = cfg.line_style || "solid";
        const dThick = cfg.thickness || 2;
        const dCol = cfg.color || "";
        const cleanDivTitle = (b.title || "").trim();
        const showTitle = Boolean(cleanDivTitle && !["ayırıcı", "divider", "çizgi"].includes(cleanDivTitle.toLowerCase()));
        const contClass = !showTitle && !["diamond", "split", "none"].includes(dStyle) ? " bio-divider-continuous" : "";
        const divEl = window.LL.createEl("div", "bio-divider bio-divider-" + dStyle + contClass);
        divEl.style.setProperty("--div-thick", dThick + "px");
        if (dCol) divEl.style.setProperty("--div-color", dCol);
        if (dStyle !== "none" && showTitle) {
          divEl.appendChild(window.LL.createEl("span", "", cleanDivTitle));
        } else if (dStyle === "diamond") {
          divEl.appendChild(window.LL.createEl("span", "bio-divider-diamond-mark", ""));
        }
        wrap.appendChild(divEl);
      } else if (b.block_type === "text") {
        const align = ["left", "center", "right"].includes(cfg.align) ? cfg.align : "center";
        const textSize = ["sm", "md", "lg"].includes(cfg.text_size) ? cfg.text_size : "md";
        const card = window.LL.createEl("div", "bio-card bio-text-card bio-text-align-" + align + " bio-text-size-" + textSize);
        const inner = window.LL.createEl("div", "bio-text-inner");
        if (b.title) inner.appendChild(window.LL.createEl("div", "bio-text-title", b.title));
        if (b.subtitle) inner.appendChild(window.LL.createEl("div", "bio-text-body", b.subtitle));
        wrapCardWithBanner(card, inner, cfg.banner_url, b.title || "Açıklama");
        if (cfg.banner_url) inner.className = "bio-text-inner";
        wrap.appendChild(card);
      } else if (b.block_type === "social_row") {
        const rowWrap = window.LL.createEl("div", "bio-social-row-block social-style-" + (cfg.style || "glass") + " social-size-" + (cfg.size || "md"));
        const cleanSrTitle = (b.title || "").trim();
        if (cleanSrTitle && !["yuvarlak sosyal ikonlar", "sosyal ikonlar", "hızlı iletişim & sosyal ağlar", "ayırıcı"].includes(cleanSrTitle.toLowerCase())) {
          rowWrap.appendChild(window.LL.createEl("div", "bio-social-row-title", cleanSrTitle));
        }
        const bar = window.LL.createEl("div", "bio-social-bar bio-social-bar-inline");
        (cfg.items || []).forEach(function (sc) {
          const meta = platforms[sc.platform] || platforms.web || { label: sc.platform, logo: "/static/assets/logos/web.png" };
          const a = window.LL.createEl("span", "bio-social-circle");
          a.title = meta.label;
          const img = document.createElement("img");
          img.src = meta.logo;
          img.alt = meta.label;
          img.width = 22;
          img.height = 22;
          a.appendChild(img);
          bar.appendChild(a);
        });
        rowWrap.appendChild(bar);
        wrap.appendChild(rowWrap);
      } else if (b.block_type === "logo") {
        const lSize = ["sm", "md", "lg"].includes(cfg.logo_size) ? cfg.logo_size : "md";
        const lShape = cfg.logo_shape === "rounded" ? "rounded" : "circle";
        const lFit = cfg.logo_fit === "contain" ? "contain" : "cover";
        const tSize = ["sm", "md", "lg", "xl"].includes(cfg.title_size) ? cfg.title_size : "md";
        const lWrap = window.LL.createEl("div", "bio-logo-block");
        const av = window.LL.createEl("span", "bio-logo-avatar bio-logo-" + lSize + " bio-logo-shape-" + lShape + " bio-logo-fit-" + lFit);
        const img = document.createElement("img");
        img.src = cfg.image_url || "/static/assets/brand/favicon.png";
        img.alt = b.title || "Logo";
        av.appendChild(img);
        lWrap.appendChild(av);
        if (b.title) lWrap.appendChild(window.LL.createEl("span", "bio-logo-title bio-logo-title-" + tSize, b.title));
        if (b.subtitle) lWrap.appendChild(window.LL.createEl("span", "bio-logo-sub", b.subtitle));
        wrap.appendChild(lWrap);
      } else if (b.block_type === "social" || b.block_type === "commerce") {
        const metaObj = b.block_type === "social" ? (platforms[cfg.platform] || platforms.web) : (commerce[cfg.store] || commerce.trendyol);
        if (b.block_type === "social" && cfg.platform === "instagram" && (cfg.ig_preview_mode === "embed" || (cfg.ig_preview_mode === "image" && cfg.ig_image_url))) {
          const card = window.LL.createEl("div", "bio-card bio-ig-showcase-card");
          if (cfg.ig_preview_mode === "image" && cfg.ig_image_url) {
            const pImg = document.createElement("img");
            pImg.className = "bio-ig-photo";
            pImg.src = cfg.ig_image_url;
            pImg.alt = b.title || "Instagram";
            card.appendChild(pImg);
          } else {
            const emb = window.LL.createEl("div", "bio-ig-embed-wrap");
            emb.style.cssText = "padding:18px; text-align:center; background:#f8fafc; color:#0f172a; font-size:0.8rem; font-weight:600;";
            emb.textContent = "Instagram Gönderi / Reel Önizleme";
            card.appendChild(emb);
          }
          const bar = window.LL.createEl("div", "bio-ig-link-bar");
          if (!cfg.hide_icon) {
            const box = window.LL.createEl("span", "bio-icon-box");
            const img = document.createElement("img");
            img.className = "bio-logo-img";
            img.src = cfg.custom_icon || (metaObj && metaObj.logo) || "/static/assets/logos/instagram.png";
            img.alt = "Instagram";
            box.appendChild(img);
            bar.appendChild(box);
          }
          const body = window.LL.createEl("div", "bio-card-body");
          body.appendChild(window.LL.createEl("div", "bio-card-title", b.title || "Instagram"));
          bar.appendChild(body);
          bar.appendChild(window.LL.createEl("span", "bio-badge-pill", "↗"));
          card.appendChild(bar);
          wrap.appendChild(card);
        } else {
          const card = window.LL.createEl("div", "bio-card");
          const inner = window.LL.createEl("div", "bio-card-row-flat");
          if (!cfg.hide_icon) {
            const box = window.LL.createEl("span", "bio-icon-box");
            const img = document.createElement("img");
            img.className = "bio-logo-img";
            img.src = cfg.custom_icon || (metaObj && metaObj.logo) || "/static/assets/logos/web.png";
            img.alt = (metaObj && metaObj.label) || b.title;
            box.appendChild(img);
            inner.appendChild(box);
          }
          const body = window.LL.createEl("div", "bio-card-body");
          body.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
          if (b.subtitle) body.appendChild(window.LL.createEl("div", "bio-card-sub", b.subtitle));
          inner.appendChild(body);
          wrapCardWithBanner(card, inner, cfg.banner_url, b.title);
          wrap.appendChild(card);
        }
      } else if (b.block_type === "button") {
        const card = window.LL.createEl("div", "bio-card" + (cfg.highlight ? " bio-card-highlight" : ""));
        const inner = window.LL.createEl("div", "bio-card-row-flat");
        if (cfg.custom_icon && !cfg.hide_icon) {
          const box = window.LL.createEl("span", "bio-icon-box");
          const img = document.createElement("img");
          img.className = "bio-logo-img";
          img.src = cfg.custom_icon;
          img.alt = b.title;
          box.appendChild(img);
          inner.appendChild(box);
        }
        const body = window.LL.createEl("div", "bio-card-body");
        body.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
        const cleanBtnSub = b.subtitle && b.subtitle !== "Beni yakından tanıyın" ? b.subtitle : "";
        if (cleanBtnSub) body.appendChild(window.LL.createEl("div", "bio-card-sub", cleanBtnSub));
        inner.appendChild(body);
        if (cfg.badge) inner.appendChild(window.LL.createEl("span", "bio-badge-pill", cfg.badge));
        wrapCardWithBanner(card, inner, cfg.banner_url, b.title);
        wrap.appendChild(card);
      } else if (b.block_type === "image_card") {
        const card = window.LL.createEl("div", "bio-card bio-image-card");
        const img = document.createElement("img");
        img.src = cfg.image_url || "/static/assets/images/card-design.jpg";
        img.alt = b.title;
        const meta = window.LL.createEl("div", "bio-image-meta");
        const body = window.LL.createEl("div", "bio-card-body");
        body.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
        if (b.subtitle) body.appendChild(window.LL.createEl("div", "bio-card-sub", b.subtitle));
        meta.appendChild(body);
        meta.appendChild(window.LL.createEl("span", "bio-badge-pill", cfg.cta || "İncele"));
        card.appendChild(img);
        card.appendChild(meta);
        wrap.appendChild(card);
      } else if (b.block_type === "video" || b.block_type === "map") {
        const card = window.LL.createEl("div", "bio-card bio-embed-card" + (cfg.banner_url ? " bio-card-has-banner" : ""));
        if (cfg.banner_url) {
          const bImg = document.createElement("img");
          bImg.className = "bio-card-banner";
          bImg.src = cfg.banner_url;
          bImg.alt = b.title;
          card.appendChild(bImg);
        }
        const inner = document.createElement("div");
        if (cfg.banner_url) inner.className = "bio-embed-banner-inner";
        inner.style.cssText = "display:flex; flex-direction:column; gap:10px; width:100%;";
        const locs = Array.isArray(cfg.locations) ? cfg.locations : [];
        const head = window.LL.createEl("div", "bio-embed-head");
        head.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
        head.appendChild(
          window.LL.createEl(
            "span",
            "bio-badge-pill",
            b.block_type === "video" ? "Video" : (locs.length > 1 ? ("Haritada Aç ▾ (" + locs.length + ")") : "Haritada Aç ↗")
          )
        );
        inner.appendChild(head);
        if (b.block_type === "map" && locs.length > 0 && window.LLMap) {
          const mapDiv = window.LL.createEl("div", "ll-leaflet-map");
          inner.appendChild(mapDiv);
          let pillsWrap = null;
          if (locs.length > 1) {
            pillsWrap = window.LL.createEl("div", "bio-map-pills");
            locs.forEach(function (loc, lIdx) {
              const pBtn = window.LL.createEl("button", "bio-map-pill" + (lIdx === 0 ? " active" : ""));
              pBtn.type = "button";
              pBtn.setAttribute("data-pin-idx", String(lIdx));
              const dot = window.LL.createEl("span", "bio-map-dot");
              dot.style.background = loc.color || "#EF4444";
              pBtn.appendChild(dot);
              pBtn.appendChild(document.createTextNode(loc.name || "Mağaza"));
              pillsWrap.appendChild(pBtn);
            });
            inner.appendChild(pillsWrap);
          }
          card.appendChild(inner);
          setTimeout(function () {
            window.LLMap.mount(mapDiv, locs, pillsWrap);
          }, 0);
        } else {
          const fw = window.LL.createEl("div", "bio-embed-frame-wrap");
          const ifr = document.createElement("iframe");
          ifr.src = cfg.embed_url || "";
          ifr.title = b.title;
          ifr.setAttribute("allowfullscreen", "");
          ifr.setAttribute("referrerpolicy", b.block_type === "video" ? "strict-origin-when-cross-origin" : "no-referrer-when-downgrade");
          if (b.block_type === "video") {
            ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
          }
          fw.appendChild(ifr);
          inner.appendChild(fw);
          card.appendChild(inner);
        }
        wrap.appendChild(card);
      } else if (b.block_type === "gallery") {
        const gImgs = Array.isArray(cfg.images) ? cfg.images.slice(0, 4) : [];
        const gNav = cfg.nav_style || "top_right";
        const gAuto = Number(cfg.autoplay_sec || 0);
        const card = window.LL.createEl("div", "bio-card bio-gallery-card");
        const head = window.LL.createEl("div", "bio-gallery-head");
        const headText = document.createElement("div");
        headText.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
        if (b.subtitle) headText.appendChild(window.LL.createEl("div", "bio-card-sub", b.subtitle));
        head.appendChild(headText);
        card.appendChild(head);

        if (cfg.layout === "grid2x2") {
          const grid2 = window.LL.createEl("div", "bio-gallery-grid2");
          gImgs.forEach(function (it) {
            const tile = window.LL.createEl("div", "bio-gallery-tile");
            const im = document.createElement("img");
            im.src = it.url;
            im.alt = it.caption || b.title;
            tile.appendChild(im);
            if (it.caption) tile.appendChild(window.LL.createEl("div", "bio-gallery-caption", it.caption));
            grid2.appendChild(tile);
          });
          card.appendChild(grid2);
        } else {
          const carWrap = window.LL.createEl("div", "bio-gallery-carousel-wrap");
          const track = window.LL.createEl("div", "bio-gallery-track");
          const slideEls = [];
          gImgs.forEach(function (it) {
            const slide = window.LL.createEl("div", "bio-gallery-slide");
            const im = document.createElement("img");
            im.src = it.url;
            im.alt = it.caption || b.title;
            slide.appendChild(im);
            if (it.caption) slide.appendChild(window.LL.createEl("div", "bio-gallery-caption", it.caption));
            track.appendChild(slide);
            slideEls.push(slide);
          });
          carWrap.appendChild(track);
          card.appendChild(carWrap);

          if (gImgs.length > 1) {
            let activeSlideIdx = 0;
            const dotBtns = [];
            function previewGo(nIdx) {
              activeSlideIdx = ((nIdx % slideEls.length) + slideEls.length) % slideEls.length;
              dotBtns.forEach(function (d, i) { d.classList.toggle("active", i === activeSlideIdx); });
              const sl = slideEls[activeSlideIdx];
              if (sl) track.scrollTo({ left: sl.offsetLeft - track.offsetLeft, behavior: "smooth" });
            }

            if (gNav === "top_right") {
              const nav = window.LL.createEl("div", "bio-gallery-nav");
              const pBtn = window.LL.createEl("button", "bio-gallery-nav-btn", "‹");
              const nBtn = window.LL.createEl("button", "bio-gallery-nav-btn", "›");
              pBtn.type = nBtn.type = "button";
              pBtn.addEventListener("click", function () { previewGo(activeSlideIdx - 1); });
              nBtn.addEventListener("click", function () { previewGo(activeSlideIdx + 1); });
              nav.appendChild(pBtn);
              nav.appendChild(nBtn);
              head.appendChild(nav);
            } else if (gNav === "sides" || gNav === "sides_dots") {
              const sPrev = window.LL.createEl("button", "bio-gallery-side-btn bio-gallery-side-prev", "‹");
              const sNext = window.LL.createEl("button", "bio-gallery-side-btn bio-gallery-side-next", "›");
              sPrev.type = sNext.type = "button";
              sPrev.addEventListener("click", function () { previewGo(activeSlideIdx - 1); });
              sNext.addEventListener("click", function () { previewGo(activeSlideIdx + 1); });
              carWrap.insertBefore(sPrev, track);
              carWrap.appendChild(sNext);
            }

            if (gNav === "bottom" || gNav === "sides_dots") {
              const botBar = window.LL.createEl("div", "bio-gallery-bottom-bar");
              if (gNav === "bottom") {
                const bp = window.LL.createEl("button", "bio-gallery-nav-btn", "‹");
                bp.type = "button";
                bp.addEventListener("click", function () { previewGo(activeSlideIdx - 1); });
                botBar.appendChild(bp);
              }
              const dotsBox = window.LL.createEl("div", "bio-gallery-dots");
              gImgs.forEach(function (_, di) {
                const dot = window.LL.createEl("button", "bio-gallery-dot" + (di === 0 ? " active" : ""), "");
                dot.type = "button";
                dot.addEventListener("click", function () { previewGo(di); });
                dotsBox.appendChild(dot);
                dotBtns.push(dot);
              });
              botBar.appendChild(dotsBox);
              if (gNav === "bottom") {
                const bn = window.LL.createEl("button", "bio-gallery-nav-btn", "›");
                bn.type = "button";
                bn.addEventListener("click", function () { previewGo(activeSlideIdx + 1); });
                botBar.appendChild(bn);
              }
              card.appendChild(botBar);
            }

            if (gAuto > 0) {
              const tId = setInterval(function () { previewGo(activeSlideIdx + 1); }, gAuto * 1000);
              state.previewTimers.push(tId);
            }
          }
        }
        wrap.appendChild(card);
      } else if (b.block_type === "contact") {
        const card = window.LL.createEl("div", "bio-card bio-contact-card");
        if (cfg.banner_url) {
          card.classList.add("bio-card-has-banner");
          const bImg = document.createElement("img");
          bImg.className = "bio-card-banner";
          bImg.src = cfg.banner_url;
          bImg.alt = b.title;
          card.appendChild(bImg);
        }
        const box = document.createElement("div");
        if (cfg.banner_url) box.style.padding = "13px 16px";
        const cHead = window.LL.createEl("div", "bio-contact-head");
        const cBody = window.LL.createEl("div", "bio-card-body");
        cBody.appendChild(window.LL.createEl("div", "bio-card-title", b.title));
        if (b.subtitle) cBody.appendChild(window.LL.createEl("div", "bio-card-sub", b.subtitle));
        if (cfg.address) {
          const addrEl = window.LL.createEl("div", "bio-contact-addr");
          addrEl.appendChild(window.LL.svgIcon("pin", "ui-icon-sm"));
          addrEl.appendChild(document.createTextNode(cfg.address));
          cBody.appendChild(addrEl);
        }
        cHead.appendChild(cBody);
        box.appendChild(cHead);
        const acts = window.LL.createEl("div", "bio-contact-actions");
        acts.style.marginTop = "10px";
        if (cfg.phone) {
          const pBtn = window.LL.createEl("span", "bio-contact-btn bio-contact-primary");
          pBtn.appendChild(window.LL.svgIcon("phone", "ui-icon-sm"));
          pBtn.appendChild(document.createTextNode("Ara · " + cfg.phone));
          acts.appendChild(pBtn);
        }
        if (cfg.email) {
          const eBtn = window.LL.createEl("span", "bio-contact-btn");
          eBtn.appendChild(window.LL.svgIcon("mail", "ui-icon-sm"));
          eBtn.appendChild(document.createTextNode(cfg.email));
          acts.appendChild(eBtn);
        }
        if (cfg.whatsapp) {
          const waBtn = window.LL.createEl("span", "bio-contact-btn bio-contact-wa");
          const waImg = document.createElement("img");
          waImg.src = "/static/assets/logos/whatsapp.png";
          waImg.alt = "WhatsApp";
          waBtn.appendChild(waImg);
          waBtn.appendChild(document.createTextNode(" WhatsApp"));
          acts.appendChild(waBtn);
        }
        box.appendChild(acts);
        card.appendChild(box);
        wrap.appendChild(card);
      }

      blocksWrap.appendChild(wrap);
    });
    previewContent.appendChild(blocksWrap);

    if (t.social_position === "bottom") {
      const botBar = buildSocialBarEl("bio-social-bar-bottom");
      if (botBar) previewContent.appendChild(botBar);
    }

    const footerWrap = window.LL.createEl("div", "bio-footer");
    const footerLink = document.createElement("a");
    footerLink.href = "/";
    footerLink.textContent = (t.footer_style || "standard") === "minimal" ? "llinktr.com" : "llinktr.com ile oluşturuldu";
    footerWrap.appendChild(footerLink);
    previewContent.appendChild(footerWrap);
  }

  document.getElementById("builder-copy-link").addEventListener("click", async function () {
    const url = window.location.origin + "/@" + state.page.slug;
    try {
      await navigator.clipboard.writeText(url);
      window.LL.showToast("Kopyalandı: " + url, "success");
    } catch (_err) {
      window.LL.showToast(url);
    }
  });

  if (refreshPreviewBtn) {
    refreshPreviewBtn.addEventListener("click", async function () {
      try {
        refreshPreviewBtn.textContent = "↻ Yenileniyor...";
        await loadStudio(true);
        window.LL.showToast("Canlı sağ önizleme yenilendi.", "success");
      } catch (err) {
        window.LL.showToast(err.message, "error");
      } finally {
        refreshPreviewBtn.textContent = "↻ Yenile";
      }
    });
  }

  async function saveAllDirtyChanges() {
    if (typeof state.pendingBlockSaveFn === "function") {
      await state.pendingBlockSaveFn();
    }
    const patch = {
      slug: document.getElementById("bs-slug").value.trim(),
      title: document.getElementById("bs-title").value.trim(),
      bio: document.getElementById("bs-bio").value.trim(),
      avatar_url: document.getElementById("bs-avatar").value.trim(),
      cover_url: document.getElementById("bs-cover").value.trim(),
      custom_bg_url: document.getElementById("bs-custom-bg").value.trim(),
      is_published: document.getElementById("bs-published").checked,
      custom_css: document.getElementById("g-custom-css").value,
    };
    if (state.dirtyOverrides) {
      const ovBg = document.getElementById("ov-bg-color");
      const ovCard = document.getElementById("ov-card-color");
      const ovText = document.getElementById("ov-text-color");
      const ovAccent = document.getElementById("ov-accent");
      const ovBtnStyle = document.getElementById("ov-button-style");
      const ovRadius = document.getElementById("ov-radius");
      if (ovBg) patch.bg_color_override = ovBg.value;
      if (ovCard) patch.card_bg_override = ovCard.value;
      if (ovText) patch.text_color = ovText.value;
      if (ovAccent) patch.accent_color = ovAccent.value;
      if (ovBtnStyle) patch.button_style = ovBtnStyle.value;
      if (ovRadius) patch.button_radius = ovRadius.value;
    }
    await window.LL.apiJson("/api/pages/" + pageId, { method: "PATCH", body: JSON.stringify(patch) }, csrf);
    state.dirtyOverrides = false;
    await loadStudio(false);
  }

  if (saveAllBtn) {
    saveAllBtn.addEventListener("click", async function () {
      try {
        saveAllBtn.disabled = true;
        await saveAllDirtyChanges();
        window.LL.showToast("Tüm değişiklikler kaydedildi!", "success");
      } catch (err) {
        window.LL.showToast(err.message, "error");
      } finally {
        saveAllBtn.disabled = false;
      }
    });
  }

  const backBtn = document.getElementById("btn-builder-back");
  if (backBtn && unsavedExitModal) {
    backBtn.addEventListener("click", function (e) {
      if (!state.hasUnsavedChanges) return;
      e.preventDefault();
      state.pendingExitHref = backBtn.getAttribute("href") || "/panel";
      unsavedExitModal.classList.remove("hidden");
    });
    document.getElementById("btn-exit-stay").addEventListener("click", function () {
      unsavedExitModal.classList.add("hidden");
    });
    document.getElementById("btn-exit-confirm").addEventListener("click", async function () {
      const btn = document.getElementById("btn-exit-confirm");
      btn.disabled = true;
      try {
        if (state.baselineSnapshot) {
          await window.LL.apiJson(
            "/api/pages/" + pageId + "/restore-snapshot",
            { method: "POST", body: JSON.stringify(state.baselineSnapshot) },
            csrf
          );
        }
      } catch (_err) {}
      clearDirty();
      window.location.href = state.pendingExitHref || "/panel";
    });
    document.getElementById("btn-exit-save-leave").addEventListener("click", async function () {
      try {
        await saveAllDirtyChanges();
        window.location.href = state.pendingExitHref || "/panel";
      } catch (err) {
        window.LL.showToast(err.message, "error");
      }
    });
    bindSafeBackdropClose(unsavedExitModal, function () { unsavedExitModal.classList.add("hidden"); });
  }

  window.addEventListener("beforeunload", function (e) {
    if (!state.hasUnsavedChanges) return;
    e.preventDefault();
    e.returnValue = "";
  });

  loadStudio().catch(function (err) {
    window.LL.showToast(err.message, "error");
  });
})();
