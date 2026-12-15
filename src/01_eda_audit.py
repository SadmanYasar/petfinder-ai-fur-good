"""Ticket #1: Initial Data Inventory & Hypothesis Audit."""
from pathlib import Path
import pandas as pd

RAW = Path(__file__).resolve().parent.parent / "data/raw"
ADOPT_CSV = RAW / "petfinder-adoption-prediction/train/train.csv"
PAW_CSV = RAW / "petfinder-pawpularity-score/train.csv"

print("=" * 70)
print("1. ADOPTION PREDICTION DATASET")
print("=" * 70)
df = pd.read_csv(ADOPT_CSV)
print(f"Shape: {df.shape[0]:,} rows x {df.shape[1]} cols")
print(f"Unique PetIDs: {df['PetID'].nunique():,} | Unique RescuerIDs: {df['RescuerID'].nunique():,}")
print("\nTop 5 Rescuers by pet count (GroupKFold check):")
print(df["RescuerID"].value_counts().head(5).to_string())

print("\nMissing values (non-zero only):")
missing = df.isna().sum()
print(missing[missing > 0].to_string() if (missing > 0).any() else "None")

print("\nTarget distribution (AdoptionSpeed: 0=Same day, 1=1-7d, 2=8-30d, 3=31-90d, 4=100+d/unadopted):")
vc = df["AdoptionSpeed"].value_counts().sort_index()
for k, v in vc.items():
    print(f"  Speed {k}: {v:5,} ({v/len(df)*100:5.1f}%)")

df["long_stay"] = (df["AdoptionSpeed"] == 4).astype(int)
print(f"\nOverall long_stay (Speed == 4) rate: {df['long_stay'].mean()*100:.1f}%")

def show_rate(col, labels=None):
    print(f"\nLong-stay rate by {col}:")
    g = df.groupby(col)["long_stay"].agg(["count", "mean"])
    for idx, row in g.iterrows():
        name = labels.get(idx, idx) if labels else idx
        print(f"  {str(name):18s}: n={int(row['count']):5,} | long_stay={row['mean']*100:5.1f}%")

show_rate("Type", {1: "Dog", 2: "Cat"})
show_rate("Vaccinated", {1: "Yes", 2: "No", 3: "Not Sure"})
show_rate("Dewormed", {1: "Yes", 2: "No", 3: "Not Sure"})
show_rate("Sterilized", {1: "Yes", 2: "No", 3: "Not Sure"})
show_rate("Health", {1: "Healthy", 2: "Minor Injury", 3: "Serious Injury"})

df["age_bucket"] = pd.cut(df["Age"], bins=[-1, 3, 12, 36, 999], labels=["0-3m (Baby)", "4-12m (Young)", "1-3y (Adult)", "3y+ (Senior)"])
show_rate("age_bucket")

df["photo_bucket"] = pd.cut(df["PhotoAmt"], bins=[-1, 0, 1, 4, 100], labels=["0 photos", "1 photo", "2-4 photos", "5+ photos"])
show_rate("photo_bucket")

print("\n" + "=" * 70)
print("2. PAWPULARITY DATASET")
print("=" * 70)
paw = pd.read_csv(PAW_CSV)
print(f"Shape: {paw.shape[0]:,} rows x {paw.shape[1]} cols")
print(f"Pawpularity summary: mean={paw['Pawpularity'].mean():.1f}, median={paw['Pawpularity'].median():.1f}, std={paw['Pawpularity'].std():.1f}, min={paw['Pawpularity'].min()}, max={paw['Pawpularity'].max()}")

flags = [c for c in paw.columns if c not in ("Id", "Pawpularity")]
print("\nPhoto flag prevalence & mean Pawpularity (Flag=1 vs Flag=0):")
rows = []
for f in flags:
    m1 = paw.loc[paw[f] == 1, "Pawpularity"].mean()
    m0 = paw.loc[paw[f] == 0, "Pawpularity"].mean()
    prev = paw[f].mean() * 100
    rows.append((f, prev, m1, m0, m1 - m0))
rows.sort(key=lambda x: abs(x[4]), reverse=True)
for f, prev, m1, m0, diff in rows:
    print(f"  {f:15s}: prev={prev:5.1f}% | mean(1)={m1:5.1f} vs mean(0)={m0:5.1f} | diff={diff:+5.2f}")
