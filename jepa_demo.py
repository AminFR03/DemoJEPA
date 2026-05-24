# coding: utf-8
"""
JEPA Illustrative Demo - Python Script
Joint Embedding Predictive Architecture
Presenters: Donia Bahloul & Amin Frikha

This script shows the CORE IDEA of JEPA using pure NumPy -
no heavy frameworks needed. It demonstrates:
  1. Patch masking strategy (JEPA vs MAE)
  2. The difference between predicting PIXELS vs EMBEDDINGS
  3. Why the Target Encoder (EMA teacher) prevents collapse
  4. JEPA Family performance comparison
  5. Noise robustness (key for medical imaging)

Requirements: pip install numpy matplotlib
Run:          python jepa_demo.py
Output:       output/ folder with 5 PNG figures
"""

import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")        # headless - saves PNGs, no display needed
import matplotlib.pyplot as plt
from pathlib import Path

# Force UTF-8 stdout to avoid Windows cp1252 issues
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

plt.style.use("dark_background")
OUT = Path(__file__).parent / "output"
OUT.mkdir(exist_ok=True)


# -----------------------------------------------------------------
# 1.  PATCH MASKING  -  JEPA vs MAE strategy
# -----------------------------------------------------------------
def demo_masking(grid_size: int = 8, seed: int = 42) -> None:
    rng = np.random.default_rng(seed)

    # Synthetic image (random colour patches)
    img = rng.integers(30, 220, (grid_size, grid_size, 3), dtype=np.uint8)

    # MAE masking: random scattered dots (75% of patches hidden)
    mae_mask = rng.random((grid_size, grid_size)) < 0.75

    # JEPA masking: one large context block visible, rest masked
    ctx_r_start, ctx_c_start = 1, 1
    ctx_size = 3
    jepa_mask = np.ones((grid_size, grid_size), dtype=bool)   # masked by default
    jepa_mask[ctx_r_start:ctx_r_start + ctx_size,
              ctx_c_start:ctx_c_start + ctx_size] = False     # context region visible

    fig, axes = plt.subplots(1, 3, figsize=(14, 5))
    fig.patch.set_facecolor("#0a0b0f")
    cmap_img = img.astype(float) / 255

    configs = [
        (axes[0], np.zeros_like(mae_mask, dtype=bool), "Original Image", "#22d3ee", ""),
        (axes[1], mae_mask,  "MAE Masking (random dots)", "#fb923c",
         "[WARNING] MAE hides random patches - easy to cheat (peek at neighbours)"),
        (axes[2], jepa_mask, "JEPA Masking (large context block)", "#6c63ff",
         "[OK] JEPA hides large regions - forces real reasoning about global scene"),
    ]

    for ax, mask, title, color, xlabel in configs:
        vis = cmap_img.copy()
        vis[mask] = [0.97, 0.44, 0.44]   # red = masked
        ax.imshow(vis, interpolation="nearest")
        ax.set_title(title, color=color, fontsize=12, pad=10, fontweight="bold")
        for i in range(grid_size + 1):
            ax.axhline(i - .5, color="black", lw=.5)
            ax.axvline(i - .5, color="black", lw=.5)
        ax.set_xticks([])
        ax.set_yticks([])
        ax.set_facecolor("#0a0b0f")
        if xlabel:
            ax.set_xlabel(xlabel, color="#9b9cc4", fontsize=9)

    plt.suptitle("Masking Strategy: JEPA vs Masked Autoencoders",
                 color="white", fontsize=15, fontweight="bold", y=1.02)
    plt.tight_layout()
    path = OUT / "1_masking_strategy.png"
    plt.savefig(path, dpi=120, bbox_inches="tight", facecolor="#0a0b0f")
    plt.close()
    print(f"  [saved] {path.name}")


