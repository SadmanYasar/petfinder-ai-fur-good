"""Ticket #1b: Deep-Dive EDA — Confounding, Breeds/Fees, JSON Metadata & Image Coverage."""
import json
from pathlib import Path
import pandas as pd

RAW = Path(__file__).resolve().parent.parent / "data/raw/petfinder-adoption-prediction"
df = pd.read_csv(RAW / "train/train.csv")
df["long_stay"] = (df["AdoptionSpeed"] == 4).astype(int)

print("=" * 70)
print("1. CONFOUNDING CHECK: Medical status INSIDE Adult pets (12-36 months)")
print("=" * 70)
adults = df[(df["Age"] >= 12) & (df["Age"] <= 36)]
print(f"Adult pets (12-36m): n={len(adults):,} | overall long_stay={adults['long_stay'].mean()*100:.1f}%")
for col in ["Vaccinated", "Sterilized", "Dewormed"]:
    g = adults.groupby(col)["long_stay"].agg(["count", "mean"])
    labels = {1: "Yes", 2: "No", 3: "Not Sure"}
    print(f"\n  {col} (within Adults 12-36m):")
    for idx, row in g.iterrows():
        print(f"    {labels[idx]:10s}: n={int(row['count']):4,} | long_stay={row['mean']*100:5.1f}%")

print("\n" + "=" * 70)
print("2. BREED, FEE & COLOR PATTERNS")
print("=" * 70)
# Mixed breed in PetFinder: Breed1 == 307 (Mixed Breed) or Breed2 != 0
df["is_mixed"] = ((df["Breed1"] == 307) | (df["Breed2"] != 0)).astype(int)
for val, name in [(0, "Pure/Single Breed"), (1, "Mixed Breed")]:
    sub = df[df["is_mixed"] == val]
    print(f"  {name:18s}: n={len(sub):5,} | long_stay={sub['long_stay'].mean()*100:5.1f}%")

df["has_fee"] = (df["Fee"] > 0).astype(int)
for val, name in [(0, "Free (Fee == 0)"), (1, "Paid (Fee > 0)")]:
    sub = df[df["has_fee"] == val]
    print(f"  {name:18s}: n={len(sub):5,} | long_stay={sub['long_stay'].mean()*100:5.1f}%")

colors = pd.read_csv(RAW / "color_labels.csv").set_index("ColorID")["ColorName"].to_dict()
print("\n  Primary Color (Color1) long-stay rate:")
g_col = df.groupby("Color1")["long_stay"].agg(["count", "mean"]).sort_values("mean", ascending=False)
for idx, row in g_col.iterrows():
    print(f"    {colors.get(idx, idx):10s}: n={int(row['count']):5,} | long_stay={row['mean']*100:5.1f}%")

print("\n" + "=" * 70)
print("3. IMAGE COVERAGE IN train_images/")
print("=" * 70)
img_dir = RAW / "train_images"
img_pet_ids = {p.name.split("-")[0] for p in img_dir.glob("*.jpg")}
has_img = df["PetID"].isin(img_pet_ids)
print(f"Pets with >=1 .jpg in train_images/: {has_img.sum():,} / {len(df):,} ({has_img.mean()*100:.1f}%)")

print("\n" + "=" * 70)
print("4. SAMPLE JSON METADATA (Sentiment & Vision)")
print("=" * 70)
sample_sent = next((RAW / "train_sentiment").glob("*.json"))
sent_data = json.loads(sample_sent.read_text())
print(f"Sentiment JSON ({sample_sent.name}): keys={list(sent_data.keys())}")
print(f"  documentSentiment={sent_data.get('documentSentiment')}, language={sent_data.get('language')}")

sample_meta = next((RAW / "train_metadata").glob("*.json"))
meta_data = json.loads(sample_meta.read_text())
print(f"Vision Metadata JSON ({sample_meta.name}): keys={list(meta_data.keys())}")
labels = [x.get("description") for x in meta_data.get("labelAnnotations", [])[:5]]
print(f"  top 5 vision labels={labels}")
