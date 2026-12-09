/* llinktr.com Common Utilities (XSS-safe DOM helpers, Toast, API Fetch) */
(function () {
  "use strict";

  function showToast(message, type) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const item = document.createElement("div");
    item.className = "toast" + (type ? " toast-" + type : "");
    item.textContent = String(message || "");
    container.appendChild(item);
    setTimeout(function () {
      item.remove();
    }, 3400);
  }

  function createEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  async function apiJson(url, options, csrfToken) {
    const opts = Object.assign({ credentials: "same-origin" }, options || {});
    const headers = Object.assign({}, opts.headers || {});
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
    if (opts.body && !(opts.body instanceof FormData) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    opts.headers = headers;
    const res = await fetch(url, opts);
    let data = {};
    try {
      data = await res.json();
    } catch (_err) {
      data = {};
    }
    if (!res.ok) {
      const err = new Error(data.detail || "İşlem gerçekleştirilemedi.");
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function readBootstrap(id) {
    const el = document.getElementById(id);
    if (!el) return {};
    try {
      return JSON.parse(el.textContent || "{}");
    } catch (_err) {
      return {};
    }
  }

  const ICON_PATHS = {
    copy: ["M8 8h10v12H8z", "M6 16H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v2"],
    save: ["M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z", "M17 21v-8H7v8", "M7 3v5h8"],
    edit: ["M12 20h9", "M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"],
    image: ["M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5z", "m21 15-5-5L5 21"],
    gallery: ["M4 6h12v12H4z", "M8 2h12v12"],
    grid: ["M3 3h7v7H3z", "M14 3h7v7h-7z", "M14 14h7v7h-7z", "M3 14h7v7H3z"],
    link: ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"],
    media: ["m5 3 14 9-14 9V3z"],
    bag: ["M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z", "M3 6h18", "M16 10a4 4 0 0 1-8 0"],
    circle: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z", "M12 8v8", "M8 12h8"],
    pin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z", "M12 10m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"],
    search: ["M11 11m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0", "m21 21-4.35-4.35"],
    bolt: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"],
    user: ["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"],
    sparkles: ["M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8z", "M5 19l1-2.5L8.5 15.5 6 14.5 5 12l-1 2.5L1.5 15.5 4 16.5z"],
    palette: ["M12 2a10 10 0 0 0 0 20c1.5 0 2.5-1 2.5-2.5 0-.8-.3-1.4-.3-2 0-.6.5-1 1.2-1H18a4 4 0 0 0 4-4c0-5.5-4.5-10.5-10-10.5z"],
    phone: ["M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"],
    mail: ["M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z", "m22 6-10 7L2 6"],
    card: ["M2 5h20v14H2z", "M2 10h20"],
    type: ["M4 7V4h16v3", "M9 20h6", "M12 4v16"],
    minus: ["M5 12h14"],
  };

  function svgIcon(name, className) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", className ? "ui-icon " + className : "ui-icon");
    const paths = ICON_PATHS[name] || ICON_PATHS.link;
    paths.forEach(function (d) {
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", d);
      svg.appendChild(p);
    });
    return svg;
  }

  function formatBytes(bytes) {
    const n = Number(bytes || 0);
    if (n >= 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    return Math.max(1, Math.round(n / 1024)) + " KB";
  }

  function loadImageFromFile(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error("Görsel dosyası okunamadı."));
      };
      img.src = url;
    });
  }

  function canvasToBlobAsync(canvas, mime, quality) {
    return new Promise(function (resolve) {
      canvas.toBlob(function (b) { resolve(b); }, mime, quality);
    });
  }

  async function prepareImageUpload(file, opts) {
    if (!file) throw new Error("Görsel seçilmedi.");
    const maxInputBytes = (opts && opts.maxInputBytes) || (20 * 1024 * 1024);
    const targetBytes = (opts && opts.targetBytes) || (235 * 1024);
    if (file.size > maxInputBytes) {
      throw new Error("Seçilen dosya çok büyük (en fazla " + formatBytes(maxInputBytes) + " desteklenir).");
    }
    if (file.size <= targetBytes) {
      return { file: file, originalSize: file.size, finalSize: file.size, wasOptimized: false };
    }
    const img = await loadImageFromFile(file);
    const dims = [1400, 1120, 900, 720, 560];
    const quals = [0.85, 0.78, 0.70, 0.62, 0.54, 0.45];
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let bestBlob = null;

    for (let di = 0; di < dims.length; di++) {
      const maxDim = dims[di];
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
      canvas.width = w;
      canvas.height = h;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      for (let qi = 0; qi < quals.length; qi++) {
        let blob = await canvasToBlobAsync(canvas, "image/webp", quals[qi]);
        if (!blob || blob.type !== "image/webp") {
          blob = await canvasToBlobAsync(canvas, "image/jpeg", quals[qi]);
        }
        if (blob) {
          if (!bestBlob || blob.size < bestBlob.size) bestBlob = blob;
          if (blob.size <= targetBytes) {
            const ext = blob.type === "image/webp" ? "webp" : "jpg";
            const optFile = new File([blob], "optimized." + ext, { type: blob.type });
            return { file: optFile, originalSize: file.size, finalSize: optFile.size, wasOptimized: true };
          }
        }
      }
    }

    if (bestBlob && bestBlob.size <= 248 * 1024) {
      const ext = bestBlob.type === "image/webp" ? "webp" : "jpg";
      const optFile = new File([bestBlob], "optimized." + ext, { type: bestBlob.type });
      return { file: optFile, originalSize: file.size, finalSize: optFile.size, wasOptimized: true };
    }
    throw new Error("Görsel 250 KB sınırının altına sıkıştırılamadı; lütfen farklı bir görsel deneyin.");
  }

  window.LL = {
    showToast: showToast,
    createEl: createEl,
    apiJson: apiJson,
    readBootstrap: readBootstrap,
    svgIcon: svgIcon,
    formatBytes: formatBytes,
    prepareImageUpload: prepareImageUpload,
  };

  // Responsive mobile navigation drawer toggle
  document.addEventListener("DOMContentLoaded", function () {
    const toggle = document.getElementById("nav-drawer-toggle");
    const drawer = document.getElementById("mobile-nav-drawer");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.classList.toggle("hidden", !open);
      toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(drawer.classList.contains("hidden"));
    });

    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { setOpen(false); });
    });

    document.addEventListener("click", function (e) {
      if (!drawer.classList.contains("hidden") && !drawer.contains(e.target) && !toggle.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  });
})();
