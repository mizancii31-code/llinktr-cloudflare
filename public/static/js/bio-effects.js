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
  }

  function mountEffect(stageEl, effectName) {
    if (!stageEl) return;
    unmountEffect(stageEl);
    if (!effectName || !CANVAS_EFFECTS.has(effectName)) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.className = "bio-fx-canvas";
    canvas.setAttribute("aria-hidden", "true");
    stageEl.insertBefore(canvas, stageEl.firstChild);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 360;
    let height = 640;
    let dpr = 1;
    let rafId = 0;
    let stopped = false;

    const pointer = { x: -999, y: -999, active: false, vx: 0, vy: 0 };
    const bursts = [];

    function resize() {
      const rect = stageEl.getBoundingClientRect();
      width = Math.max(120, Math.round(rect.width || stageEl.clientWidth || 360));
      height = Math.max(200, Math.round(rect.height || stageEl.clientHeight || 640));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    let ro = null;
    if ("ResizeObserver" in window) {
      ro = new ResizeObserver(resize);
      ro.observe(stageEl);
    } else {
      window.addEventListener("resize", resize);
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
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      pointer.vx = nx - (pointer.x < 0 ? nx : pointer.x);
      pointer.vy = ny - (pointer.y < 0 ? ny : pointer.y);
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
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
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      pointer.x = nx;
      pointer.y = ny;
      pointer.active = true;
      addBurst(nx, ny, 10);
    }

    function onPointerLeave() {
      pointer.active = false;
    }

    stageEl.addEventListener("pointermove", onPointerMove, { passive: true });
    stageEl.addEventListener("pointerdown", onPointerDown, { passive: true });
    stageEl.addEventListener("pointerleave", onPointerLeave, { passive: true });

    // Initialize effect state particles
    const items = [];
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
    } else if (effectName === "confetti_flow" || effectName === "snow_crystal") {
      const isSnow = effectName === "snow_crystal";
      const total = isSnow ? 52 : 42;
      for (let i = 0; i < total; i++) {
        items.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: isSnow ? 1.5 + Math.random() * 2.8 : 4 + Math.random() * 5,
          vy: isSnow ? 0.7 + Math.random() * 1.4 : 1.1 + Math.random() * 1.8,
          sway: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI,
          color: isSnow ? "#FFFFFF" : PALETTE[i % PALETTE.length],
        });
      }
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
      } else if (effectName === "confetti_flow" || effectName === "snow_crystal") {
        const isSnow = effectName === "snow_crystal";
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
          ctx.globalAlpha = isSnow ? 0.65 : 0.72;
          ctx.fillStyle = p.color;
          if (isSnow) {
            ctx.beginPath();
            ctx.arc(0, 0, p.r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r * 0.55);
          }
          ctx.restore();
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
