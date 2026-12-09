/* llinktr.com Landing Page v4: Live Hero Choreography, Cursor Dot Trail, Stacked Showcase & Bidirectional Scroll */
(function () {
  "use strict";

  const themes = window.LL.readBootstrap("landing-themes-data") || [];
  const themeMap = {};
  if (Array.isArray(themes)) {
    themes.forEach(function (t) { themeMap[t.id] = t; });
  }

  const phoneScreen = document.getElementById("hero-phone-screen");
  const blocksWrap = document.getElementById("hero-preview-blocks");
  const claimForm = document.getElementById("claim-form");
  const claimInput = document.getElementById("claim-input");
  const claimStatus = document.getElementById("claim-status");
  const defaultThemeId = (phoneScreen && phoneScreen.getAttribute("data-default-theme")) || "cyber_lime";
  const defaultHeader = (phoneScreen && phoneScreen.getAttribute("data-default-header")) || "classic";
  const defaultEffect = (phoneScreen && phoneScreen.getAttribute("data-default-effect")) || "glow";
  const defaultSocialStyle = (phoneScreen && phoneScreen.getAttribute("data-default-social-style")) || "glass";
  const defaultSocialSize = (phoneScreen && phoneScreen.getAttribute("data-default-social-size")) || "md";
  let manualThemeId = null;

  function applyTheme(themeId, isAutoChoreo) {
    const t = themeMap[themeId];
    if (!t || !phoneScreen) return;
    if (!isAutoChoreo) {
      manualThemeId = themeId;
    }
    const hadCssDemo = phoneScreen.classList.contains("phone-css-demo");
    const eff = t.bg_effect || defaultEffect || "static";
    phoneScreen.style.setProperty("--bio-bg", t.bg_css);
    phoneScreen.style.setProperty("--bio-bg-size", t.bg_size || "cover");
    phoneScreen.style.setProperty("--bio-fade-color", t.fade_color || (t.is_dark === false ? "#FAF8F5" : "#07090C"));
    phoneScreen.style.setProperty("--bio-card", t.card_bg);
    phoneScreen.style.setProperty("--bio-border", t.card_border);
    phoneScreen.style.setProperty("--bio-text", t.text_color);
    phoneScreen.style.setProperty("--bio-muted", t.muted_color);
    phoneScreen.style.setProperty("--bio-accent", t.accent_color);
    phoneScreen.style.setProperty("--bio-btn-bg", t.button_bg);
    phoneScreen.style.setProperty("--bio-btn-text", t.button_text);
    phoneScreen.style.setProperty("--bio-btn-border", t.button_border);
    if (t.button_radius_css) phoneScreen.style.setProperty("--bio-radius", t.button_radius_css);
    if (t.font_heading) phoneScreen.style.setProperty("--bio-font-heading", t.font_heading);
    if (t.font_body) phoneScreen.style.setProperty("--bio-font-body", t.font_body);
    phoneScreen.setAttribute("data-bio-effect", eff);
    phoneScreen.className =
      "phone-screen bio-stage btn-style-" + (t.button_style || "solid") +
      " bio-header-" + (t.header_style || defaultHeader) +
      " bio-effect-" + eff +
      " social-style-" + (t.social_style || defaultSocialStyle) +
      " social-size-" + (t.social_size || defaultSocialSize) +
      (hadCssDemo ? " phone-css-demo" : "");

    if (window.LLBioEffects) {
      window.LLBioEffects.mount(phoneScreen, eff);
    }

    document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-theme-btn") === themeId);
    });
  }

  function setLayout(mode) {
    if (!blocksWrap) return;
    blocksWrap.classList.toggle("layout-bento", mode === "bento");
    blocksWrap.classList.toggle("layout-list", mode === "list");
    document.querySelectorAll("[data-layout-btn]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-layout-btn") === mode);
    });
  }

  document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      applyTheme(btn.getAttribute("data-theme-btn"));
    });
  });

  if (phoneScreen && window.LLBioEffects) {
    window.LLBioEffects.mount(phoneScreen, defaultEffect || "static");
  }

  let heroPinTrigger = null;

  document.querySelectorAll("[data-pick-theme]").forEach(function (tile) {
    tile.addEventListener("click", function () {
      const tid = tile.getAttribute("data-pick-theme");
      applyTheme(tid);
      if (heroPinTrigger && window.innerWidth >= 1024) {
        const settledY = Math.max(0, Math.round(heroPinTrigger.end - 18));
        window.scrollTo({ top: settledY, behavior: "smooth" });
      } else if (phoneScreen) {
        phoneScreen.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      window.LL.showToast("Önizleme teması güncellendi.", "success");
    });
  });

  document.querySelectorAll("[data-layout-btn]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLayout(btn.getAttribute("data-layout-btn"));
    });
  });

  // Ecosystem Mode Switcher
  const themeTotalCount = Array.isArray(themes) && themes.length ? themes.length : 67;
  const ecoModes = {
    biolink: {
      desc: "10 farklı sayfa, sayfa başına 50 blok, " + themeTotalCount + "+ tema, Özel CSS ve yuvarlak sosyal medya ikonları.",
      ctaText: "Ücretsiz Başla →",
      ctaHref: "/kayit",
    },
    shortener: {
      desc: "Uzun mağaza veya sosyal medya URL’lerini özel kısa linklere dönüştür, tıklamaları anında izle.",
      ctaText: "Kısaltıcıyı Aç →",
      ctaHref: "/kisaltici",
    },
    qr: {
      desc: "Bio sayfan, menün veya Wi-Fi ağın için renk seçicili, filigransız vektörel SVG QR kod indir.",
      ctaText: "QR Stüdyoyu Aç →",
      ctaHref: "/qr",
    },
  };
  const ecoDesc = document.getElementById("eco-desc");
  const ecoCta = document.getElementById("eco-cta");
  document.querySelectorAll("[data-eco-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const mode = btn.getAttribute("data-eco-mode");
      const meta = ecoModes[mode];
      if (!meta) return;
      document.querySelectorAll("[data-eco-mode]").forEach(function (b) {
        b.classList.toggle("active", b === btn);
      });
      if (ecoDesc) ecoDesc.textContent = meta.desc;
      if (ecoCta) {
        ecoCta.textContent = meta.ctaText;
        ecoCta.setAttribute("href", meta.ctaHref);
      }
    });
  });

  // Live Handle Checker
  let timer = null;
  if (claimInput && claimStatus) {
    claimInput.addEventListener("input", function () {
      const val = claimInput.value.trim().toLowerCase().replace(/^@+/, "");
      clearTimeout(timer);
      if (!val) {
        claimStatus.className = "claim-status";
        claimStatus.textContent = "Örnek: atolye, kahve-evi, marka-vitrin";
        return;
      }
      timer = setTimeout(async function () {
        try {
          const data = await window.LL.apiJson("/api/public/check-slug?slug=" + encodeURIComponent(val));
          if (data.available) {
            claimStatus.className = "claim-status ok";
            claimStatus.textContent = "✓ llinktr.com/@" + data.slug + " adresi müsait!";
          } else {
            claimStatus.className = "claim-status bad";
            claimStatus.textContent = "✕ " + (data.reason || "Bu adres kullanılamıyor.");
          }
        } catch (_err) {
          claimStatus.className = "claim-status";
        }
      }, 240);
    });
  }

  if (claimForm && claimInput) {
    claimForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const slug = claimInput.value.trim().toLowerCase().replace(/^@+/, "");
      window.location.href = slug ? "/kayit?slug=" + encodeURIComponent(slug) : "/kayit";
    });
  }

  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  // -------------------------------------------------------------------------
  // 1. Glowing Dotted Cursor Trail Canvas
  // -------------------------------------------------------------------------
  const trailCanvas = document.getElementById("cursor-trail-canvas");
  if (trailCanvas && finePointer && !reducedMotion) {
    const ctx = trailCanvas.getContext("2d");
    let cw = 0;
    let ch = 0;
    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      trailCanvas.width = Math.round(cw * dpr);
      trailCanvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const DOT_COUNT = 14;
    const dots = [];
    for (let i = 0; i < DOT_COUNT; i++) {
      dots.push({ x: -100, y: -100 });
    }
    let pointerX = -100;
    let pointerY = -100;
    let lastMoveTs = 0;
    let pointerSeen = false;

    window.addEventListener("mousemove", function (e) {
      pointerX = e.clientX;
      pointerY = e.clientY;
      lastMoveTs = performance.now();
      if (!pointerSeen) {
        pointerSeen = true;
        for (let i = 0; i < DOT_COUNT; i++) {
          dots[i].x = pointerX;
          dots[i].y = pointerY;
        }
      }
    }, { passive: true });

    window.addEventListener("mouseleave", function () {
      lastMoveTs = 0;
    });

    function tickTrail(now) {
      ctx.clearRect(0, 0, cw, ch);
      const idleMs = now - lastMoveTs;
      const idleAlpha = pointerSeen ? Math.max(0, 1 - Math.max(0, idleMs - 160) / 340) : 0;

      if (pointerSeen && idleAlpha > 0.01) {
        let tx = pointerX;
        let ty = pointerY;
        for (let i = 0; i < DOT_COUNT; i++) {
          const d = dots[i];
          const ease = i === 0 ? 0.48 : 0.34;
          d.x += (tx - d.x) * ease;
          d.y += (ty - d.y) * ease;
          tx = d.x;
          ty = d.y;

          const t = 1 - i / DOT_COUNT;
          const radius = 1.6 + t * 4.0;
          ctx.save();
          ctx.globalAlpha = idleAlpha * (0.14 + t * 0.72);
          ctx.shadowBlur = 12 * t;
          ctx.shadowColor = "#D6FF00";
          ctx.fillStyle = i < 6 ? "#D6FF00" : "#22C55E";
          ctx.beginPath();
          ctx.arc(d.x, d.y, radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      requestAnimationFrame(tickTrail);
    }
    requestAnimationFrame(tickTrail);
  }

  // -------------------------------------------------------------------------
  // 2. Apple-Style 5-Stage 3D GSAP ScrollTrigger Cinema Stage
  // -------------------------------------------------------------------------
  const choreoStage = document.getElementById("hero-choreo-stage");
  const copyCol = document.getElementById("hero-copy-col");
  const previewCol = document.getElementById("hero-preview-col");
  const previewCtrls = document.getElementById("hero-preview-controls");
  const scrollCue = document.getElementById("hero-scroll-cue");
  const scrollCueCorner = document.getElementById("hero-scroll-cue-corner");
  const stackCards = Array.prototype.slice.call(document.querySelectorAll(".stack-card"));
  const storyThemes = document.getElementById("story-act-themes");
  const storyCss = document.getElementById("story-act-css");
  const storyEco = document.getElementById("story-act-eco");
  const phoneActBanner = document.getElementById("phone-act-banner");
  const storyDotsWrap = document.getElementById("hero-story-dots");
  const storyDots = Array.prototype.slice.call(document.querySelectorAll(".story-dot"));

  const actCycleThemes = [
    defaultThemeId,
    "midnight_navy",
    "car_sport_photo",
    "lake_sunset_photo",
    "shop_boutique_photo"
  ].filter(function (id) { return Boolean(themeMap[id]); });

  let lastAppliedActTheme = null;

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function smoothstep(a, b, x) {
    const t = clamp01((x - a) / Math.max(0.0001, b - a));
    return t * t * (3 - 2 * t);
  }

  function updateStackCardsDepth() {
    stackCards.forEach(function (card, idx) {
      if (idx === stackCards.length - 1) return;
      const next = stackCards[idx + 1];
      const nextRect = next.getBoundingClientRect();
      const overlap = clamp01((520 - nextRect.top) / 360);
      const scaleVal = 1 - overlap * 0.045;
      const opVal = 1 - overlap * 0.14;
      card.style.transform = "scale(" + scaleVal.toFixed(4) + ")";
      card.style.opacity = opVal.toFixed(3);
    });
  }

  function syncCinemaFrame(p) {
    if (phoneScreen) {
      const maxScroll = Math.max(0, phoneScreen.scrollHeight - phoneScreen.clientHeight);
      if (maxScroll > 0) {
        let scrollFrac = 0;
        if (p < 0.50) {
          scrollFrac = 0;
        } else if (p < 0.76) {
          scrollFrac = smoothstep(0.50, 0.72, p) * 0.85;
        } else {
          scrollFrac = 0.85 * (1 - smoothstep(0.76, 0.94, p));
        }
        phoneScreen.scrollTop = Math.round(maxScroll * scrollFrac);
      }
      phoneScreen.classList.toggle("phone-css-demo", p >= 0.28 && p <= 0.53);
    }

    if (p >= 0.08 && p <= 0.27 && actCycleThemes.length > 0) {
      const cycleP = clamp01((p - 0.08) / 0.18);
      const idx = Math.min(actCycleThemes.length - 1, Math.floor(cycleP * actCycleThemes.length));
      const targetTheme = actCycleThemes[idx];
      if (lastAppliedActTheme !== targetTheme) {
        lastAppliedActTheme = targetTheme;
        applyTheme(targetTheme, true);
      }
    } else if (lastAppliedActTheme !== null) {
      lastAppliedActTheme = null;
      applyTheme(manualThemeId || defaultThemeId, true);
    }

    if (storyDotsWrap) {
      const actIdx = p < 0.10 ? 0 : p < 0.30 ? 1 : p < 0.54 ? 2 : p < 0.78 ? 3 : 4;
      storyDots.forEach(function (dot, i) {
        dot.classList.toggle("active", i === actIdx);
      });
    }

    if (p >= 0.85) {
      document.body.classList.add("cinema-nav-visible");
    } else {
      document.body.classList.remove("cinema-nav-visible");
    }
  }

  [scrollCue, scrollCueCorner].forEach(function (btn) {
    if (!btn) return;
    btn.addEventListener("click", function (ev) {
      ev.preventDefault();
      const curY = window.scrollY || window.pageYOffset || 0;
      const stepY = Math.max(460, Math.round(window.innerHeight * 0.9));
      const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: Math.min(maxY, curY + stepY), behavior: "smooth" });
    });
  });

  if (typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined" && choreoStage && previewCol) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    const mm = window.gsap.matchMedia();

    mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", function () {
      const stageInner = choreoStage.querySelector(".hero-stage-inner");
      const stageRect = stageInner.getBoundingClientRect();
      window.gsap.set(previewCol, { x: 0, y: 0, scale: 1, rotateX: 0, rotateY: 0, opacity: 1 });
      const colRect = previewCol.getBoundingClientRect();
      const centerDelta = (stageRect.left + stageRect.width / 2) - (colRect.left + colRect.width / 2);
      const vw24 = Math.min(window.innerWidth * 0.24, 340);

      // Initial Stage 1 Close-Up
      window.gsap.set(previewCol, {
        x: centerDelta,
        y: Math.round(window.innerHeight * 0.08),
        scale: 1.48,
        rotateX: 8,
        rotateY: 0,
        transformPerspective: 1200,
      });
      if (copyCol) window.gsap.set(copyCol, { opacity: 0, x: -44, pointerEvents: "none" });
      if (previewCtrls) window.gsap.set(previewCtrls, { opacity: 0, pointerEvents: "none" });
      if (scrollCue) window.gsap.set(scrollCue, { opacity: 1, pointerEvents: "auto" });
      if (scrollCueCorner) window.gsap.set(scrollCueCorner, { opacity: 1, pointerEvents: "auto" });
      [storyThemes, storyCss, storyEco].forEach(function (el) {
        if (el) window.gsap.set(el, { opacity: 0, yPercent: -50, y: 24 });
      });
      if (phoneActBanner) window.gsap.set(phoneActBanner, { opacity: 0 });
      if (storyDotsWrap) storyDotsWrap.classList.add("visible");
      document.body.classList.remove("cinema-nav-visible");

      const tl = window.gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: choreoStage,
          start: "top top",
          end: "+=4400",
          pin: true,
          scrub: 1.2,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            syncCinemaFrame(self.progress);
          },
          onLeave: function () {
            document.body.classList.add("cinema-nav-visible");
            if (storyDotsWrap) storyDotsWrap.classList.remove("visible");
          },
          onEnterBack: function (self) {
            if (storyDotsWrap) storyDotsWrap.classList.add("visible");
            syncCinemaFrame(self.progress);
          },
        },
      });
      heroPinTrigger = tl.scrollTrigger;

      // Stage 1 -> Stage 2: Glide Right + Tilt + Live Theme Showcase
      tl.addLabel("stage2")
        .to([scrollCue, scrollCueCorner].filter(Boolean), { opacity: 0, pointerEvents: "none", duration: 0.22 }, "stage2")
        .to(previewCol, {
          x: centerDelta + vw24,
          y: 0,
          scale: 1.18,
          rotateX: 2,
          rotateY: -16,
          duration: 1.0,
        }, "stage2")
        .to(blocksWrap, { opacity: 0.08, duration: 0.45 }, "stage2+=0.15")
        .to(phoneActBanner, { opacity: 1, duration: 0.35 }, "stage2+=0.3")
        .to(storyThemes, { opacity: 1, y: 0, duration: 0.5 }, "stage2+=0.28")

      // Stage 2 -> Stage 3: Curved Glide Left + Custom CSS Neon Glow
        .addLabel("stage3", "+=0.25")
        .to([phoneActBanner, storyThemes], { opacity: 0, duration: 0.35 }, "stage3")
        .to(blocksWrap, { opacity: 1, duration: 0.45 }, "stage3+=0.1")
        .to(previewCol, {
          x: centerDelta - vw24,
          y: 0,
          scale: 1.18,
          rotateX: 2,
          rotateY: 16,
          duration: 1.0,
        }, "stage3")
        .to(storyCss, { opacity: 1, y: 0, duration: 0.5 }, "stage3+=0.3")

      // Stage 3 -> Stage 4: Glide Right + TR E-Commerce / Maps / QR Showcase
        .addLabel("stage4", "+=0.25")
        .to(storyCss, { opacity: 0, duration: 0.35 }, "stage4")
        .to(previewCol, {
          x: centerDelta + vw24,
          y: 0,
          scale: 1.14,
          rotateX: 2,
          rotateY: -14,
          duration: 1.0,
        }, "stage4")
        .to(storyEco, { opacity: 1, y: 0, duration: 0.5 }, "stage4+=0.3")

      // Stage 4 -> Stage 5: Zoom Out + Settle Right + Hero Headline + Navbar Reveal
        .addLabel("stage5", "+=0.22")
        .to(storyEco, { opacity: 0, duration: 0.3 }, "stage5")
        .to(previewCol, {
          x: 0,
          y: 0,
          scale: 0.90,
          rotateX: 0,
          rotateY: 0,
          duration: 1.0,
        }, "stage5")
        .to(copyCol, { opacity: 1, x: 0, pointerEvents: "auto", duration: 0.65 }, "stage5+=0.25")
        .to(previewCtrls, { opacity: 1, pointerEvents: "auto", duration: 0.55 }, "stage5+=0.35");

      return function () {
        document.body.classList.add("cinema-nav-visible");
        if (storyDotsWrap) storyDotsWrap.classList.remove("visible");
      };
    });

    // Mobile & Tablet Opening Cinema (Phone 3D motion + theme/effect showcase, ZERO text cards)
    mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", function () {
      window.gsap.set(previewCol, {
        x: 0,
        y: -14,
        scale: 0.84,
        rotateX: 8,
        rotateY: 0,
        opacity: 1,
        pointerEvents: "auto",
        transformPerspective: 1100,
      });
      if (copyCol) window.gsap.set(copyCol, { opacity: 0, y: 28, x: 0, pointerEvents: "none" });
      if (previewCtrls) window.gsap.set(previewCtrls, { opacity: 0, pointerEvents: "none" });
      if (scrollCue) window.gsap.set(scrollCue, { opacity: 1, pointerEvents: "auto" });
      if (scrollCueCorner) window.gsap.set(scrollCueCorner, { opacity: 1, pointerEvents: "auto" });
      if (phoneActBanner) window.gsap.set(phoneActBanner, { opacity: 0 });
      document.body.classList.remove("cinema-nav-visible");

      const mobTl = window.gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: {
          trigger: choreoStage,
          start: "top top",
          end: "+=2200",
          pin: true,
          scrub: 1.0,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: function (self) {
            syncCinemaFrame(self.progress);
          },
          onLeave: function () {
            document.body.classList.add("cinema-nav-visible");
          },
        },
      });
      heroPinTrigger = mobTl.scrollTrigger;

      mobTl.addLabel("m_themes")
        .to([scrollCue, scrollCueCorner].filter(Boolean), { opacity: 0, pointerEvents: "none", duration: 0.2 }, "m_themes")
        .to(previewCol, { y: -6, scale: 0.90, rotateX: 2, rotateY: -12, duration: 0.85 }, "m_themes")
        .to(blocksWrap, { opacity: 0.16, duration: 0.35 }, "m_themes+=0.15")
        .to(phoneActBanner, { opacity: 1, duration: 0.3 }, "m_themes+=0.2")

        .addLabel("m_css", "+=0.2")
        .to(phoneActBanner, { opacity: 0, duration: 0.3 }, "m_css")
        .to(blocksWrap, { opacity: 1, duration: 0.35 }, "m_css+=0.08")
        .to(previewCol, { y: -6, scale: 0.88, rotateX: 2, rotateY: 12, duration: 0.85 }, "m_css")

        .addLabel("m_reveal", "+=0.2")
        .to(previewCol, { opacity: 0, scale: 0.78, y: -26, rotateY: 0, pointerEvents: "none", duration: 0.65 }, "m_reveal")
        .to(copyCol, { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.7 }, "m_reveal+=0.25");

      return function () {
        document.body.classList.add("cinema-nav-visible");
        window.gsap.set(previewCol, { clearProps: "all" });
        if (copyCol) window.gsap.set(copyCol, { clearProps: "all" });
      };
    });
  } else {
    document.body.classList.add("cinema-nav-visible");
  }

  function updateChoreography() {
    const y = window.scrollY || 0;
    document.body.classList.toggle("is-scrolled", y > 24);
    updateStackCardsDepth();
  }
  updateChoreography();

  // -------------------------------------------------------------------------
  // 3. Bidirectional Scroll Reveals (Never unobserve -> reverses smoothly on scroll up)
  // -------------------------------------------------------------------------
  const elasticCards = document.querySelectorAll(".elastic-card");
  const staggerGroups = document.querySelectorAll("[data-stagger-group]");

  if (!reducedMotion && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
          } else {
            entry.target.setAttribute("data-reveal-dir", entry.boundingClientRect.top < 0 ? "above" : "below");
            entry.target.classList.remove("in-view");
          }
        });
      },
      { threshold: 0.1 }
    );
    elasticCards.forEach(function (el) { io.observe(el); });

    const groupIo = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          const dir = entry.boundingClientRect.top < 0 ? "above" : "below";
          entry.target.querySelectorAll(".stagger-row").forEach(function (row) {
            if (entry.isIntersecting) {
              row.classList.add("in-view");
            } else {
              row.setAttribute("data-reveal-dir", dir);
              row.classList.remove("in-view");
            }
          });
        });
      },
      { threshold: 0.12 }
    );
    staggerGroups.forEach(function (g) { groupIo.observe(g); });
  } else {
    elasticCards.forEach(function (el) { el.classList.add("in-view"); });
    document.querySelectorAll(".stagger-row").forEach(function (r) { r.classList.add("in-view"); });
  }

  // Elastic Scroll Velocity Spring + Choreography Sync
  const elasticTargets = Array.prototype.slice.call(document.querySelectorAll("[data-elastic]"));
  let lastY = window.scrollY || 0;
  let currentStretch = 0;
  let targetStretch = 0;
  let rafId = null;

  function tickElastic() {
    currentStretch += (targetStretch - currentStretch) * 0.16;
    targetStretch *= 0.84;

    const sy = 1 + currentStretch;
    const sx = 1 - currentStretch * 0.42;
    elasticTargets.forEach(function (el) {
      if (el.id === "hero-copy-col" || el.classList.contains("phone-frame")) return;
      el.style.transform = "scale(" + sx.toFixed(4) + ", " + sy.toFixed(4) + ")";
    });

    if (Math.abs(currentStretch) > 0.0008 || Math.abs(targetStretch) > 0.0008) {
      rafId = requestAnimationFrame(tickElastic);
    } else {
      elasticTargets.forEach(function (el) {
        if (el.id !== "hero-copy-col" && !el.classList.contains("phone-frame")) el.style.transform = "";
      });
      rafId = null;
    }
  }

  let scrollRafPending = false;
  window.addEventListener(
    "scroll",
    function () {
      const y = window.scrollY || 0;
      if (!scrollRafPending) {
        scrollRafPending = true;
        requestAnimationFrame(function () {
          scrollRafPending = false;
          updateChoreography();
        });
      }

      if (reducedMotion || !elasticTargets.length) {
        lastY = y;
        return;
      }
      const delta = y - lastY;
      lastY = y;
      const impulse = Math.max(-0.025, Math.min(0.028, delta * 0.00055));
      targetStretch = impulse;
      if (!rafId) rafId = requestAnimationFrame(tickElastic);
    },
    { passive: true }
  );

  // Interactive Sector Showcase Switcher (#sektor-vitrin)
  const sectorData = {
    butik: {
      img: "/static/assets/images/showcase-butik.jpg",
      imgAlt: "Selin Butik & Tasarım Vitrini",
      avatar: "/static/assets/images/logo-selin-butik.jpg",
      handle: "@selin",
      theme: "Tema: Cyber Lime · Bento Grid",
      badge: "E-Ticaret & Mağaza Vitrini",
      title: "Selin Butik & Tasarım Vitrini",
      desc: "Shopier, Instagram ve Lookbook bağlantılarını gerçek mağaza fotoğrafınla tek vitrinde birleştir; Nişantaşı showroom konumun ve WhatsApp siparişin tek dokunuş uzağında olsun.",
      bullets: [
        "✓ Trendyol / Shopier gerçek logolu mağaza blokları",
        "✓ Tam genişlik görsel vitrin kartı & yeni sezon butonu",
        "✓ İnteraktif şube haritası & WhatsApp hızlı iletişim",
      ],
      liveHref: "/@selin",
      cloneHref: "/kayit?slug=butik-vitrin",
    },
    cafe: {
      img: "/static/assets/images/showcase-cafe.jpg",
      imgAlt: "RoastLab Nitelikli Kahve Vitrini",
      avatar: "/static/assets/images/logo-roastlab.jpg",
      handle: "@roastlab",
      theme: "Tema: Kahve Premium · Klasik Liste",
      badge: "Kafe & QR Masa Menüsü",
      title: "RoastLab Nitelikli Kahve & QR Menü",
      desc: "Masalara özel renkli SVG QR kod yerleştir; müşterin tek taramada menüyü açsın, Trendyol çekirdek mağazanı görsün veya Kadıköy şubesine yol tarifi alsın.",
      bullets: [
        "✓ Tek dokunuşla açılan QR menü & çalışma saatleri",
        "✓ Trendyol çekirdek mağazası & WhatsApp hızlı sipariş",
        "✓ Google Haritalar şube konumu & SVG masa QR kodu",
      ],
      liveHref: "/@roastlab",
      cloneHref: "/kayit?slug=kahve-evi",
    },
    creator: {
      img: "/static/assets/images/showcase-creator.jpg",
      imgAlt: "Kaan Demir İçerik Üretici Stüdyosu",
      avatar: "/static/assets/images/logo-kaan-dev.jpg",
      handle: "@kaan-dev",
      theme: "Tema: Neon Halkalar · Bento Grid",
      badge: "İçerik Üreticisi & Tech",
      title: "Kaan Demir — Video, GitHub & Stüdyo",
      desc: "YouTube videolarını doğrudan sayfanın içinde oynat; GitHub repolarını, X paylaşımlarını ve sponsorluk iletişimini tek akıllı stüdyoda topla.",
      bullets: [
        "✓ Sayfa içi gömülü YouTube video oynatıcısı",
        "✓ GitHub, X, LinkedIn çift sütun Bento kartları",
        "✓ Özel CSS parlaması & gerçek zamanlı tık analitiği",
      ],
      liveHref: "/@kaan-dev",
      cloneHref: "/kayit?slug=studyo-profil",
    },
    restaurant: {
      img: "/static/assets/images/showcase-restaurant.jpg",
      imgAlt: "Mera Sofra & Bistro Vitrini",
      avatar: "/static/assets/images/logo-mera-sofra.jpg",
      handle: "@mera-sofra",
      theme: "Tema: Siyah Altın Lüks · Bento Grid",
      badge: "Restoran & Masa Rezervasyonu",
      title: "Mera Sofra & Bistro Rezervasyon",
      desc: "Akşam yemeği rezervasyonlarını WhatsApp üzerinden hızlandır, Yemeksepeti sipariş linkini öne çıkar ve Beşiktaş şubeni haritada sabitle.",
      bullets: [
        "✓ Tek dokunuşla WhatsApp masa rezervasyon butonu",
        "✓ Yemeksepeti & GetirYemek logolu paket servis kartı",
        "✓ Beşiktaş merkez harita pini & menü görsel vitrini",
      ],
      liveHref: "/@mera-sofra",
      cloneHref: "/kayit?slug=restoran-vitrin",
    },
  };

  document.querySelectorAll("[data-sector-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      const key = tab.getAttribute("data-sector-tab");
      const d = sectorData[key];
      if (!d) return;
      document.querySelectorAll("[data-sector-tab]").forEach(function (b) {
        b.classList.toggle("active", b === tab);
      });
      const img = document.getElementById("sec-spot-img");
      const av = document.getElementById("sec-spot-avatar");
      const handle = document.getElementById("sec-spot-handle");
      const theme = document.getElementById("sec-spot-theme");
      const badge = document.getElementById("sec-spot-badge");
      const title = document.getElementById("sec-spot-title");
      const desc = document.getElementById("sec-spot-desc");
      const bullets = document.getElementById("sec-spot-bullets");
      const liveBtn = document.getElementById("sec-spot-live");
      const cloneBtn = document.getElementById("sec-spot-clone");

      if (img) { img.src = d.img; img.alt = d.imgAlt; }
      if (av) { av.src = d.avatar; av.alt = d.title; }
      if (handle) handle.textContent = d.handle;
      if (theme) theme.textContent = d.theme;
      if (badge) badge.textContent = d.badge;
      if (title) title.textContent = d.title;
      if (desc) desc.textContent = d.desc;
      if (bullets) {
        bullets.innerHTML = "";
        d.bullets.forEach(function (line) {
          bullets.appendChild(window.LL.createEl("li", "", line));
        });
      }
      if (liveBtn) liveBtn.setAttribute("href", d.liveHref);
      if (cloneBtn) cloneBtn.setAttribute("href", d.cloneHref);
    });
  });
})();
