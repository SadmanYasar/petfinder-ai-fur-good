# Shelter Twin — PetFinder.my AI Fur Good

**On-device AI matching your pet to an overlooked Malaysian rescue twin—turning everyday pet moments into `$0`-cost shelter funding.**

- **Live Demo:** [https://petfinder-ai-fur-good.sadmanyasarsayem.workers.dev](https://petfinder-ai-fur-good.sadmanyasarsayem.workers.dev)
- **Public Kaggle Notebook:** [notebooks/final_submission.ipynb](notebooks/final_submission.ipynb)
- **Design Contract:** [web/DESIGN.md](web/DESIGN.md)

---

## 1. The Problem & Product
Our audit of PetFinder.my's 14,993 starter listings shows that **28.0% of listed pets (4,197 animals) remain unadopted after 100+ days**. Older pets (1–3 years: **42.8%** long-stay vs. 0–3m babies: **18.5%**), mixed breeds (**30.2%**), injured animals (**35.6%–41.2%**), and individual 1-listing rescuers (**43.7%**) bear the heaviest ongoing food and vet costs—while 84.5% of listings charge RM 0 adoption fees.

**Shelter Twin** replaces the passive *"Donate Now"* button with an emotional, private, zero-server-cost fundraising loop:
1. **Upload Your Pet (or Tap a Sample Pet):** Processed 100% locally in the browser via `onnxruntime-web` (`EfficientNet-B0` PCA-128 ONNX)—photos never leave the user's device.
2. **Meet Overlooked Twins:** Visual similarity is blended with our calibrated **LightGBM Long-Stay Risk model** via an interactive **Prioritize Overlooked Pets** slider so older and injured rescues rise to the top.
3. **Micro-Sponsor & Download Keepsake Card:** Donors chip in illustrative RM 10–50 micro-bounties (`RM 10 = 2 meals`, `RM 35 = 1 vaccine`) plus an optional **RM 10 Twin Sponsor Digital Keepsake Card** (1080×1350 PNG rendered client-side).

### How Money Flows & What Is Simulated
- **Production payout rails:** Checkout hooks into PetFinder.my's FPX / Stripe payout rails routed by verified `RescuerID` / shelter, with an optional transparent split (e.g., 85% shelter/rescuer care + 15% PetFinder.my non-profit platform sustainability).
- **Simulated in this demo:** Checkout is clearly labeled **Simulated Sandbox Checkout** (no real charges), care-goal tiers (`RM 20 / 35 / 45 / 50`) are illustrative MYR estimates mapped from real pet health/vaccination flags, and all 1,500 catalog pets + 6 unseen sample test photos come strictly from the official Kaggle starter datasets (zero live scraping).

---

## 2. Data Science & ML Validation

### A. Tabular Long-Stay Urgency Model (`5-Fold GroupKFold(RescuerID)`)
Because zero test rescuers appear in training, all validation uses **5-fold `GroupKFold` grouped by `RescuerID`** to prevent shelter-level leakage.

| ID | Model / Features | ROC-AUC | PR-AUC | Brier Score | Notes |
|---|---|---:|---:|---:|---|
| **E01** | Dummy Baseline (prior) | 0.4623 | 0.2638 | 0.2020 | Floor baseline |
| **E02** | Logistic Regression (15 raw cols) | 0.6683 | 0.4339 | 0.1871 | Linear baseline |
| **E03** | LightGBM (15 raw cols) | 0.7212 | 0.4838 | 0.1778 | +0.053 ROC over linear |
| **E04** | LightGBM + Breed (`is_mixed`, `has_breed2`, `Breed1`) | 0.7483 | 0.5298 | 0.1698 | +0.0271 ROC jump |
| **E05** | LightGBM + Breed + Text & Sentiment | 0.7475 | 0.5299 | 0.1701 | Flat alone |
| **E06** | **LightGBM + Breed + Text/Sentiment + Rescuer & Ratios** | **0.7609** | **0.5401** | **0.1676** | **Selected production model** |
| **E07** | Pruned LightGBM (E04 + E06, no Text/Sentiment) | 0.7539 | 0.5327 | 0.1695 | Confirmed keeping Text/Sentiment |

- **Confounding Catch (Simpson's Paradox):** Overall, `Sterilized = Yes` shows a higher long-stay rate (`41.6%` vs `21.4%`) because babies (`0–3m`) are too young to be sterilized and adopt fastest (`18.5%`). We therefore use LightGBM strictly for **calibrated long-stay risk prediction**, not causal claims.
- **Subgroup Error Analysis:** Balanced across Dogs (`0.7484`) and Cats (`0.7599`); weakest on 0-photo listings (`0.6872`, n=341) and 1-listing rescuers (`0.7007`, `43.7%` long-stay).
- **Calibration:** Out-of-fold probabilities track actual rates within ±3% from 5%–65% risk. Testing Isotonic Regression slightly lowered ROC-AUC (`0.7557`, Brier `0.1677`), so raw log-loss LightGBM was retained.

### B. Vision Twin Retrieval & Backbone Shootout
Benchmarked on **2,000 leave-one-out queries** across 14,652 primary pet photos:

| ID | Backbone | Dim | ONNX Size (FP32) | Species R@1 | Species R@5 | Breed R@5 |
|---|---|---:|---:|---:|---:|---:|
| **E08** | Random Baseline | 64 | — | 0.503 | 0.961 | 0.361 |
| **E09** | MobileNetV3-Small | 576 | 3.6 MB | 0.925 | 0.995 | 0.598 |
| **E10** | MobileNetV3-Small (PCA) | 128 | 3.6 MB | 0.910 | 0.992 | 0.595 |
| **E11** | **EfficientNet-B0 (Selected)** | **1280 → 128 PCA** | **15.92 MB** | **0.974** | **0.997** | **0.652** |
| **E12** | DINOv2-Small (224) | 384 | 82.6 MB | 0.992 | 1.000 | 0.680 |

- **Pareto Choice:** `EfficientNet-B0` captures ~80% of DINOv2's retrieval gain over MobileNetV3 at **1/5th the browser download size**.
- **Export & Parity (E13):** Baking `128-d` PCA + L2 normalization into `efficientnet_b0_pca128.onnx` (`15.92 MB`) achieves **`0.000000` max numerical diff vs. PyTorch** and shrinks the 1,500-pet `float16` search index to **375 KB**.
- **Scaling Path:** New pets require **zero model retraining**—embed once (~20 ms) and append 1 row. At full 230k-pet scale, keep ONNX embedding in-browser (`$0` inference) and send only the 512-byte vector to a vector DB (`pgvector` / Cloudflare Vectorize).

---

## 3. Anti-Abuse Safeguards & Unit Economics
- **Bot & Abuse Protection:** 64-bit perceptual `dHash` (`9×8` grayscale) flags duplicate/recycled uploads (Hamming distance ≤ 6), paired with MIME/12 MB file validation and a 5-pledge/minute session rate limit.
- **Operating Cost per 1,000 Active Users / Month:**
  - **Inference Cost:** **`$0.00 / mo`** (100% browser WASM ONNX).
  - **Static Hosting + CDN:** **`$0 – $2 / mo`** (Cloudflare Workers static assets).
  - **Projected Funds Raised:** At a conservative **3% conversion** (30 donors / 1,000 users) × RM 30 avg pledge = **RM 900 (~$200) per 1,000 users** (**>99% net margin** before standard ~2% FPX/Stripe fees).

---

## 4. Local Development & Testing
```bash
cd web
nvm use 24
npm install
npm test        # 5 automated asset & algorithm integrity tests
npm run dev     # http://localhost:3000
npm run build   # static export to web/out/
```
