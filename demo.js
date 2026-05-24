/* ───────────────────────────────────────────────────────────
   JEPA Interactive Demo — All JavaScript Visualizations
   Donia Bahloul & Amin Frikha | Meta AI Research Tutorial
   ─────────────────────────────────────────────────────────── */

"use strict";

// ── HERO CANVAS (animated particle network) ────────────────
(function initHeroCanvas() {
  const canvas = document.getElementById("hero-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  let W, H, particles;

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }

  function makeParticles() {
    particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - .5) * .4,
      vy: (Math.random() - .5) * .4,
      r: Math.random() * 2 + 1,
      hue: Math.random() * 60 + 200  // indigo-to-cyan range
    }));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // gradient background overlay
    const grad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W,H)*0.8);
    grad.addColorStop(0, "rgba(108,99,255,0.08)");
    grad.addColorStop(1, "rgba(10,11,15,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // draw edges
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const p = particles[i], q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 140) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(108,99,255,${0.15 * (1 - d/140)})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }

    // draw particles
    particles.forEach(p => {
      ctx.beginPath();
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2);
      g.addColorStop(0, `hsla(${p.hue}, 80%, 70%, 0.9)`);
      g.addColorStop(1, `hsla(${p.hue}, 80%, 70%, 0)`);
      ctx.fillStyle = g;
      ctx.arc(p.x, p.y, p.r * 2, 0, Math.PI * 2);
      ctx.fill();

      // move
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    });

    requestAnimationFrame(draw);
  }

  resize();
  makeParticles();
  draw();
  window.addEventListener("resize", () => { resize(); makeParticles(); });
})();

// ── NAVBAR scroll effect ───────────────────────────────────
window.addEventListener("scroll", () => {
  document.getElementById("navbar").classList.toggle("scrolled", window.scrollY > 40);
});

// ── INTERSECTION OBSERVER for step cards ──────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = "1";
      e.target.style.transform = "translateY(0)";
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll(".step-card, .app-card, .takeaway-card, .wm-node").forEach(el => {
  el.style.opacity = "0";
  el.style.transform = "translateY(24px)";
  el.style.transition = "opacity .5s ease, transform .5s ease";
  observer.observe(el);
});

