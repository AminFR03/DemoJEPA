# JEPA Interactive Demo

> **Joint Embedding Predictive Architecture** — Interactive tutorial & illustrative examples
> **Donia Bahloul & Amin Frikha** — Based on research by Yann LeCun & Meta AI (2022–2024)

---

## Overview

This repository provides an **interactive web demo and a set of illustrative Python examples** for understanding **JEPA (Joint Embedding Predictive Architecture)** — the self-supervised learning framework developed by Yann LeCun and the Meta AI research team.

JEPA represents a fundamental shift in how AI systems learn: instead of memorizing pixel-level details, JEPA learns **abstract semantic representations** — predicting *meaning*, not appearance. This demo walks through the core concepts, architecture, variants, and real-world applications of the JEPA family of models.

---

## Repository Structure

```
JEPA_demo/
├── index.html        ← Interactive web demo (open directly in browser)
├── style.css         ← Styling (dark-mode, responsive)
├── demo.js           ← All interactive visualizations and animations
├── jepa_demo.py      ← Python script — generates 5 illustrative figures
├── output/           ← Auto-generated figures (created by jepa_demo.py)
│   ├── 1_masking_strategy.png
│   ├── 2_pixel_vs_embedding.png
│   ├── 3_ema_teacher_stability.png
│   ├── 4_jepa_family_performance.png
│   └── 5_noise_robustness.png
└── README.md
```

---

## Interactive Web Demo

Open `index.html` directly in any modern browser — **no server or installation required**.

### Sections

| Section | Description |
|---|---|
| Hero | Animated particle network with key statistics |
| The Problem | Side-by-side: token-prediction AI vs. world-model AI |
| LeCun's Cake | Self-supervised learning hierarchy visualized |
| Architecture | Interactive encoder → predictor → target encoder diagram |
| **Live Demo** | **Click patches to mask an image — JEPA predicts semantic meaning in real time** |
| Comparison | Radar chart + feature table: JEPA vs Contrastive vs Masked Autoencoder |
| The JEPA Family | I-JEPA, V-JEPA, MC-JEPA, US-JEPA, JEPA-T, Text-JEPA with metrics |
| World Model | LeCun's full AGI perception-predict-plan-act blueprint |
| Key Takeaways | Three core principles of JEPA |

### Live Demo — How to Use

1. Open `index.html` in Chrome, Firefox, or Edge
2. Scroll to the **"JEPA in Action"** section
3. Click or drag over image patches to **mask them** (they turn red with a `?`)
4. Observe how JEPA outputs **semantic concepts** (not pixel values) for the masked region
5. Compare with the **MAE panel** — which attempts to reconstruct pixels instead
6. Use **"Random Image"** to switch between three scene types: Dog in Park, Medical Scan, City Street

---

## Python Illustrative Examples

The `jepa_demo.py` script generates five publication-quality figures that illustrate the mathematical and conceptual foundations of JEPA.

### Requirements

```bash
pip install numpy matplotlib
```

### Run

```bash
python jepa_demo.py
```

Figures are saved to the `output/` directory.

### Generated Figures

| File | What It Shows |
|---|---|
| `1_masking_strategy.png` | JEPA large-block masking vs. MAE random masking — why block masking forces deeper reasoning |
| `2_pixel_vs_embedding.png` | Semantic classes are scattered in pixel space but clustered in embedding space |
| `3_ema_teacher_stability.png` | The EMA (Exponential Moving Average) teacher prevents representation collapse |
| `4_jepa_family_performance.png` | Benchmark comparison across the full JEPA family of models |
| `5_noise_robustness.png` | JEPA maintains accuracy under increasing noise — key for real-world deployment |

---

## Core Concepts

### The JEPA Objective

```
Traditional (MAE):   mask patches  →  predict pixel values   →  learns to reconstruct
JEPA:                mask patches  →  predict embeddings     →  learns to understand
```

### Three-Component Architecture

```
Input Image
    │
    ├── [visible patches] ──→ Context Encoder ──→ Predictor ──→ Predicted Embedding
    │                                                                  │
    └── [masked patches]  ──→ Target Encoder ──→ Target Embedding ────┘
         (EMA teacher,                                  │
          slow updates)                   Minimize distance in embedding space
```

### Why It Works

| Property | Explanation |
|---|---|
| **Semantic prediction** | Predicts *what* is hidden, not *how it looks* |
| **Large block masking** | Forces global scene understanding, not local interpolation |
| **EMA teacher** | Provides stable training targets, prevents "collapse" to trivial solutions |
| **Position tokens** | Model always knows the spatial location of what it is predicting |

---

## The JEPA Family

| Model | Domain | Key Result |
|---|---|---|
| **I-JEPA** | Image understanding | Matches supervised baselines with 3× less training compute |
| **V-JEPA** | Video understanding | State-of-the-art on Something-Something v2 without labeled data |
| **MC-JEPA** | Video — motion & content | Disentangles object motion from scene content for robotics/autonomous driving |
| **US-JEPA** | Medical ultrasound | Robust to scan noise; effective with only 1% labeled data |
| **JEPA-T** | Text-to-image generation | Generates photorealistic images entirely in embedding space |
| **Text-JEPA** | Logical reasoning | 82/100 on reasoning benchmarks vs. 63/100 for Gemini 1.5 Flash |

---

## References

- [I-JEPA Paper — Assran et al., Meta AI 2023](https://arxiv.org/abs/2301.08243)
- [V-JEPA — Meta AI Blog 2024](https://ai.meta.com/blog/v-jepa-yann-lecun-self-supervised-learning/)
- [I-JEPA Official Code & Weights](https://github.com/facebookresearch/ijepa)
- [A Path Towards Autonomous Machine Intelligence — LeCun, 2022](https://openreview.net/pdf?id=BZ5a1r-kVsf)

---

## Authors

**Donia Bahloul & Amin Frikha**

---

*Stack: HTML / CSS / JavaScript (web demo) · Python / NumPy / Matplotlib (figures)*
*No GPU or deep learning framework required.*
