# ML / Data Science SDLC Playbook

A practical, step-by-step reference for taking an ML project from raw data to a deployed product—without data leakage, black-box guesswork, or wasted compute.

---

## Phase 1: Problem Framing & Metric Design
*Before writing any model code, translate the product goal into a measurable ML task.*

1. **Define the decision:** What action will the user or product take from the prediction? (e.g., *surface overlooked rescue pets via calibrated `P(long_stay)`*).
2. **Choose the target (`y`):** Binary, multiclass, regression, or ranking. Check class balance.
3. **Pick 2–3 evaluation metrics:**
   - **Ranking:** `ROC-AUC` (overall), `PR-AUC` (better when positives are rare).
   - **Calibration:** `Brier Score` / reliability curve (do predicted probabilities match reality?).
   - **Retrieval / Vision:** `Recall@K` or `RMSE`.
4. **Identify leakage risks early:** Look for group IDs (`RescuerID`, `UserID`), timestamps, or post-outcome columns.

---

## Phase 2: Data Discovery & Exploratory Data Analysis (EDA)
*Understand the spreadsheet/files before modeling.*

1. **Inventory:** Row count, column types, missing values, duplicates, and sentinel codes (e.g., `3 = Not Sure`, `0 = None`).
2. **Target distribution:** Check overall positive rate and segment rates.
3. **Confounding & Simpson's Paradox checks:** If a feature correlates backwards (e.g., `Sterilized = Yes` having higher wait times), slice inside a control variable (`Age`) before trusting it.
4. **Group structure:** Check if one entity (`RescuerID`) owns hundreds of rows—if so, random splits will leak.

---

## Phase 3: Leakage-Free Validation & Baselines
*Never jump straight to a complex model.*

1. **Lock the CV split:** Use `GroupKFold` (for grouped data), `StratifiedKFold` (for imbalanced classification), or time-based splits (for temporal data).
2. **Build a `Pipeline` + `ColumnTransformer`:** Fit imputers, scalers, and encoders **inside each fold**—never on the full dataset.
3. **Benchmark 3 models on the exact same folds:**
   - **Dummy baseline** (predicts training mean — your floor).
   - **Linear baseline** (`LogisticRegression` / `Ridge` — tests linear signal).
   - **Tree baseline** (`LightGBM` / `XGBoost` / `HistGradientBoosting` — tests non-linear interactions).
4. **Log every run** in `EXPERIMENTS.md`. Keep a change only if it beats CV.

---

## Phase 4: Feature Engineering & Calibration
*Iterate systematically, one hypothesis at a time.*

1. **Domain features:** Ratios, buckets, text length/sentiment, photo counts, rescuer-level aggregates (computed safely!).
2. **Probability calibration:** Tree models can be overconfident; check calibration curves and apply `CalibratedClassifierCV` (isotonic/sigmoid) if needed.
3. **Strict inference contract:** Only use features that are **actually available at inference time** in your live app.

---

## Phase 5: Error Analysis & Explainability
*Prove you understand where the model works and where it fails.*

1. **Subgroup slicing:** Measure AUC/error across key slices (Dogs vs. Cats, Babies vs. Adults, 1-listing rescuers vs. large shelters).
2. **Feature importance & SHAP:** Verify top drivers make domain sense and aren't exploiting artifacts.
3. **Document limitations honestly:** Note confounders, weak slices, and observational vs. causal limits.

---

## Phase 6: Packaging, MLOps & Deployment
*Turn the validated model into a fast, affordable product.*

1. **Export:** Save lightweight artifacts (`LightGBM` `.txt`/JSON trees, `PyTorch` → `.onnx`).
2. **Numerical parity test:** Verify predictions in production (e.g., browser `onnxruntime-web`) match Python within `1e-4`.
3. **Guardrails & unit economics:** Add rate limits / anti-abuse checks and calculate hosting + inference cost per 1,000 users.
4. **Reproducibility:** Ensure the final notebook runs cleanly top-to-bottom on fresh kernels.