// ── LIVE DEMO (Image Masking + JEPA Prediction) ────────────
(function initDemo() {
  const inputCanvas = document.getElementById("input-grid");
  const ctxC        = document.getElementById("ctx-canvas");
  const maeCanvas   = document.getElementById("mae-canvas");
  if (!inputCanvas) return;

  const ic  = inputCanvas.getContext("2d");
  const cc  = ctxC.getContext("2d");
  const mc  = maeCanvas.getContext("2d");

  const GRID = 8;   // 8×8 patches
  const CELL = 40;  // px per patch

  // ── IMAGE CONCEPTS ──
  const IMAGES = [
    {
      name: "Dog in Park",
      patches: [
        [0,1,1,0,0,0,1,0],[0,1,2,1,0,1,2,0],[0,2,2,2,1,2,2,0],
        [1,2,2,2,2,2,2,1],[1,3,2,3,3,2,3,1],[3,3,3,3,3,3,3,3],
        [3,3,4,3,3,4,3,3],[3,4,4,3,3,4,4,3]
      ],
      palette: ["#0a0b0f","#8B6914","#c49a2b","#4ade80","#2d5a27"],
      concepts: ["fur texture","animal face","grassy ground","warm brown","outdoor scene"]
    },
    {
      name: "Medical Scan",
      patches: [
        [0,0,1,1,1,1,0,0],[0,1,2,2,2,2,1,0],[1,2,3,3,3,3,2,1],
        [1,2,3,4,4,3,2,1],[1,2,3,4,4,3,2,1],[1,2,3,3,3,3,2,1],
        [0,1,2,2,2,2,1,0],[0,0,1,1,1,1,0,0]
      ],
      palette: ["#0a0b0f","#1a2040","#1e3a70","#2563eb","#60a5fa"],
      concepts: ["organ boundary","tissue region","echo signal","anatomical structure","hypoechoic area"]
    },
    {
      name: "City Street",
      patches: [
        [1,1,2,2,2,2,1,1],[1,2,2,3,3,2,2,1],[0,2,3,3,3,3,2,0],
        [0,0,2,2,2,2,0,0],[4,4,4,4,4,4,4,4],[4,4,4,4,4,4,4,4],
        [3,3,5,5,5,5,3,3],[3,5,5,5,5,5,5,3]
      ],
      palette: ["#0a0b0f","#374151","#6b7280","#93c5fd","#1f2937","#6366f1"],
      concepts: ["sky","building facade","window","road surface","urban scene","pavement"]
    }
  ];

  let currentImage = 0;
  let mask = Array.from({length: GRID}, () => new Array(GRID).fill(false));
  let isDrawing = false;

  function drawGrid() {
    const img = IMAGES[currentImage];
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const colorIdx = img.patches[r][c];
        ic.fillStyle = img.palette[colorIdx];
        ic.fillRect(c * CELL, r * CELL, CELL, CELL);

        // add noise grain for realism
        for (let n = 0; n < 20; n++) {
          ic.fillStyle = `rgba(255,255,255,${Math.random()*0.03})`;
          ic.fillRect(c*CELL + Math.random()*CELL, r*CELL + Math.random()*CELL, 2, 2);
        }

        // patch border
        ic.strokeStyle = "rgba(0,0,0,0.3)";
        ic.lineWidth = 0.5;
        ic.strokeRect(c * CELL, r * CELL, CELL, CELL);

        // mask overlay
        if (mask[r][c]) {
          ic.fillStyle = "rgba(248,113,113,0.75)";
          ic.fillRect(c * CELL, r * CELL, CELL, CELL);
          ic.fillStyle = "rgba(255,255,255,0.4)";
          ic.font = "18px Inter";
          ic.textAlign = "center";
          ic.textBaseline = "middle";
          ic.fillText("?", c*CELL + CELL/2, r*CELL + CELL/2);
        }
      }
    }
  }

  function drawCtxEmbedding() {
    cc.clearRect(0, 0, ctxC.width, ctxC.height);
    const img = IMAGES[currentImage];
    const bars = 12;
    const bw = ctxC.width / bars;
    for (let i = 0; i < bars; i++) {
      // simulate embedding dimension values
      const h = 20 + Math.random() * (ctxC.height - 30);
      const hue = 230 + i * 5;
      cc.fillStyle = `hsl(${hue}, 70%, 55%)`;
      cc.fillRect(i * bw + 2, ctxC.height - h, bw - 4, h);

      // label
      cc.fillStyle = "rgba(255,255,255,0.4)";
      cc.font = "9px JetBrains Mono";
      cc.textAlign = "center";
      cc.fillText(`d${i}`, i*bw + bw/2, ctxC.height - h - 4);
    }
    cc.fillStyle = "rgba(255,255,255,0.12)";
    cc.font = "10px Inter";
    cc.textAlign = "left";
    cc.fillText("Feature embedding (768-dim → projected)", 4, 12);
  }

  function drawMAE() {
    mc.clearRect(0, 0, maeCanvas.width, maeCanvas.height);
    const img = IMAGES[currentImage];
    const cell = Math.floor(maeCanvas.width / GRID);
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (mask[r][c]) {
          // MAE tries to reconstruct pixels — show blurry/noisy attempt
          const colorIdx = img.patches[r][c];
          const base = img.palette[colorIdx];
          mc.fillStyle = base + "99";
          mc.fillRect(c*cell, r*cell, cell, cell);
          // overlay noisy pixels
          for (let n = 0; n < 30; n++) {
            mc.fillStyle = `rgba(${Math.random()*255|0},${Math.random()*255|0},${Math.random()*255|0},0.3)`;
            mc.fillRect(c*cell + Math.random()*cell, r*cell + Math.random()*cell, 2, 2);
          }
          // show "computing pixels" indicator
          mc.strokeStyle = "rgba(251,146,60,0.5)";
          mc.lineWidth = 1;
          mc.strokeRect(c*cell, r*cell, cell, cell);
        } else {
          const colorIdx = img.patches[r][c];
          mc.fillStyle = img.palette[colorIdx] + "88";
          mc.fillRect(c*cell, r*cell, cell, cell);
        }
      }
    }
    mc.fillStyle = "rgba(251,146,60,0.7)";
    mc.font = "10px Inter";
    mc.textAlign = "center";
    mc.fillText("MAE reconstructing pixel values... 🎨", maeCanvas.width/2, maeCanvas.height - 8);
  }

  function updatePrediction() {
    const maskedCount = mask.flat().filter(Boolean).length;
    const loading = document.getElementById("pred-loading");
    const result  = document.getElementById("pred-result");
    const tags    = document.getElementById("pred-tags");
    const conf    = document.getElementById("pred-confidence");

    if (maskedCount === 0) {
      loading.style.display = "block";
      result.style.display  = "none";
      loading.textContent   = "🔮 Mask some patches to see JEPA predict...";
      return;
    }

    loading.style.display = "none";
    result.style.display  = "flex";

    const img = IMAGES[currentImage];
    // pick relevant concepts based on masked patches
    const maskedConcepts = [];
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        if (mask[r][c]) {
          const colorIdx = img.patches[r][c];
          const concept = img.concepts[colorIdx % img.concepts.length];
          if (!maskedConcepts.includes(concept)) maskedConcepts.push(concept);
        }
      }
    }

    const confidences = maskedConcepts.map(() => Math.floor(Math.random()*20 + 75));
    tags.innerHTML = maskedConcepts.map((c, i) =>
      `<div class="pred-tag">🏷️ ${c} <span class="conf">${confidences[i]}%</span></div>`
    ).join("");

    const avg = (confidences.reduce((a,b) => a+b, 0) / confidences.length).toFixed(0);
    conf.textContent = `Overall prediction confidence: ${avg}% | Masked patches: ${maskedCount}/${GRID*GRID}`;
  }

  // ── event handlers ──
  function getCellFromEvent(e) {
    const rect = inputCanvas.getBoundingClientRect();
    const scaleX = inputCanvas.width / rect.width;
    const scaleY = inputCanvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    return { r: Math.floor(y / CELL), c: Math.floor(x / CELL) };
  }

  function toggleCell(e) {
    const {r, c} = getCellFromEvent(e);
    if (r < 0 || r >= GRID || c < 0 || c >= GRID) return;
    mask[r][c] = !mask[r][c];
    drawGrid();
    drawCtxEmbedding();
    drawMAE();
    updatePrediction();
  }

  inputCanvas.addEventListener("mousedown", (e) => { isDrawing = true; toggleCell(e); });
  inputCanvas.addEventListener("mousemove", (e) => {
    if (!isDrawing) return;
    const {r, c} = getCellFromEvent(e);
    if (r >= 0 && r < GRID && c >= 0 && c < GRID && !mask[r][c]) {
      mask[r][c] = true;
      drawGrid(); drawCtxEmbedding(); drawMAE(); updatePrediction();
    }
  });
  window.addEventListener("mouseup", () => { isDrawing = false; });

  document.getElementById("btn-random").addEventListener("click", () => {
    currentImage = (currentImage + 1) % IMAGES.length;
    mask = Array.from({length: GRID}, () => new Array(GRID).fill(false));
    drawGrid(); drawCtxEmbedding(); drawMAE(); updatePrediction();
    document.getElementById("pred-loading").textContent = `✅ Switched to: ${IMAGES[currentImage].name} — click to mask patches`;
    document.getElementById("pred-loading").style.display = "block";
    document.getElementById("pred-result").style.display = "none";
  });

  document.getElementById("btn-clear-mask").addEventListener("click", () => {
    mask = Array.from({length: GRID}, () => new Array(GRID).fill(false));
    drawGrid(); drawCtxEmbedding(); drawMAE(); updatePrediction();
  });

  // init
  drawGrid();
  drawCtxEmbedding();
  drawMAE();
})();

