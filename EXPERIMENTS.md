# Experiment Log — PetFinder.my AI Fur Good

> Rule: Every modeling change gets one row. If it doesn't beat the validation score (or improve calibration/latency), we revert it.

| ID | Date | Task | Model / Change | CV Strategy | Primary Metric | Notes |
|---|---|---|---|---|---|---|
| E00 | 2026-12-15 | Setup | Data Discovery & EDA | — | — | Confirmed 28% long_stay, Age confounding, RescuerID grouping |
| E01 | 2026-12-16 | Long-Stay | DummyClassifier (prior) | 5-fold GroupKFold(RescuerID) | ROC 0.4623 / PR 0.2638 / Brier 0.2020 | Floor baseline (raw 15 cols) |
| E02 | 2026-12-16 | Long-Stay | LogisticRegression | 5-fold GroupKFold(RescuerID) | ROC 0.6683 / PR 0.4339 / Brier 0.1871 | Linear baseline (+0.206 ROC over dummy) |
| E03 | 2026-12-16 | Long-Stay | LightGBM (default) | 5-fold GroupKFold(RescuerID) | ROC 0.7212 / PR 0.4837 / Brier 0.1778 | Tree baseline (+0.053 ROC over LR) |
| E04 | 2026-12-16 | Long-Stay | LightGBM + Breed (`is_mixed`, `has_breed2`, `Breed1`) | 5-fold GroupKFold(RescuerID) | ROC 0.7483 / PR 0.5298 / Brier 0.1698 | Huge jump (+0.0271 ROC) |
| E05 | 2026-12-16 | Long-Stay | LightGBM + Text & Sentiment | 5-fold GroupKFold(RescuerID) | ROC 0.7475 / PR 0.5299 / Brier 0.1701 | Slightly hurt ROC (-0.0008); candidate to prune |
| E06 | 2026-12-16 | Long-Stay | LightGBM + Rescuer & Ratios (`rescuer_listings`, `photos_per_pet`) | 5-fold GroupKFold(RescuerID) | ROC 0.7608 / PR 0.5437 / Brier 0.1672 | Strongest so far (+0.0396 over E03) |
| E07 | 2026-12-16 | Long-Stay | Pruned LightGBM (E04 + E06, no Text/Sentiment) | 5-fold GroupKFold(RescuerID) | ROC 0.7539 / PR 0.5327 / Brier 0.1695 | Worse than E06 (-0.0069); keep Text/Sentiment! |
| E08 | 2026-12-16 | Vision Twin | Random 64-d baseline | 2,000-query LOO retrieval | Species R@1 0.503 / Breed R@5 0.361 | Random retrieval floor (1.8 MB f16) |
| E09 | 2026-12-16 | Vision Twin | MobileNetV3-Small 576-d (pretrained) | 2,000-query LOO retrieval | Species R@1 0.925 / R@5 0.995 / Breed R@5 0.598 | 67.4s on T4; 16.1 MB f16 index; ONNX 3.55 MB (max diff 0.000000) |
| E10 | 2026-12-16 | Vision Twin | MobileNetV3-Small PCA 128-d | 2,000-query LOO retrieval | Species R@1 0.910 / R@5 0.992 / Breed R@5 0.595 | 4.5x smaller index (3.6 MB f16) with only -0.003 Breed R@5 |
| E11 | 2026-12-16 | Vision Twin | EfficientNet-B0 1280-d (pretrained) | 2,000-query LOO retrieval | Species R@1 0.974 / R@5 0.997 / Breed R@5 0.652 | 15.3 MB ONNX (FP32); Pareto sweet spot (+4.9% Species, +5.4% Breed vs MobileNetV3) |
| E12 | 2026-12-16 | Vision Twin | DINOv2-Small (224) 384-d (pretrained) | 2,000-query LOO retrieval | Species R@1 0.992 / R@5 1.000 / Breed R@5 0.680 | 82.6 MB ONNX (FP32); best retrieval accuracy, 100% Species R@5 |
| E13 | 2026-12-16 | Production Bundle | Calibrated E06 LGBM + EfficientNet-B0 PCA-128 ONNX | 5-fold GroupKFold + Parity Check | LGBM ROC 0.7609 / Brier 0.1676; ONNX 15.92 MB (diff 0.000000) | Exported 1,500-pet catalog (755 KB) + f16 index (375 KB) |
