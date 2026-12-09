/* Interactive Multi-Pin Colored Leaflet Map Renderer for llinktr.com (CSP-safe external script) */
(function () {
  "use strict";

  function makePinSvgIcon(color) {
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(color || "") ? color : "#EF4444";
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">' +
      '<path d="M16 1C7.7 1 1 7.7 1 16c0 10.7 15 25 15 25s15-14.3 15-25C31 7.7 24.3 1 16 1z" fill="' +
      safeColor +
      '" stroke="#ffffff" stroke-width="2.4"/>' +
      '<circle cx="16" cy="15.5" r="5.5" fill="#ffffff"/>' +
      "</svg>";
    return window.L.divIcon({
      className: "ll-leaflet-pin-wrap",
      html: svg,
      iconSize: [32, 42],
      iconAnchor: [16, 42],
      popupAnchor: [0, -38],
    });
  }

  function mountMapContainer(container, locations, pillsWrap) {
    if (!container || !window.L || !Array.isArray(locations) || !locations.length) return null;
    if (typeof container._llMapCleanup === "function") {
      try {
        container._llMapCleanup();
      } catch (_err) {}
      container._llMapCleanup = null;
    }
    if (container._llMapInstance) {
      try {
        container._llMapInstance.remove();
      } catch (_err) {}
    }

    const blockId = container.getAttribute("data-block-id") || "";
    const first = locations[0];
    const map = window.L.map(container, {
      zoomControl: true,
      scrollWheelZoom: false,
      dragging: false,
      touchZoom: true,
      tap: true,
      attributionControl: true,
    }).setView([Number(first.lat) || 41.0082, Number(first.lng) || 28.9784], 14);
    container._llMapInstance = map;

    const hintEl = document.createElement("div");
    hintEl.className = "ll-map-gesture-hint";
    hintEl.setAttribute("aria-hidden", "true");
    hintEl.textContent = "Haritayı hareket ettirmek için iki parmağınızı kullanın";
    container.appendChild(hintEl);

    let hintTimer = 0;
    function showGestureHint() {
      hintEl.classList.add("visible");
      if (hintTimer) clearTimeout(hintTimer);
      hintTimer = setTimeout(function () {
        hintEl.classList.remove("visible");
      }, 1400);
    }

    function hideGestureHint() {
      if (hintTimer) clearTimeout(hintTimer);
      hintEl.classList.remove("visible");
    }

    let lastTouchTime = 0;
    let singleStart = null;
    let twoFingerMid = null;

    function onTouchStart(e) {
      lastTouchTime = Date.now();
      if (!e.touches) return;
      if (e.touches.length === 1) {
        map.dragging.disable();
        container.classList.remove("ll-map-two-finger");
        singleStart = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          shown: false,
        };
      } else if (e.touches.length >= 2) {
        hideGestureHint();
        container.classList.add("ll-map-two-finger");
        if (map.touchZoom) map.touchZoom.enable();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        twoFingerMid = {
          x: (t0.clientX + t1.clientX) / 2,
          y: (t0.clientY + t1.clientY) / 2,
        };
      }
    }

    function onTouchMove(e) {
      if (!e.touches) return;
      if (e.touches.length === 1) {
        // Never preventDefault on 1-finger touch so vertical page scrolling flows naturally.
        if (singleStart && !singleStart.shown) {
          const dx = e.touches[0].clientX - singleStart.x;
          const dy = e.touches[0].clientY - singleStart.y;
          if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.1) {
            singleStart.shown = true;
            showGestureHint();
          }
        }
      } else if (e.touches.length >= 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const midX = (t0.clientX + t1.clientX) / 2;
        const midY = (t0.clientY + t1.clientY) / 2;
        if (twoFingerMid) {
          map.panBy([twoFingerMid.x - midX, twoFingerMid.y - midY], { animate: false });
        }
        twoFingerMid = { x: midX, y: midY };
      }
    }

    function onTouchEnd(e) {
      lastTouchTime = Date.now();
      const count = e.touches ? e.touches.length : 0;
      if (count < 2) {
        twoFingerMid = null;
        container.classList.remove("ll-map-two-finger");
        map.dragging.disable();
      }
      if (count === 0) {
        singleStart = null;
      }
    }

    function onMousePointerEnable(e) {
      if (e.pointerType === "mouse" && Date.now() - lastTouchTime > 700) {
        map.dragging.enable();
      }
    }

    function onMousePointerDisable(e) {
      if (e.pointerType === "mouse") {
        map.dragging.disable();
      }
    }

    container.addEventListener("touchstart", onTouchStart, { passive: true });
    container.addEventListener("touchmove", onTouchMove, { passive: false });
    container.addEventListener("touchend", onTouchEnd, { passive: true });
    container.addEventListener("touchcancel", onTouchEnd, { passive: true });
    container.addEventListener("pointerenter", onMousePointerEnable, { passive: true });
    container.addEventListener("pointerdown", onMousePointerEnable, { passive: true });
    container.addEventListener("pointerleave", onMousePointerDisable, { passive: true });

    container._llMapCleanup = function () {
      if (hintTimer) clearTimeout(hintTimer);
      container.removeEventListener("touchstart", onTouchStart);
      container.removeEventListener("touchmove", onTouchMove);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("touchcancel", onTouchEnd);
      container.removeEventListener("pointerenter", onMousePointerEnable);
      container.removeEventListener("pointerdown", onMousePointerEnable);
      container.removeEventListener("pointerleave", onMousePointerDisable);
    };

    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    const markers = [];
    const latLngs = [];

    locations.forEach(function (loc, idx) {
      const lat = Number(loc.lat);
      const lng = Number(loc.lng);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;
      latLngs.push([lat, lng]);
      const marker = window.L.marker([lat, lng], {
        icon: makePinSvgIcon(loc.color || "#EF4444"),
      }).addTo(map);

      const popEl = document.createElement("div");
      popEl.className = "ll-map-popup";
      const strong = document.createElement("strong");
      strong.textContent = loc.name || "Mağaza Konumu";
      popEl.appendChild(strong);
      if (loc.external_url) {
        const br = document.createElement("br");
        popEl.appendChild(br);
        const link = document.createElement("a");
        link.href = loc.external_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        if (blockId) link.setAttribute("data-track-block", blockId);
        link.textContent = "Google Haritalar'da Aç";
        popEl.appendChild(link);
      }
      marker.bindPopup(popEl);
      markers.push({ marker: marker, coords: [lat, lng], idx: idx });
    });

    if (latLngs.length > 1) {
      map.fitBounds(window.L.latLngBounds(latLngs), { padding: [34, 34], maxZoom: 16 });
    } else if (latLngs.length === 1) {
      map.setView(latLngs[0], 16);
    }

    if (pillsWrap) {
      pillsWrap.querySelectorAll("[data-pin-idx]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const idx = Number(btn.getAttribute("data-pin-idx"));
          const hit = markers.find(function (m) { return m.idx === idx; });
          if (!hit) return;
          pillsWrap.querySelectorAll("[data-pin-idx]").forEach(function (b) {
            b.classList.toggle("active", b === btn);
          });
          map.setView(hit.coords, 16, { animate: true });
          hit.marker.openPopup();
        });
      });
    }

    setTimeout(function () {
      try { map.invalidateSize(); } catch (_e) {}
    }, 180);

    return map;
  }

  function scanPublicMaps() {
    document.querySelectorAll(".ll-leaflet-map[data-locations]").forEach(function (el) {
      try {
        const locs = JSON.parse(el.getAttribute("data-locations") || "[]");
        const wrap = el.closest(".bio-embed-card");
        const pills = wrap ? wrap.querySelector(".bio-map-pills") : null;
        mountMapContainer(el, locs, pills);
      } catch (_err) {}
    });
  }

  window.LLMap = {
    mount: mountMapContainer,
    scan: scanPublicMaps,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scanPublicMaps);
  } else {
    scanPublicMaps();
  }
})();
