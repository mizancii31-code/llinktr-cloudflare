/* llinktr.com Interactive Background Canvas Effects Engine (CSP-safe external script) */
(function () {
  "use strict";

  const CANVAS_EFFECTS = new Set([
    "rain",
    "touch_ripple",
    "touch_sparks",
    "aurora_mesh",
    "starfield",
    "matrix_rain",
    "floating_orbs",
    "cyber_net",
    "confetti_flow",
    "snow_crystal",
  ]);

  const PALETTE = ["#D6FF00", "#38BDF8", "#F472B6", "#A78BFA", "#34D399", "#FBBF24", "#FB7185"];

  function unmountEffect(stageEl) {
    if (!stageEl) return;
    if (typeof stageEl._llFxCleanup === "function") {
      try {
        stageEl._llFxCleanup();
      } catch (_err) {}
      stageEl._llFxCleanup = null;
    }
    const oldCanvas = stageEl.querySelector(":scope > canvas.bio-fx-canvas");
    if (oldCanvas) oldCanvas.remove();
    const oldFrontCanvas = stageEl.querySelector(":scope > canvas.bio-fx-canvas-front");
    if (oldFrontCanvas) oldFrontCanvas.remove();
  }

  function createFlakeParticle(width, height, isFront, randomY) {
    const r = isFront ? 2.1 + Math.random() * 2.9 : 1.0 + Math.random() * 2.1;
    return {
      x: Math.random() * (width + 24) - 12,
      y: randomY ? Math.random() * height : -12 - Math.random() * 28,
      r: r,
      vy: isFront ? 0.88 + Math.random() * 1.25 : 0.42 + Math.random() * 0.9,
      vxBias: (Math.random() - 0.5) * (isFront ? 0.35 : 0.2),
      sway: Math.random() * Math.PI * 2,
      swaySpeed: 0.015 + Math.random() * 0.025,
      swayAmp: isFront ? 0.55 + Math.random() * 0.65 : 0.3 + Math.random() * 0.45,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.022,
      crystal: isFront ? Math.random() < 0.36 : Math.random() < 0.14,
      alpha: isFront ? 0.68 + Math.random() * 0.28 : 0.42 + Math.random() * 0.36,
    };
  }

  function drawSnowflake(targetCtx, f, windX, isFront) {
    targetCtx.save();
    targetCtx.translate(f.x, f.y);
    targetCtx.globalAlpha = f.alpha;
    if (isFront) {
      targetCtx.shadowColor = "rgba(15, 28, 52, 0.18)";
      targetCtx.shadowBlur = 3;
      targetCtx.shadowOffsetY = 1;
    }

    if (f.crystal && f.r >= 2.2) {
      targetCtx.rotate(f.rot);
      targetCtx.strokeStyle = "rgba(255, 255, 255, 0.96)";
      targetCtx.lineWidth = Math.max(0.9, f.r * 0.26);
      targetCtx.lineCap = "round";
      const arm = f.r * 1.65;
      const twig = arm * 0.38;
      for (let a = 0; a < 6; a++) {
        targetCtx.rotate(Math.PI / 3);
        targetCtx.beginPath();
        targetCtx.moveTo(0, 0);
        targetCtx.lineTo(0, -arm);
        targetCtx.moveTo(0, -arm * 0.58);
        targetCtx.lineTo(-twig * 0.7, -arm * 0.78);
        targetCtx.moveTo(0, -arm * 0.58);
        targetCtx.lineTo(twig * 0.7, -arm * 0.78);
        targetCtx.stroke();
      }
    } else {
      const grad = targetCtx.createRadialGradient(0, 0, 0, 0, 0, f.r * 1.35);
      grad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
      grad.addColorStop(0.55, "rgba(241, 247, 255, 0.85)");
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, f.r * 1.35, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.restore();
    void windX;
  }

  function drawCornerSnow(fctx, corner) {
    const lvl = corner.state.currentLevel;
    if (lvl <= 0.03) return;
    const widthScale = 0.42 + 0.58 * lvl;
    const heightScale = 0.28 + 0.72 * lvl;
    const w = Math.min(72, Math.max(24, corner.w * corner.state.widthRatio)) * widthScale;
    const h = corner.state.maxHeight * heightScale;
    const r = Math.min(corner.r, corner.h * 0.45, w * 0.55);
    const drape = Math.min(corner.h * 0.48, Math.max(r + 4, h * 1.45)) * (0.4 + 0.6 * lvl);
    const lobeX = w * corner.state.lobeBias;

    fctx.save();
    if (corner.side === "right") {
      fctx.translate(corner.x + corner.w, corner.y);
      fctx.scale(-1, 1);
    } else {
      fctx.translate(corner.x, corner.y);
    }

    fctx.shadowColor = "rgba(15, 28, 52, 0.17)";
    fctx.shadowBlur = 4;
    fctx.shadowOffsetY = 2;

    const grad = fctx.createLinearGradient(0, -h, 0, drape);
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(0.65, "#F1F7FF");
    grad.addColorStop(1, "#DCE9F9");
    fctx.fillStyle = grad;

    fctx.beginPath();
    fctx.moveTo(-2, drape);
    fctx.bezierCurveTo(-3, Math.max(2, r * 0.35), -1, -h * 0.75, Math.max(4, r * 0.55), -h * 0.92);
    fctx.bezierCurveTo(lobeX * 0.72, -h * 1.15, lobeX * 1.28, -h * 0.96, w * 0.68, -h * 0.45);
    fctx.bezierCurveTo(w * 0.88, -h * 0.22, w * 0.98, 0, w, 2);
    fctx.bezierCurveTo(w * 0.72, h * 0.26, w * 0.34, h * 0.16, Math.max(5, r * 0.52), Math.max(4, r * 0.46));
    fctx.bezierCurveTo(2, Math.max(6, drape * 0.55), 3, drape * 0.9, -2, drape);
    fctx.closePath();
    fctx.fill();

    fctx.shadowColor = "transparent";
    fctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    fctx.lineWidth = 1;
    fctx.stroke();
    fctx.restore();
  }

  function drawCardTopSnow(fctx, stripItem) {
    const segs = stripItem.segs;
    if (!segs || !segs.length) return;
    const spanStart = stripItem.x + Math.max(4, stripItem.rTL * 0.45);
    const spanEnd = stripItem.x + stripItem.w - Math.max(4, stripItem.rTR * 0.45);
    const spanW = spanEnd - spanStart;
    if (spanW < 24) return;
    const segW = spanW / segs.length;

    let runStart = -1;
    for (let idx = 0; idx <= segs.length; idx++) {
      const active = idx < segs.length && segs[idx].currentLevel > 0.02;
      if (active && runStart === -1) {
        runStart = idx;
      } else if (!active && runStart !== -1) {
        const runEnd = idx - 1;
        const leftEdge = spanStart + runStart * segW;
        const rightEdge = spanStart + (runEnd + 1) * segW;

        fctx.save();
        fctx.shadowColor = "rgba(15, 28, 52, 0.14)";
        fctx.shadowBlur = 3;
        fctx.shadowOffsetY = 1.5;

        const grad = fctx.createLinearGradient(0, stripItem.y - 6, 0, stripItem.y + 4);
        grad.addColorStop(0, "#FFFFFF");
        grad.addColorStop(0.65, "#EDF5FF");
        grad.addColorStop(1, "#DDEAF9");
        fctx.fillStyle = grad;

        fctx.beginPath();
        fctx.moveTo(leftEdge, stripItem.y + 0.8);
        for (let s = runStart; s <= runEnd; s++) {
          const seg = segs[s];
          const cx = spanStart + (s + 0.5) * segW;
          const topY = stripItem.y - (2.1 + 2.9 * seg.currentLevel) * seg.bump;
          if (s === runStart) {
            fctx.quadraticCurveTo(leftEdge + segW * 0.18, topY, cx, topY);
          } else {
            const prevSeg = segs[s - 1];
            const prevCx = spanStart + (s - 0.5) * segW;
            const prevTopY = stripItem.y - (2.1 + 2.9 * prevSeg.currentLevel) * prevSeg.bump;
            fctx.quadraticCurveTo(prevCx, prevTopY, (prevCx + cx) / 2, (prevTopY + topY) / 2);
            if (s === runEnd) {
              fctx.quadraticCurveTo(cx, topY, rightEdge - segW * 0.14, topY);
            }
          }
        }
        if (runStart === runEnd) {
          const only = segs[runStart];
          const onlyY = stripItem.y - (2.1 + 2.9 * only.currentLevel) * only.bump;
          fctx.quadraticCurveTo(rightEdge - segW * 0.15, onlyY, rightEdge, stripItem.y + 0.8);
        } else {
          fctx.quadraticCurveTo(rightEdge, stripItem.y - 0.8, rightEdge, stripItem.y + 0.8);
        }

        for (let s = runEnd; s >= runStart; s--) {
          const seg = segs[s];
          const cx = spanStart + (s + 0.5) * segW;
          const botY = stripItem.y + 1.1 + 1.3 * seg.currentLevel;
          fctx.lineTo(cx, botY);
        }
        fctx.closePath();
        fctx.fill();

        fctx.shadowColor = "transparent";
        fctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
        fctx.lineWidth = 0.8;
        fctx.stroke();
        fctx.restore();

        runStart = -1;
      }
    }
  }

  function mountEffect(stageEl, effectName) {
    if (!stageEl) return;
    unmountEffect(stageEl);
    if (!effectName || !CANVAS_EFFECTS.has(effectName)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const isSnowEffect = effectName === "snow_crystal";

    const canvas = document.createElement("canvas");
    canvas.className = "bio-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    stageEl.insertBefore(canvas, stageEl.firstChild);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let frontCanvas = null;
    let frontCtx = null;
    if (isSnowEffect) {
      frontCanvas = document.createElement("canvas");
      frontCanvas.className = "bio-fx-canvas-front";
      frontCanvas.setAttribute("aria-hidden", "true");
      stageEl.appendChild(frontCanvas);
      frontCtx = frontCanvas.getContext("2d");
    }

    let width = 360;
    let height = 640;
    let dpr = 1;
    let domScaleX = 1;
    let domScaleY = 1;
    let rafId = 0;
    let stopped = false;

    const pointer = { x: -999, y: -999, active: false, vx: 0, vy: 0 };
    const bursts = [];
    const brushPuffs = [];
    const cardSnowProfiles = new WeakMap();
    let activeSnowCorners = [];
    let activeTopStrips = [];

    function refreshSnowCorners() {
      if (!isSnowEffect) return;
      const stageRect = stageEl.getBoundingClientRect();
      const baseW = stageEl.clientWidth || stageRect.width || 360;
      const baseH = stageEl.clientHeight || stageRect.height || 640;
      domScaleX = baseW > 0 && stageRect.width > 0 ? stageRect.width / baseW : 1;
      domScaleY = baseH > 0 && stageRect.height > 0 ? stageRect.height / baseH : 1;

      const nextCorners = [];
      const nextStrips = [];
      const cards = stageEl.querySelectorAll(".bio-card");
      cards.forEach(function (card) {
        const cr = card.getBoundingClientRect();
        const cw = cr.width / domScaleX;
        const ch = cr.height / domScaleY;
        if (cw < 80 || ch < 24) return;

        let profile = cardSnowProfiles.get(card);
        if (!profile) {
          const topSegs = [];
          for (let s = 0; s < 8; s++) {
            topSegs.push({
              targetLevel: 0.45 + Math.random() * 0.5,
              currentLevel: 0,
              bump: 0.78 + Math.random() * 0.44,
              lastWipedAt: 0,
            });
          }

          const hasCornerSnow = Math.random() < 0.58;
          const entries = [];
          if (hasCornerSnow) {
            const roll = Math.random();
            const sides = roll < 0.38 ? ["left"] : roll < 0.76 ? ["right"] : ["left", "right"];
            sides.forEach(function (side) {
              const target = 0.42 + Math.random() * 0.58;
              entries.push({
                side: side,
                targetLevel: target,
                currentLevel: 0,
                widthRatio: 0.18 + Math.random() * 0.15,
                maxHeight: 6.5 + Math.random() * 6.5,
                lobeBias: 0.36 + Math.random() * 0.28,
                lastWipedAt: 0,
              });
            });
          }
          profile = { entries: entries, topSegs: topSegs };
          cardSnowProfiles.set(card, profile);
        }

        const cx = (cr.left - stageRect.left) / domScaleX;
        const cy = (cr.top - stageRect.top) / domScaleY;
        const cs = window.getComputedStyle(card);
        const rTL = Math.min(22, Math.max(4, parseFloat(cs.borderTopLeftRadius) || 14));
        const rTR = Math.min(22, Math.max(4, parseFloat(cs.borderTopRightRadius) || 14));

        nextStrips.push({
          x: cx,
          y: cy,
          w: cw,
          h: ch,
          rTL: rTL,
          rTR: rTR,
          segs: profile.topSegs,
        });

        profile.entries.forEach(function (entry) {
          nextCorners.push({
            x: cx,
            y: cy,
            w: cw,
            h: ch,
            r: entry.side === "left" ? rTL : rTR,
            side: entry.side,
            state: entry,
          });
        });
      });
      activeSnowCorners = nextCorners;
      activeTopStrips = nextStrips;
    }

    function resize() {
      const rect = stageEl.getBoundingClientRect();
      const baseW = stageEl.clientWidth || rect.width || 360;
      const baseH = stageEl.clientHeight || rect.height || 640;
      width = Math.max(120, Math.round(baseW));
      height = Math.max(200, Math.round(baseH));
      domScaleX = baseW > 0 && rect.width > 0 ? rect.width / baseW : 1;
      domScaleY = baseH > 0 && rect.height > 0 ? rect.height / baseH : 1;

      const maxDpr = height > 2200 ? 1.5 : 2;
      dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
      const bufW = Math.min(4096, Math.max(1, Math.round(width * dpr)));
      const bufH = Math.min(4096, Math.max(1, Math.round(height * dpr)));
      const sx = bufW / width;
      const sy = bufH / height;

      canvas.width = bufW;
      canvas.height = bufH;
      ctx.setTransform(sx, 0, 0, sy, 0, 0);

      if (frontCanvas && frontCtx) {
        frontCanvas.width = bufW;
        frontCanvas.height = bufH;
        frontCtx.setTransform(sx, 0, 0, sy, 0, 0);
        refreshSnowCorners();
      }
    }
    resize();

    let ro = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(resize);
      ro.observe(stageEl);
    } else {
      window.addEventListener("resize", resize);
    }

    let mo = null;
    if (isSnowEffect && "MutationObserver" in window) {
      mo = new MutationObserver(function () {
        refreshSnowCorners();
      });
      mo.observe(stageEl, { childList: true, subtree: true });
    }

    function spawnBrushPuffs(nx, ny, vx, vy, count) {
      for (let p = 0; p < count; p++) {
        brushPuffs.push({
          x: nx + (Math.random() - 0.5) * 14,
          y: ny + (Math.random() - 0.5) * 10,
          vx: Math.max(-4.5, Math.min(4.5, vx * 0.22 + (Math.random() - 0.5) * 2.2)),
          vy: Math.max(-3.5, Math.min(2.5, vy * 0.16 - 0.5 - Math.random() * 1.4)),
          r: 1.4 + Math.random() * 2.3,
          alpha: 0.92,
        });
      }
      while (brushPuffs.length > 96) brushPuffs.shift();
    }

    function wipeSnowAt(nx, ny, vx, vy, wipeStrength) {
      if (!isSnowEffect) return;
      const now = performance.now();

      for (let i = 0; i < activeTopStrips.length; i++) {
        const st = activeTopStrips[i];
        if (ny < st.y - 18 || ny > st.y + 18 || nx < st.x - 16 || nx > st.x + st.w + 16) continue;
        const spanStart = st.x + Math.max(4, st.rTL * 0.45);
        const spanEnd = st.x + st.w - Math.max(4, st.rTR * 0.45);
        const segW = Math.max(8, (spanEnd - spanStart) / st.segs.length);
        let wipedAny = false;
        for (let s = 0; s < st.segs.length; s++) {
          const seg = st.segs[s];
          if (seg.currentLevel <= 0.02) continue;
          const sLeft = spanStart + s * segW - 16;
          const sRight = spanStart + (s + 1) * segW + 16;
          if (nx >= sLeft && nx <= sRight) {
            seg.currentLevel = Math.max(0, seg.currentLevel - wipeStrength);
            seg.lastWipedAt = now;
            wipedAny = true;
          }
        }
        if (wipedAny) spawnBrushPuffs(nx, ny, vx, vy, wipeStrength >= 0.28 ? 4 : 2);
      }

      for (let i = 0; i < activeSnowCorners.length; i++) {
        const c = activeSnowCorners[i];
        if (c.state.currentLevel <= 0.02) continue;
        const w = Math.min(72, Math.max(24, c.w * c.state.widthRatio));
        const h = c.state.maxHeight;
        const hitLeft = c.side === "left" ? c.x - 18 : c.x + c.w - w - 18;
        const hitRight = c.side === "left" ? c.x + w + 18 : c.x + c.w + 18;
        const hitTop = c.y - h - 18;
        const hitBottom = c.y + Math.min(c.h * 0.5, 28) + 18;

        if (nx >= hitLeft && nx <= hitRight && ny >= hitTop && ny <= hitBottom) {
          c.state.currentLevel = Math.max(0, c.state.currentLevel - wipeStrength);
          c.state.lastWipedAt = now;
          spawnBrushPuffs(nx, ny, vx, vy, wipeStrength >= 0.28 ? 6 : 3);
        }
      }
    }

    function addBurst(x, y, forceCount) {
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      if (effectName === "touch_ripple" || effectName === "rain") {
        bursts.push({ kind: "ripple", x: x, y: y, r: 4, maxR: 62 + Math.random() * 44, alpha: 0.9, color: color });
        if (bursts.length > 36) bursts.shift();
      } else {
        const count = forceCount || 5;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 0.8 + Math.random() * 2.8;
          bursts.push({
            kind: "spark",
            x: x,
            y: y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.6,
            r: 2 + Math.random() * 2.8,
            alpha: 1,
            color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
          });
        }
        while (bursts.length > 90) bursts.shift();
      }
    }

    let lastMoveStamp = 0;
    function onPointerMove(e) {
      const rect = stageEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / (domScaleX || 1);
      const ny = (e.clientY - rect.top) / (domScaleY || 1);
      pointer.vx = nx - (pointer.x < 0 ? nx : pointer.x);
      pointer.vy = ny - (pointer.y < 0 ? ny : pointer.y);
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;

      if (isSnowEffect) {
        const speed = Math.hypot(pointer.vx, pointer.vy);
        wipeSnowAt(nx, ny, pointer.vx, pointer.vy, Math.min(0.42, 0.16 + speed * 0.014));
      }

      const now = performance.now();
      if (now - lastMoveStamp > 48) {
        lastMoveStamp = now;
        if (effectName === "touch_ripple" || effectName === "touch_sparks" || effectName === "rain") {
          addBurst(nx, ny, effectName === "touch_sparks" ? 4 : 1);
        }
      }
    }

    function onPointerDown(e) {
      const rect = stageEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / (domScaleX || 1);
      const ny = (e.clientY - rect.top) / (domScaleY || 1);
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
      if (isSnowEffect) {
        wipeSnowAt(nx, ny, 0, -1.2, 0.34);
      } else {
        addBurst(nx, ny, 10);
      }
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    stageEl.addEventListener("pointermove", onPointerMove, { passive: true });
    stageEl.addEventListener("pointerdown", onPointerDown, { passive: true });
    stageEl.addEventListener("pointerleave", onPointerLeave, { passive: true });

    // Initialize effect state particles
    const items = [];
    const frontItems = [];
    if (effectName === "rain") {
      for (let i = 0; i < 64; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          len: 12 + Math.random() * 22,
          vy: 5 + Math.random() * 5.5,
          vx: -0.9,
          color: i % 5 === 0 ? "#D6FF00" : (i % 3 === 0 ? "#F472B6" : "#38BDF8"),
          alpha: 0.35 + Math.random() * 0.45,
        });
      }
    } else if (effectName === "starfield") {
      for (let i = 0; i < 72; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.8 + Math.random() * 2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.02 + Math.random() * 0.04,
          color: i % 6 === 0 ? "#D6FF00" : (i % 4 === 0 ? "#A5F3FC" : "#FFFFFF"),
        });
      }
    } else if (effectName === "matrix_rain") {
      const cols = Math.max(10, Math.floor(width / 18));
      for (let i = 0; i < cols; i++) {
        items.push({
          x: i * 18 + 8,
          y: Math.random() * height,
          vy: 2 + Math.random() * 3.5,
          color: i % 4 === 0 ? "#38BDF8" : "#D6FF00",
        });
      }
    } else if (effectName === "floating_orbs" || effectName === "aurora_mesh") {
      const count = effectName === "aurora_mesh" ? 7 : 18;
      for (let i = 0; i < count; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: effectName === "aurora_mesh" ? 90 + Math.random() * 80 : 12 + Math.random() * 26,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8,
          color: PALETTE[i % PALETTE.length],
        });
      }
    } else if (effectName === "cyber_net") {
      for (let i = 0; i < 30; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.85,
          vy: (Math.random() - 0.5) * 0.85,
          color: i % 4 === 0 ? "#D6FF00" : "#38BDF8",
        });
      }
    } else if (effectName === "confetti_flow") {
      for (let i = 0; i < 42; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 4 + Math.random() * 5,
          vy: 1.1 + Math.random() * 1.8,
          sway: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI,
          color: PALETTE[i % PALETTE.length],
        });
      }
    } else if (isSnowEffect) {
      const areaFactor = Math.max(1, Math.min(2.4, (width * height) / 360000));
      const backCount = Math.min(210, Math.max(84, Math.round(92 * areaFactor)));
      const frontCount = Math.min(105, Math.max(42, Math.round(46 * areaFactor)));
      for (let i = 0; i < backCount; i++) {
        items.push(createFlakeParticle(width, height, false, true));
      }
      for (let i = 0; i < frontCount; i++) {
        frontItems.push(createFlakeParticle(width, height, true, true));
      }
      refreshSnowCorners();
    } else if (effectName === "touch_ripple" || effectName === "touch_sparks") {
      for (let i = 0; i < 16; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.6,
          vy: (Math.random() - 0.5) * 0.6,
          phase: Math.random() * 6,
          color: PALETTE[i % PALETTE.length],
        });
      }
    }

    let frame = 0;
    const MATRIX_CHARS = "01✦◈⚡◆LLINKTR";

    function tick() {
      if (stopped) return;
      frame++;
      ctx.clearRect(0, 0, width, height);
      if (frontCtx) frontCtx.clearRect(0, 0, width, height);

      if (effectName === "rain") {
        ctx.lineCap = "round";
        for (let i = 0; i < items.length; i++) {
          const d = items[i];
          ctx.strokeStyle = d.color;
          ctx.globalAlpha = d.alpha;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.x + d.vx * 2, d.y + d.len);
          ctx.stroke();
          d.x += d.vx;
          d.y += d.vy;
          if (d.y > height + 20) {
            d.y = -20;
            d.x = Math.random() * (width + 40);
          }
          if (pointer.active && Math.hypot(d.x - pointer.x, d.y - pointer.y) < 38 && Math.random() < 0.14) {
            addBurst(d.x, d.y, 1);
            d.y = -15;
          }
        }
      } else if (effectName === "aurora_mesh") {
        for (let i = 0; i < items.length; i++) {
          const o = items[i];
          o.x += o.vx + (pointer.active ? (pointer.x - o.x) * 0.004 : 0);
          o.y += o.vy + (pointer.active ? (pointer.y - o.y) * 0.004 : 0);
          if (o.x < -80 || o.x > width + 80) o.vx *= -1;
          if (o.y < -80 || o.y > height + 80) o.vy *= -1;
          const g = ctx.createRadialGradient(o.x, o.y, 8, o.x, o.y, o.r);
          g.addColorStop(0, o.color);
          g.addColorStop(1, "transparent");
          ctx.globalAlpha = 0.24;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effectName === "floating_orbs") {
        for (let i = 0; i < items.length; i++) {
          const o = items[i];
          if (pointer.active) {
            const dx = o.x - pointer.x;
            const dy = o.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 110 && dist > 1) {
              o.x += (dx / dist) * 2.2;
              o.y += (dy / dist) * 2.2;
            }
          }
          o.x += o.vx;
          o.y += o.vy;
          if (o.x < 0 || o.x > width) o.vx *= -1;
          if (o.y < 0 || o.y > height) o.vy *= -1;
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = o.color;
          ctx.beginPath();
          ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effectName === "starfield") {
        const px = pointer.active ? (pointer.x - width / 2) * 0.02 : 0;
        const py = pointer.active ? (pointer.y - height / 2) * 0.02 : 0;
        for (let i = 0; i < items.length; i++) {
          const s = items[i];
          s.phase += s.speed;
          ctx.globalAlpha = 0.25 + 0.65 * Math.abs(Math.sin(s.phase));
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc((s.x + px + width) % width, (s.y + py + height) % height, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effectName === "matrix_rain") {
        ctx.font = "600 12px ui-monospace, monospace";
        for (let i = 0; i < items.length; i++) {
          const m = items[i];
          const ch = MATRIX_CHARS[(frame + i) % MATRIX_CHARS.length];
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = m.color;
          ctx.fillText(ch, m.x, m.y);
          m.y += m.vy;
          if (m.y > height + 16) m.y = -12;
        }
      } else if (effectName === "cyber_net") {
        ctx.lineWidth = 1;
        for (let i = 0; i < items.length; i++) {
          const a = items[i];
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
          ctx.globalAlpha = 0.7;
          ctx.fillStyle = a.color;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
          for (let j = i + 1; j < items.length; j++) {
            const b = items[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < 95) {
              ctx.globalAlpha = (1 - dist / 95) * 0.35;
              ctx.strokeStyle = "#38BDF8";
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
          if (pointer.active) {
            const pd = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (pd < 125) {
              ctx.globalAlpha = (1 - pd / 125) * 0.65;
              ctx.strokeStyle = "#D6FF00";
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.stroke();
            }
          }
        }
      } else if (effectName === "confetti_flow") {
        for (let i = 0; i < items.length; i++) {
          const p = items[i];
          p.sway += 0.03;
          p.y += p.vy;
          p.x += Math.sin(p.sway) * 0.75 + (pointer.active ? (pointer.vx || 0) * 0.03 : 0);
          if (p.y > height + 16) {
            p.y = -12;
            p.x = Math.random() * width;
          }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + p.sway);
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r * 0.55);
          ctx.restore();
        }
      } else if (isSnowEffect) {
        if (frame % 60 === 0) refreshSnowCorners();
        const now = performance.now();
        const wind = Math.sin(frame * 0.008) * 0.42 + Math.cos(frame * 0.0031) * 0.22;

        // Back layer: falls behind buttons & cards
        for (let i = 0; i < items.length; i++) {
          const f = items[i];
          f.sway += f.swaySpeed;
          f.rot += f.rotSpeed;
          f.y += f.vy;
          f.x += f.vxBias + wind * 0.72 + Math.sin(f.sway) * f.swayAmp + (pointer.active ? (pointer.vx || 0) * 0.014 : 0);
          if (f.y > height + 14) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x < -14) f.x = width + 14;
          else if (f.x > width + 14) f.x = -14;
          drawSnowflake(ctx, f, wind, false);
        }

        // Front layer: falls in front of buttons/cards + thin top-edge snow + random corner drifts + wipe regrowth
        if (frontCtx) {
          for (let i = 0; i < activeTopStrips.length; i++) {
            const st = activeTopStrips[i];
            for (let s = 0; s < st.segs.length; s++) {
              const seg = st.segs[s];
              if (seg.currentLevel < seg.targetLevel && (seg.lastWipedAt === 0 || now - seg.lastWipedAt > 5000)) {
                seg.currentLevel = Math.min(seg.targetLevel, seg.currentLevel + 0.00055);
              }
            }
            drawCardTopSnow(frontCtx, st);
          }

          for (let i = 0; i < activeSnowCorners.length; i++) {
            const corner = activeSnowCorners[i];
            if (
              corner.state.currentLevel < corner.state.targetLevel &&
              (corner.state.lastWipedAt === 0 || now - corner.state.lastWipedAt > 5000)
            ) {
              corner.state.currentLevel = Math.min(corner.state.targetLevel, corner.state.currentLevel + 0.00055);
            }
            drawCornerSnow(frontCtx, corner);
          }

          for (let i = 0; i < frontItems.length; i++) {
            const f = frontItems[i];
            f.sway += f.swaySpeed;
            f.rot += f.rotSpeed;
            f.y += f.vy;
            f.x += f.vxBias + wind * 1.32 + Math.sin(f.sway) * f.swayAmp + (pointer.active ? (pointer.vx || 0) * 0.025 : 0);
            if (f.y > height + 18) {
              f.y = -14;
              f.x = Math.random() * width;
            }
            if (f.x < -16) f.x = width + 16;
            else if (f.x > width + 16) f.x = -16;

            for (let t = 0; t < activeTopStrips.length; t++) {
              const st = activeTopStrips[t];
              if (Math.abs(f.y - st.y) > 3.5 || f.x < st.x || f.x > st.x + st.w) continue;
              const spanStart = st.x + Math.max(4, st.rTL * 0.45);
              const spanEnd = st.x + st.w - Math.max(4, st.rTR * 0.45);
              const segW = Math.max(8, (spanEnd - spanStart) / st.segs.length);
              const sIdx = Math.max(0, Math.min(st.segs.length - 1, Math.floor((f.x - spanStart) / segW)));
              const seg = st.segs[sIdx];
              if (seg && seg.currentLevel < seg.targetLevel && (seg.lastWipedAt === 0 || now - seg.lastWipedAt > 5000)) {
                seg.currentLevel = Math.min(seg.targetLevel, seg.currentLevel + 0.006);
              }
            }

            for (let c = 0; c < activeSnowCorners.length; c++) {
              const corner = activeSnowCorners[c];
              if (
                corner.state.currentLevel >= corner.state.targetLevel ||
                (corner.state.lastWipedAt !== 0 && now - corner.state.lastWipedAt <= 5000)
              ) {
                continue;
              }
              const cw = Math.min(72, Math.max(24, corner.w * corner.state.widthRatio));
              const cx = corner.side === "left" ? corner.x + cw * 0.5 : corner.x + corner.w - cw * 0.5;
              if (Math.abs(f.x - cx) < cw * 0.65 && Math.abs(f.y - corner.y) < 4) {
                corner.state.currentLevel = Math.min(corner.state.targetLevel, corner.state.currentLevel + 0.005);
              }
            }
            drawSnowflake(frontCtx, f, wind, true);
          }

          for (let i = brushPuffs.length - 1; i >= 0; i--) {
            const bp = brushPuffs[i];
            bp.x += bp.vx;
            bp.y += bp.vy;
            bp.vy += 0.11;
            bp.vx *= 0.97;
            bp.alpha *= 0.94;
            frontCtx.save();
            frontCtx.globalAlpha = Math.max(0, bp.alpha);
            frontCtx.fillStyle = "#FFFFFF";
            frontCtx.shadowColor = "rgba(15, 28, 52, 0.16)";
            frontCtx.shadowBlur = 2;
            frontCtx.beginPath();
            frontCtx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
            frontCtx.fill();
            frontCtx.restore();
            if (bp.alpha < 0.05 || bp.y > height + 20) brushPuffs.splice(i, 1);
          }
          frontCtx.globalAlpha = 1;
        }
      } else if (effectName === "touch_ripple" || effectName === "touch_sparks") {
        if (effectName === "touch_ripple" && frame % 58 === 0) {
          addBurst(Math.random() * width, Math.random() * height, 1);
        }
        for (let i = 0; i < items.length; i++) {
          const f = items[i];
          f.phase += 0.04;
          f.x += f.vx;
          f.y += f.vy;
          if (f.x < 0 || f.x > width) f.vx *= -1;
          if (f.y < 0 || f.y > height) f.vy *= -1;
          ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(f.phase));
          ctx.fillStyle = f.color;
          ctx.beginPath();
          ctx.arc(f.x, f.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pointer burst rings & sparks (always active on touch/move)
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        if (b.kind === "ripple") {
          b.r += 1.65;
          b.alpha *= 0.96;
          ctx.globalAlpha = Math.max(0, b.alpha);
          ctx.strokeStyle = b.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.stroke();
          if (b.r > b.maxR || b.alpha < 0.04) bursts.splice(i, 1);
        } else {
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.06;
          b.alpha *= 0.94;
          ctx.globalAlpha = Math.max(0, b.alpha);
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          if (b.alpha < 0.05) bursts.splice(i, 1);
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);

    stageEl._llFxCleanup = function () {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (ro) ro.disconnect();
      else window.removeEventListener("resize", resize);
      if (mo) mo.disconnect();
      stageEl.removeEventListener("pointermove", onPointerMove);
      stageEl.removeEventListener("pointerdown", onPointerDown);
      stageEl.removeEventListener("pointerleave", onPointerLeave);
    };
  }

  function scanAll() {
    document.querySelectorAll(".bio-stage[data-bio-effect]").forEach(function (el) {
      const fx = el.getAttribute("data-bio-effect") || "static";
      mountEffect(el, fx);
    });
  }

  window.LLBioEffects = {
    mount: mountEffect,
    unmount: unmountEffect,
    scan: scanAll,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scanAll);
  } else {
    scanAll();
  }
})();
