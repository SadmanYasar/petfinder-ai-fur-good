import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WEB_ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC_DIR = path.join(WEB_ROOT, "public");
const MODELS_DIR = path.join(PUBLIC_DIR, "models");
const MAX_CF_BYTES = 25 * 1024 * 1024; // 25 MiB Cloudflare Workers asset limit

function float16ToFloat32(h) {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  if (e === 31) return f ? NaN : s ? -Infinity : Infinity;
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
}

test("ONNX model exists and fits under Cloudflare 25 MiB asset limit", () => {
  const onnxPath = path.join(MODELS_DIR, "efficientnet_b0_pca128.onnx");
  const stat = fs.statSync(onnxPath);
  assert.ok(stat.size > 1_000_000, "ONNX model appears unexpectedly small");
  assert.ok(stat.size < MAX_CF_BYTES, `ONNX model exceeds 25 MiB (${stat.size} bytes)`);
});

test("pet_catalog.json has 1,500 valid records with matching local thumbnails", () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(MODELS_DIR, "pet_catalog.json"), "utf8")
  );
  assert.equal(catalog.length, 1500);

  for (const pet of catalog) {
    assert.ok(pet.id && pet.name, "Pet missing id or name");
    assert.ok(pet.species === "Dog" || pet.species === "Cat");
    assert.ok(
      pet.urgency_prob >= 0 && pet.urgency_prob <= 1,
      `Invalid urgency_prob: ${pet.urgency_prob}`
    );
    assert.ok(pet.bounty_rm > 0, `Invalid bounty_rm: ${pet.bounty_rm}`);
    const thumb = path.join(PUBLIC_DIR, "pets", `${pet.id}.jpg`);
    assert.ok(fs.existsSync(thumb), `Missing thumbnail for pet ${pet.id}`);
  }
});

test("pet_embeddings_128_f16.bin has exact byte size and valid unit-normalized vectors", () => {
  const buf = fs.readFileSync(path.join(MODELS_DIR, "pet_embeddings_128_f16.bin"));
  assert.equal(buf.byteLength, 1500 * 128 * 2);

  const u16 = new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
  // Spot-check first 50 pets: finite values and L2 norm ~1.0
  for (let i = 0; i < 50; i++) {
    let normSq = 0;
    for (let d = 0; d < 128; d++) {
      const v = float16ToFloat32(u16[i * 128 + d]);
      assert.ok(Number.isFinite(v), `Non-finite float16 at pet ${i}, dim ${d}`);
      normSq += v * v;
    }
    const norm = Math.sqrt(normSq);
    assert.ok(
      Math.abs(norm - 1.0) < 0.02,
      `Pet ${i} embedding norm ${norm} is not unit-normalized`
    );
  }
});

test("Urgency boost increases average urgency of Top-8 matches", () => {
  const catalog = JSON.parse(
    fs.readFileSync(path.join(MODELS_DIR, "pet_catalog.json"), "utf8")
  );
  const buf = fs.readFileSync(path.join(MODELS_DIR, "pet_embeddings_128_f16.bin"));
  const u16 = new Uint16Array(buf.buffer, buf.byteOffset, buf.byteLength / 2);
  const embs = Float32Array.from(u16, float16ToFloat32);

  // Use pet 0 as query
  const q = embs.subarray(0, 128);
  const rank = (urgencyWeight) => {
    const scores = catalog.map((pet, i) => {
      let dot = 0;
      for (let d = 0; d < 128; d++) dot += q[d] * embs[i * 128 + d];
      return {
        urgency: pet.urgency_prob,
        score: (1 - urgencyWeight) * Math.max(0, dot) + urgencyWeight * pet.urgency_prob,
      };
    });
    scores.sort((a, b) => b.score - a.score);
    return scores.slice(0, 8).reduce((acc, s) => acc + s.urgency, 0) / 8;
  };

  const avgUrg0 = rank(0);
  const avgUrg50 = rank(0.5);
  assert.ok(
    avgUrg50 >= avgUrg0,
    `Expected urgency boost (0.5 => ${avgUrg50}) >= pure visual (0 => ${avgUrg0})`
  );
});

test("All 6 unseen sample test photos exist", () => {
  const samples = JSON.parse(
    fs.readFileSync(path.join(PUBLIC_DIR, "samples/samples.json"), "utf8")
  );
  assert.equal(samples.length, 6);
  for (const s of samples) {
    const filePath = path.join(PUBLIC_DIR, s.file.replace(/^\//, ""));
    assert.ok(fs.existsSync(filePath), `Missing sample photo: ${s.file}`);
  }
});