# -----------------------------------------------------------------
# 2.  PIXEL PREDICTION vs EMBEDDING PREDICTION
# -----------------------------------------------------------------
def demo_pixel_vs_embedding(n_samples: int = 300, seed: int = 0) -> None:
    rng = np.random.default_rng(seed)

    colors_embed = ["#6c63ff", "#22d3ee", "#4ade80"]
    colors_pixel = ["#f87171", "#fb923c", "#facc15"]
    labels = ["Cat", "Dog", "Bird"]
    centers_embed = np.array([[2.0, 2.0], [-2.0, 1.5], [0.0, -2.5]])
    centers_pixel = rng.standard_normal((3, 2)) * 4   # scattered - no structure

    fig, axes = plt.subplots(1, 2, figsize=(13, 6))
    fig.patch.set_facecolor("#0a0b0f")

    for ax, centers, title, colors, note, spread in [
        (axes[0], centers_pixel,
         "Pixel Space (MAE target)\nHigh variance - semantics lost",
         colors_pixel,
         "Each class is scattered.\nPixels encode texture/noise,\nnot meaning.",
         2.5),
        (axes[1], centers_embed,
         "Embedding Space (JEPA target)\nCompact - semantics preserved",
         colors_embed,
         "Each class is clustered.\nEmbeddings encode MEANING,\nnot pixel values.",
         0.6),
    ]:
        ax.set_facecolor("#0f1117")
        for i, (c, lbl) in enumerate(zip(centers, labels)):
            pts = rng.standard_normal((n_samples, 2)) * spread + c
            ax.scatter(pts[:, 0], pts[:, 1], alpha=.45, s=18,
                       color=colors[i], label=lbl)
            ax.scatter(*c, s=180, color=colors[i], edgecolors="white",
                       linewidths=1.5, zorder=5)
        ax.set_title(title, color="white", fontsize=12, pad=12)
        ax.legend(facecolor="#1c1e2a", edgecolor="#232536", labelcolor="white",
                  fontsize=9, loc="upper right")
        ax.tick_params(colors="#5c5e82")
        for spine in ax.spines.values():
            spine.set_edgecolor("#232536")
        ax.text(.02, .02, note, transform=ax.transAxes,
                color="#9b9cc4", fontsize=8.5, va="bottom",
                bbox=dict(facecolor="#1c1e2a", edgecolor="#232536",
                          boxstyle="round,pad=.4"))

    plt.suptitle("Why JEPA Predicts Embeddings - Not Pixels",
                 color="white", fontsize=14, fontweight="bold")
    plt.tight_layout()
    path = OUT / "2_pixel_vs_embedding.png"
    plt.savefig(path, dpi=120, bbox_inches="tight", facecolor="#0a0b0f")
    plt.close()
    print(f"  [saved] {path.name}")


# -----------------------------------------------------------------
# 3.  EMA TEACHER - stability simulation
# -----------------------------------------------------------------
def demo_ema_teacher(steps: int = 200, tau: float = 0.996, seed: int = 7) -> None:
    rng = np.random.default_rng(seed)

    # Student encoder - fast, noisy updates
    student = np.zeros(steps)
    true_target = 0.5
    for t in range(steps):
        student[t] = true_target + rng.normal(0, .15) * np.exp(-t / 120)

    # EMA teacher - slowly follows student
    teacher = np.zeros(steps)
    teacher[0] = 0.0
    for t in range(1, steps):
        teacher[t] = tau * teacher[t - 1] + (1 - tau) * student[t]

    # Baseline without teacher - collapses to constant output
    collapse = np.zeros(steps)
    collapse[0] = 0.5
    for t in range(1, steps):
        if t < 80:
            collapse[t] = collapse[t - 1] + rng.normal(0, .05)
        else:
            collapse[t] = collapse[t - 1] * 0.98   # drifts to zero

    fig, ax = plt.subplots(figsize=(12, 5))
    fig.patch.set_facecolor("#0a0b0f")
    ax.set_facecolor("#0f1117")

    ax.plot(student,  color="#6c63ff", lw=1.5, alpha=.8,
            label="Student Encoder (fast, noisy)")
    ax.plot(teacher,  color="#22d3ee", lw=2.5,
            label="Target Encoder / EMA Teacher (slow, stable)")
    ax.plot(collapse, color="#f87171", lw=1.5, linestyle="--", alpha=.7,
            label="No Teacher -> Collapse")
    ax.axhline(true_target, color="white", lw=.8, linestyle=":",
               alpha=.3, label="True Optimum")

    ax.annotate("Collapse begins\n(constant output)",
                xy=(80, collapse[80]), xytext=(95, .3),
                fontsize=9, color="#f87171",
                arrowprops=dict(arrowstyle="->", color="#f87171", lw=1.2))

    ax.set_xlabel("Training Step", color="#9b9cc4")
    ax.set_ylabel("Embedding Value", color="#9b9cc4")
    ax.set_title("EMA Teacher Prevents Collapse in JEPA",
                 color="white", fontsize=13, fontweight="bold")
    ax.tick_params(colors="#5c5e82")
    for spine in ax.spines.values():
        spine.set_edgecolor("#232536")
    ax.legend(facecolor="#1c1e2a", edgecolor="#232536",
              labelcolor="white", fontsize=9)

    path = OUT / "3_ema_teacher_stability.png"
    plt.tight_layout()
    plt.savefig(path, dpi=120, bbox_inches="tight", facecolor="#0a0b0f")
    plt.close()
    print(f"  [saved] {path.name}")


