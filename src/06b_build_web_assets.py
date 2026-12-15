"""Copy exported models & generate lightweight JPEG thumbnails for the 1,500-pet web catalog."""
import json
import shutil
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"
RAW = ROOT / "data/raw/petfinder-adoption-prediction"
WEB_PUB = ROOT / "web/public"

(WEB_PUB / "models").mkdir(parents=True, exist_ok=True)
(WEB_PUB / "pets").mkdir(parents=True, exist_ok=True)
(WEB_PUB / "samples").mkdir(parents=True, exist_ok=True)

# 1. Copy the 3 exported Kaggle model artifacts into web/public/models/
for fname in ["efficientnet_b0_pca128.onnx", "pet_embeddings_128_f16.bin", "pet_catalog.json"]:
    shutil.copy2(MODELS / fname, WEB_PUB / "models" / fname)
print("Copied 3 model artifacts to web/public/models/")

# 2. Resize 1,500 real PetFinder starter dataset thumbnails to 320px JPEG
catalog = json.loads((MODELS / "pet_catalog.json").read_text())
train_imgs = RAW / "train_images"

def make_thumb(pet):
    pid = pet["id"]
    src = train_imgs / f"{pid}-1.jpg"
    dst = WEB_PUB / "pets" / f"{pid}.jpg"
    if dst.exists() or not src.exists():
        return
    with Image.open(src) as im:
        im = im.convert("RGB")
        im.thumbnail((320, 320), Image.Resampling.LANCZOS)
        im.save(dst, "JPEG", quality=80, optimize=True)

with ThreadPoolExecutor(max_workers=8) as ex:
    list(ex.map(make_thumb, catalog))

thumb_count = len(list((WEB_PUB / "pets").glob("*.jpg")))
print(f"Generated {thumb_count:,} thumbnails in web/public/pets/")

# 3. Copy 6 unseen sample photos from test_images/ (3 dogs, 3 cats) for 1-click judge testing
test_df = pd.read_csv(RAW / "test/test.csv")
test_imgs = RAW / "test_images"
samples_meta = []
for sp_id, sp_name in [(1, "Dog"), (2, "Cat")]:
    picked = 0
    for _, row in test_df[test_df["Type"] == sp_id].iterrows():
        src = test_imgs / f"{row['PetID']}-1.jpg"
        if src.exists():
            picked += 1
            out_name = f"sample_{sp_name.lower()}_{picked}.jpg"
            with Image.open(src) as im:
                im = im.convert("RGB")
                im.thumbnail((420, 420), Image.Resampling.LANCZOS)
                im.save(WEB_PUB / "samples" / out_name, "JPEG", quality=85)
            samples_meta.append({
                "file": f"/samples/{out_name}",
                "label": f"{row['Name'] if pd.notna(row['Name']) else sp_name} ({sp_name})",
                "species": sp_name,
            })
            if picked == 3:
                break

(WEB_PUB / "samples" / "samples.json").write_text(json.dumps(samples_meta, indent=2))
print(f"Generated {len(samples_meta)} unseen sample test photos in web/public/samples/")
