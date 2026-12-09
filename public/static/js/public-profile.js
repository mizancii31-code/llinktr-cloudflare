/* Public Profile Interactions: Share+QR Modal, Reliable Click Beacons, Multi-Map Selector & Gallery Slider/Autoplay */
(function () {
  "use strict";

  const shareOpenBtn = document.getElementById("pub-share-open");
  const shareModal = document.getElementById("pub-qr-modal");
  const shareCloseBtn = document.getElementById("pub-qr-close");
  const nativeShareBtn = document.getElementById("pub-native-share");
  const copyUrlBtn = document.getElementById("pub-copy-url");

  function openModal() {
    if (shareModal) shareModal.classList.remove("hidden");
  }

  function closeModal() {
    if (shareModal) shareModal.classList.add("hidden");
  }

  if (shareOpenBtn && shareModal) {
    shareOpenBtn.addEventListener("click", openModal);
  }
  if (shareCloseBtn && shareModal) {
    shareCloseBtn.addEventListener("click", closeModal);
    shareModal.addEventListener("click", function (e) {
      if (e.target === shareModal) closeModal();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeModal();
  });

  async function copyText(val) {
    try {
      await navigator.clipboard.writeText(val);
      window.LL.showToast("Bağlantı panoya kopyalandı.", "success");
    } catch (_err) {
      window.LL.showToast(val);
    }
  }

  if (copyUrlBtn) {
    copyUrlBtn.addEventListener("click", function () {
      copyText(copyUrlBtn.getAttribute("data-url") || window.location.href);
    });
  }

  if (nativeShareBtn) {
    nativeShareBtn.addEventListener("click", async function () {
      const targetUrl = (copyUrlBtn && copyUrlBtn.getAttribute("data-url")) || window.location.href;
      if (navigator.share) {
        try {
          await navigator.share({ title: document.title, url: targetUrl });
          return;
        } catch (_err) {}
      }
      await copyText(targetUrl);
    });
  }

  document.querySelectorAll("[data-copy-text]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      copyText(btn.getAttribute("data-copy-text") || "");
    });
  });

  function sendClickPing(endpoint) {
    if (navigator.sendBeacon) {
      try {
        if (navigator.sendBeacon(endpoint, new Blob([], { type: "text/plain" }))) return;
      } catch (_e) {}
    }
    fetch(endpoint, { method: "POST", keepalive: true }).catch(function () {});
  }

  // Delegate so Leaflet dynamically opened popups with [data-track-block] are tracked reliably too!
  document.addEventListener("click", function (e) {
    const blockTarget = e.target.closest("[data-track-block]");
    if (blockTarget) {
      const bid = blockTarget.getAttribute("data-track-block");
      if (bid) sendClickPing("/api/public/blocks/" + encodeURIComponent(bid) + "/click");
      return;
    }
    const socialTarget = e.target.closest("[data-track-social]");
    if (socialTarget) {
      const pid = socialTarget.getAttribute("data-track-social");
      if (pid) sendClickPing("/api/public/pages/" + encodeURIComponent(pid) + "/social-click");
    }
  });

  // Multi-Location Map "Haritada Aç ▾" dropdown sheet toggle
  document.querySelectorAll("[data-map-sheet-toggle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const bid = btn.getAttribute("data-map-sheet-toggle");
      const sheet = document.querySelector('[data-map-sheet="' + bid + '"]');
      if (!sheet) return;
      const isHidden = sheet.classList.toggle("hidden");
      btn.setAttribute("aria-expanded", String(!isHidden));
    });
  });

  // Interactive Gallery Sliders (Prev/Next, Dots, 3/5/10s Smooth Autoplay)
  document.querySelectorAll(".bio-gallery-card[data-gal-card]").forEach(function (card) {
    const gid = card.getAttribute("data-gal-card");
    const track = card.querySelector('[data-gal-track="' + gid + '"]');
    if (!track) return;
    const slides = Array.from(track.querySelectorAll(".bio-gallery-slide"));
    if (slides.length <= 1) return;

    const dots = Array.from(card.querySelectorAll("[data-gal-dot]"));
    let activeIdx = 0;

    function syncDots(idx) {
      activeIdx = ((idx % slides.length) + slides.length) % slides.length;
      dots.forEach(function (d, i) {
        d.classList.toggle("active", i === activeIdx);
      });
    }

    function goToSlide(idx) {
      syncDots(idx);
      const target = slides[activeIdx];
      if (!target) return;
      track.scrollTo({ left: target.offsetLeft - track.offsetLeft, behavior: "smooth" });
    }

    card.querySelectorAll("[data-gal-prev]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        goToSlide(activeIdx - 1);
      });
    });
    card.querySelectorAll("[data-gal-next]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        goToSlide(activeIdx + 1);
      });
    });
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        goToSlide(Number(dot.getAttribute("data-gal-dot") || 0));
      });
    });

    const autoSec = Number(card.getAttribute("data-gal-autoplay") || 0);
    if (autoSec > 0) {
      let timer = setInterval(function () {
        goToSlide(activeIdx + 1);
      }, autoSec * 1000);
      card.addEventListener("pointerenter", function () {
        clearInterval(timer);
      });
      card.addEventListener("pointerleave", function () {
        clearInterval(timer);
        timer = setInterval(function () {
          goToSlide(activeIdx + 1);
        }, autoSec * 1000);
      });
    }
  });

  // Floating bottom-right scroll controls (↑ / ↓)
  function scrollBioPage(direction) {
    const step = Math.max(240, Math.round(window.innerHeight * 0.78)) * direction;
    const candidates = [
      document.scrollingElement,
      document.documentElement,
      document.body,
      document.querySelector(".bio-stage"),
    ].filter(Boolean);

    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (el.scrollHeight > el.clientHeight + 2) {
        const before = el.scrollTop;
        const maxTop = Math.max(0, el.scrollHeight - el.clientHeight);
        const target = Math.max(0, Math.min(maxTop, before + step));
        if (Math.abs(target - before) >= 1) {
          if (typeof el.scrollTo === "function") {
            el.scrollTo({ top: target, behavior: "smooth" });
          } else {
            el.scrollTop = target;
          }
          return;
        }
      }
    }
    window.scrollBy({ top: step, behavior: "smooth" });
  }

  const scrollUpBtn = document.getElementById("pub-scroll-up");
  const scrollDownBtn = document.getElementById("pub-scroll-down");
  if (scrollUpBtn) {
    scrollUpBtn.addEventListener("click", function () {
      scrollBioPage(-1);
    });
  }
  if (scrollDownBtn) {
    scrollDownBtn.addEventListener("click", function () {
      scrollBioPage(1);
    });
  }

  // Floating bottom-left report button & modal
  const reportOpenBtn = document.getElementById("pub-report-open");
  const reportModal = document.getElementById("pub-report-modal");
  const reportCloseBtn = document.getElementById("pub-report-close");
  const reportCancelBtn = document.getElementById("pub-report-cancel");
  const reportForm = document.getElementById("pub-report-form");

  function openReportModal() {
    if (reportModal) reportModal.classList.remove("hidden");
  }
  function closeReportModal() {
    if (reportModal) reportModal.classList.add("hidden");
  }

  if (reportOpenBtn && reportModal) {
    reportOpenBtn.addEventListener("click", openReportModal);
  }
  if (reportCloseBtn) reportCloseBtn.addEventListener("click", closeReportModal);
  if (reportCancelBtn) reportCancelBtn.addEventListener("click", closeReportModal);
  if (reportModal) {
    reportModal.addEventListener("click", function (e) {
      if (e.target === reportModal) closeReportModal();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeReportModal();
  });

  if (reportForm) {
    reportForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const submitBtn = reportForm.querySelector("button[type='submit']");
      const slug = reportForm.getAttribute("data-slug") || "";
      const reason = document.getElementById("pub-report-reason").value.trim();
      const details = document.getElementById("pub-report-details").value.trim();
      const email = document.getElementById("pub-report-email").value.trim();
      if (details.length < 8) {
        window.LL.showToast("Lütfen en az 8 karakter açıklama yazın.", "error");
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        await window.LL.apiJson("/api/public/report-page", {
          method: "POST",
          body: JSON.stringify({
            slug: slug,
            reason: reason,
            details: details,
            reporter_email: email,
          }),
        });
        reportForm.reset();
        closeReportModal();
        window.LL.showToast("İhbarınız güvenlik ekibine iletildi.", "success");
      } catch (err) {
        window.LL.showToast(err.message || "İhbar gönderilemedi.", "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
})();