# -----------------------------------------------------------------
# 4.  JEPA FAMILY PERFORMANCE CHART
# -----------------------------------------------------------------
def demo_performance() -> None:
    models = ["MAE\n(baseline)", "Contrastive\nLearning", "I-JEPA\n(images)",
              "V-JEPA\n(video)", "Text-JEPA\n(logic)", "US-JEPA\n(medical)"]
    scores = [62, 67, 77.3, 81, 82, 88]
    colors = ["#f87171", "#fb923c", "#6c63ff", "#a78bfa", "#22d3ee", "#4ade80"]

    fig, ax = plt.subplots(figsize=(12, 6))
    fig.patch.set_facecolor("#0a0b0f")
    ax.set_facecolor("#0f1117")

    bars = ax.bar(models, scores, color=colors, width=0.55, edgecolor="none", zorder=3)

    for bar, score in zip(bars, scores):
        ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + .8,
                f"{score}", ha="center", va="bottom",
                color="white", fontsize=11, fontweight="bold")

    ax.axhline(62, color="#f87171", lw=1, linestyle="--", alpha=.4, label="MAE baseline")
    ax.set_ylim(0, 100)
    ax.set_ylabel("Benchmark Score", color="#9b9cc4", fontsize=11)
    ax.set_title("JEPA Family - Performance vs Baselines",
                 color="white", fontsize=14, fontweight="bold")
    ax.tick_params(colors="#9b9cc4", axis="x", labelsize=9)
    ax.tick_params(colors="#5c5e82", axis="y")
    ax.yaxis.grid(True, color="#232536", zorder=0)
    ax.set_axisbelow(True)
    for spine in ax.spines.values():
        spine.set_edgecolor("#232536")

    fig.text(.99, .01,
             "Scores are normalised across different benchmarks for illustration",
             ha="right", va="bottom", color="#5c5e82", fontsize=7.5)

    path = OUT / "4_jepa_family_performance.png"
    plt.tight_layout()
    plt.savefig(path, dpi=120, bbox_inches="tight", facecolor="#0a0b0f")
    plt.close()
    print(f"  [saved] {path.name}")


# -----------------------------------------------------------------
# 5.  NOISE ROBUSTNESS - JEPA vs Pixel Reconstruction
# -----------------------------------------------------------------
def demo_robustness(seed: int = 42) -> None:
    rng = np.random.default_rng(seed)
    noise_levels = np.linspace(0, 1, 20)

    mae_acc    = np.maximum(0.20, 0.82 - 1.1 * noise_levels ** 1.5 + rng.normal(0, .02, 20))
    contra_acc = np.maximum(0.35, 0.79 - 0.6 * noise_levels        + rng.normal(0, .02, 20))
    jepa_acc   = np.maximum(0.65, 0.91 - 0.15 * noise_levels       + rng.normal(0, .015, 20))

    fig, ax = plt.subplots(figsize=(11, 6))
    fig.patch.set_facecolor("#0a0b0f")
    ax.set_facecolor("#0f1117")

    ax.fill_between(noise_levels, jepa_acc - .03, jepa_acc + .03,
                    alpha=.15, color="#6c63ff")
    ax.plot(noise_levels, mae_acc,    color="#f87171", lw=2.5,
            label="MAE (pixel reconstruction)")
    ax.plot(noise_levels, contra_acc, color="#fb923c", lw=2.5,
            label="Contrastive Learning")
    ax.plot(noise_levels, jepa_acc,   color="#6c63ff", lw=3,
            label="JEPA (embedding prediction)")

    ax.set_xlabel("Noise / Corruption Level", color="#9b9cc4", fontsize=11)
    ax.set_ylabel("Accuracy", color="#9b9cc4", fontsize=11)
    ax.set_title("Robustness to Noise - Why JEPA Wins in Medical Imaging & Real-World Data",
                 color="white", fontsize=12, fontweight="bold")
    ax.tick_params(colors="#5c5e82")
    ax.yaxis.grid(True, color="#232536", zorder=0)
    for spine in ax.spines.values():
        spine.set_edgecolor("#232536")
    ax.legend(facecolor="#1c1e2a", edgecolor="#232536",
              labelcolor="white", fontsize=10, loc="lower left")
    ax.annotate("JEPA stays accurate\nbecause it learns MEANING,\nnot pixel patterns",
                xy=(.85, jepa_acc[-1]), xytext=(.55, .8),
                color="#6c63ff", fontsize=9,
                arrowprops=dict(arrowstyle="->", color="#6c63ff", lw=1.5))

    path = OUT / "5_noise_robustness.png"
    plt.tight_layout()
    plt.savefig(path, dpi=120, bbox_inches="tight", facecolor="#0a0b0f")
    plt.close()
    print(f"  [saved] {path.name}")


# -----------------------------------------------------------------
# MAIN
# -----------------------------------------------------------------
if __name__ == "__main__":
    print("\n[*] JEPA Illustrative Demo -- Generating 5 figures...\n")
    demo_masking()
    demo_pixel_vs_embedding()
    demo_ema_teacher()
    demo_performance()
    demo_robustness()
    print(f"\n[OK] All figures saved to: {OUT.resolve()}")
    print("     Open the PNG files or include them in your presentation.")
    print("     Re-run:  python jepa_demo.py\n")