// ── RADAR CHART ────────────────────────────────────────────
(function initRadar() {
  const canvas = document.getElementById("radar-chart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const cx = W/2, cy = H/2, R = 140;

  const axes = ["Rich Representation","Efficiency","No Manual Setup","Stability","Scalability"];
  const models = [
    { name: "Contrastive",        color: "#f87171", values: [0.65, 0.5, 0.3, 0.6, 0.55] },
    { name: "Masked Autoencoder", color: "#fb923c", values: [0.6, 0.55, 0.85, 0.75, 0.7] },
    { name: "JEPA",               color: "#6c63ff", values: [0.92, 0.88, 0.9, 0.9, 0.85] }
  ];

  const N = axes.length;
  const angleStep = (Math.PI * 2) / N;

  function getPoint(i, val) {
    const angle = i * angleStep - Math.PI/2;
    return { x: cx + Math.cos(angle) * R * val, y: cy + Math.sin(angle) * R * val };
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    // grid rings
    [0.25, 0.5, 0.75, 1].forEach(frac => {
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const p = getPoint(i, frac);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    // axis lines + labels
    axes.forEach((label, i) => {
      const end = getPoint(i, 1);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.stroke();

      const lp = getPoint(i, 1.18);
      ctx.fillStyle = "#9b9cc4";
      ctx.font = "11px Inter";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, lp.x, lp.y);
    });

    // model areas
    models.forEach(m => {
      ctx.beginPath();
      m.values.forEach((v, i) => {
        const p = getPoint(i, v);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fillStyle = m.color + "28";
      ctx.strokeStyle = m.color;
      ctx.lineWidth = 2;
      ctx.fill();
      ctx.stroke();

      // dots
      m.values.forEach((v, i) => {
        const p = getPoint(i, v);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI*2);
        ctx.fillStyle = m.color;
        ctx.fill();
      });
    });
  }

  draw();

  // legend
  const legend = document.getElementById("radar-legend");
  if (legend) {
    legend.innerHTML = models.map(m =>
      `<div class="legend-item">
        <div class="legend-dot" style="background:${m.color}"></div>
        <span>${m.name}</span>
      </div>`
    ).join("");
  }
})();

// ── SMOOTH SCROLL for nav links ────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener("click", e => {
    e.preventDefault();
    const target = document.querySelector(a.getAttribute("href"));
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// ── ARCHITECTURE diagram hover animation ──────────────────
["ctx-encoder","predictor","target-encoder"].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("mouseenter", () => {
      el.style.transform = "scale(1.04)";
      el.style.transition = "transform .2s";
    });
    el.addEventListener("mouseleave", () => { el.style.transform = ""; });
  }
});

console.log(`
╔══════════════════════════════════════════════╗
║   JEPA Interactive Demo — Loaded ✓           ║
║   Presenters: Donia Bahloul & Amin Frikha    ║
║   Based on: LeCun et al., Meta AI 2022-2024  ║
╚══════════════════════════════════════════════╝
`);
