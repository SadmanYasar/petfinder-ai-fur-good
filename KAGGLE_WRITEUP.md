# PetFinder.my — Shelter Twin: On-Device Visual Matching & Urgency Micro-Funding

## 1. The Problem
PetFinder.my has helped over 89,000 animals find homes, yet our audit of the 14,993 starter listings shows that **28.0% of listed pets (4,197 animals) remain unadopted after 100+ days**. Older pets (1–3 years: **42.8%** long-stay vs. 0–3m babies: **18.5%**), mixed breeds (**30.2%**), injured animals (**35.6%–41.2%**), and individual 1-listing rescuers (**43.7%**) bear the heaviest ongoing food and veterinary costs—while 84.5% of listings charge RM 0 adoption fees.

A generic *"Donate Now"* button rarely converts casual pet lovers. **Shelter Twin** turns an everyday pet-lover moment—uploading a photo of their own dog or cat—into an immediate emotional bridge to a high-urgency rescue lookalike, paired with a concrete micro-bounty (RM 10–RM 50 for kibble, vaccination, or vet care) and a downloadable **Twin Sponsor Keepsake Card**.

---

## 2. How Money Flows (and What Is Simulated)
- **Who pays:** Everyday pet owners and animal lovers who upload their pet's photo, meet their rescue twin, and fund a concrete micro-bounty (RM 10 / RM 20 / RM 35 / RM 50) plus an optional **RM 10 (~$2.25) Twin Sponsor Digital Keepsake Card** (1080×1350 PNG rendered client-side).
- **How funds reach shelters:** In production, checkout connects directly to PetFinder.my's existing FPX / Stripe payout rails routed by `RescuerID` / verified shelter account.
- **Simulated hooks in this demo:** Payment checkout is clearly marked as a **Simulated Sandbox Checkout** (no real card/FPX charges), and all 1,500 catalog pets + 6 held-out sample test photos come strictly from the official Kaggle starter dataset (zero live scraping).

---

## 3. Data Science & ML Validation

### A. Tabular Long-Stay Urgency Model (`GroupKFold(RescuerID)`)
Because zero test rescuers appear in training, all validation uses **5-fold `GroupKFold` grouped by `RescuerID`** (preventing shelter-level data leakage).

| Experiment | Model / Features | ROC-AUC | PR-AUC | Brier Score |
|---|---|---:|---:|---:|
| **E01** | Dummy Baseline (prior) | 0.4623 | 0.2638 | 0.2020 |
| **E02** | Logistic Regression (15 raw cols) | 0.6683 | 0.4339 | 0.1871 |
| **E03** | LightGBM (15 raw cols) | 0.7212 | 0.4838 | 0.1778 |
| **E04** | LightGBM + Breed (`is_mixed`, `Breed1`) | 0.7483 | 0.5298 | 0.1698 |
| **E06** | LightGBM + Breed + Text/Sentiment + Rescuer & Ratios | **0.7609** | **0.5401** | **0.1676** |

- **Honest Error Analysis & Confounding:** EDA revealed Simpson's Paradox (`Sterilized = Yes` has 41.6% long-stay overall vs. 21.4% for `No`, confounded by babies 0–3m being too young to sterilize). We therefore use LightGBM strictly for **calibrated long-stay risk prediction** rather than misleading causal claims. Subgroup AUC is balanced across Dogs (`0.748`) and Cats (`0.760`), and weakest on 0-photo listings (`0.687`, n=341) and 1-listing rescuers (`0.701`, 43.7% long-stay).
- **Calibration:** Out-of-fold calibration is within ±3% from 5%–65% risk (slightly overconfident at 75%–85%); testing Isotonic Regression slightly lowered ROC-AUC (`0.7557`), so we retained raw log-loss LightGBM (`Brier 0.1676`).

### B. Vision Twin Retrieval & Backbone Shootout
We benchmarked 3 pretrained vision backbones on **2,000 leave-one-out queries** across 14,652 primary pet photos:

| Backbone | Dim | ONNX Size (FP32) | Species R@1 | Species R@5 | Breed R@5 |
|---|---:|---:|---:|---:|---:|
| Random Baseline | 64 | — | 0.503 | 0.961 | 0.361 |
| MobileNetV3-Small | 576 | 3.6 MB | 0.925 | 0.995 | 0.598 |
| **EfficientNet-B0 (Selected)** | **1280 → 128 PCA** | **15.92 MB** | **0.974** | **0.997** | **0.652** |
| DINOv2-Small (224) | 384 | 82.6 MB | 0.992 | 1.000 | 0.680 |

**Decision:** `EfficientNet-B0` captures ~80% of DINOv2's gain over MobileNetV3 at **1/5th the browser download size**. Baking `128-d` PCA + L2 normalization directly into `efficientnet_b0_pca128.onnx` achieves **`0.000000` max numerical diff vs. PyTorch** and shrinks the 1,500-pet `float16` search index to **375 KB**.

---

## 4. Bot & Abuse Safeguards
1. **64-bit Perceptual `dHash`:** Every uploaded photo is hashed on a `9×8` grayscale canvas; duplicate/recycled uploads (Hamming distance ≤ 6) are flagged in-session to prevent sponsor-farming.
2. **Input & Rate Guards:** Strict MIME + `12 MB` file cap and a 5-pledge/minute session rate limit.

---

## 5. Operating Cost & Margin (per 1,000 Active Users / Month)
- **Inference Cost:** **`$0.00 / month`** — `EfficientNet-B0` runs 100% client-side in WebAssembly (`onnxruntime-web`).
- **Static Hosting + CDN:** **`$0 – $2 / month`** (Next.js static export on Vercel / Cloudflare Pages free tier).
- **Expected Funds Raised:** At a conservative **3% donor conversion** (30 donors / 1,000 users) × RM 30 average pledge (RM 20 micro-bounty + RM 10 keepsake card) = **RM 900 (~$200) per 1,000 active users** → **>99% net margin** before standard ~2% FPX/Stripe payment gateway fees.

---

## 6. 3-Minute Demo Video Script (Top-100 Screening Guide)
- **0:00–0:30 (Problem):** Show the 28% long-stay gap (adults 42.8% vs. babies 18.5%) and why static Donate buttons underperform.
- **0:30–1:30 (Live Fresh-Input Demo):** Open the live app, click an unseen test pet (and upload a fresh photo), show **real-time ONNX latency (~50ms)**, drag the **Urgency Boost slider** to show overlooked pets rising to #1, and show the `dHash` duplicate guard.
- **1:30–2:15 (Fundraising Flow):** Click **Sponsor**, complete the simulated RM 30 pledge + **download the 1080×1350 Twin Sponsor Keepsake Card PNG**.
- **2:15–2:55 (ML Rigor & $0 Cost):** Open **Cost & ML Specs** modal, briefly highlight `GroupKFold` `0.7609` ROC-AUC, the 3-backbone shootout, `0.000000` ONNX parity, and **$0/1,000-user inference cost**.
