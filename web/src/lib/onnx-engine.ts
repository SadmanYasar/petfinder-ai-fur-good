import type { InferenceTelemetry, MatchResult, PetRecord } from "./types";

const EMBED_DIM = 128;
const IMAGENET_MEAN = [0.485, 0.456, 0.406] as const;
const IMAGENET_STD = [0.229, 0.224, 0.225] as const;

let sessionPromise: Promise<import("onnxruntime-web").InferenceSession> | null = null;
let catalogPromise: Promise<{ catalog: PetRecord[]; embeddings: Float32Array }> | null = null;
const seenHashes = new Set<string>();

/** Decode IEEE-754 float16 bit pattern to JS float32 number. */
function float16ToFloat32(h: number): number {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) {
    return (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
  }
  if (e === 31) {
    return f ? NaN : (s ? -Infinity : Infinity);
  }
  return (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
}

/** Compute 64-bit perceptual difference hash (dHash) on a 9x8 grayscale canvas for anti-abuse duplicate detection. */
export function computeDHash(img: HTMLImageElement | HTMLCanvasElement): string {
  const canvas = document.createElement("canvas");
  canvas.width = 9;
  canvas.height = 8;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "0000000000000000";
  ctx.drawImage(img, 0, 0, 9, 8);
  const data = ctx.getImageData(0, 0, 9, 8).data;

  let bits = "";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idxL = (y * 9 + x) * 4;
      const idxR = (y * 9 + x + 1) * 4;
      const lumL = 0.299 * data[idxL] + 0.587 * data[idxL + 1] + 0.114 * data[idxL + 2];
      const lumR = 0.299 * data[idxR] + 0.587 * data[idxR + 1] + 0.114 * data[idxR + 2];
      bits += lumL > lumR ? "1" : "0";
    }
  }
  let hex = "";
  for (let i = 0; i < 64; i += 4) {
    hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
  }
  return hex;
}

function hammingDistanceHex(a: string, b: string): number {
  let dist = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    let xor = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (xor > 0) {
      dist += xor & 1;
      xor >>= 1;
    }
  }
  return dist;
}

/** Lazy-load ONNX Runtime Web + EfficientNet-B0 PCA-128 model once per session. */
export async function loadOnnxSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await import("onnxruntime-web");
      ort.env.wasm.wasmPaths =
        "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
      ort.env.wasm.numThreads = 1;
      return ort.InferenceSession.create("/models/efficientnet_b0_pca128.onnx", {
        executionProviders: ["wasm"],
      });
    })();
  }
  return sessionPromise;
}

/** Load 1,500-pet catalog JSON and float16 binary embeddings in parallel. */
export async function loadPetIndex() {
  if (!catalogPromise) {
    catalogPromise = (async () => {
      const [catRes, embRes] = await Promise.all([
        fetch("/models/pet_catalog.json"),
        fetch("/models/pet_embeddings_128_f16.bin"),
      ]);
      const [catalog, embBuf] = await Promise.all([
        catRes.json() as Promise<PetRecord[]>,
        embRes.arrayBuffer(),
      ]);

      const u16 = new Uint16Array(embBuf);
      const embeddings = new Float32Array(u16.length);
      for (let i = 0; i < u16.length; i++) {
        embeddings[i] = float16ToFloat32(u16[i]);
      }
      return { catalog, embeddings };
    })();
  }
  return catalogPromise;
}

/** Convert an HTMLImageElement into an ImageNet-normalized [1, 3, 224, 224] Float32Array. */
function imageToTensorData(img: HTMLImageElement): Float32Array {
  const size = 224;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  // Center-crop square before resizing to preserve pet proportions
  const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = ((img.naturalWidth || img.width) - minSide) / 2;
  const sy = ((img.naturalHeight || img.height) - minSide) / 2;
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  const { data } = ctx.getImageData(0, 0, size, size);
  const floatData = new Float32Array(3 * size * size);
  const plane = size * size;

  for (let i = 0; i < plane; i++) {
    const r = data[i * 4] / 255;
    const g = data[i * 4 + 1] / 255;
    const b = data[i * 4 + 2] / 255;
    floatData[i] = (r - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
    floatData[plane + i] = (g - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
    floatData[2 * plane + i] = (b - IMAGENET_MEAN[2]) / IMAGENET_STD[2];
  }
  return floatData;
}

/** Run full in-browser EfficientNet-B0 inference + urgency-weighted twin search. */
export async function findShelterTwins(
  img: HTMLImageElement,
  urgencyWeight: number,
  topK = 8
): Promise<{
  embedding: Float32Array;
  matches: MatchResult[];
  telemetry: InferenceTelemetry;
}> {
  const [ort, session, index] = await Promise.all([
    import("onnxruntime-web"),
    loadOnnxSession(),
    loadPetIndex(),
  ]);

  const dHash = computeDHash(img);
  let isDuplicateUpload = false;
  for (const prev of seenHashes) {
    if (hammingDistanceHex(prev, dHash) <= 6) {
      isDuplicateUpload = true;
      break;
    }
  }
  seenHashes.add(dHash);

  const t0 = performance.now();
  const inputData = imageToTensorData(img);
  const tensor = new ort.Tensor("float32", inputData, [1, 3, 224, 224]);
  let embedding: Float32Array;
  let outputs: import("onnxruntime-web").InferenceSession.OnnxValueMapType | null = null;
  try {
    outputs = await session.run({ image: tensor });
    // Copy 128 floats out of WASM heap so we can safely dispose ONNX tensors
    embedding = new Float32Array(outputs.embedding.data as Float32Array);
  } finally {
    tensor.dispose();
    if (outputs) {
      for (const v of Object.values(outputs)) {
        v.dispose();
      }
    }
  }
  const inferenceMs = Math.round(performance.now() - t0);

  const t1 = performance.now();
  const matches = rankCatalog(embedding, index.catalog, index.embeddings, urgencyWeight, topK);
  const searchMs = Math.max(1, Math.round(performance.now() - t1));

  return {
    embedding,
    matches,
    telemetry: {
      inferenceMs,
      searchMs,
      dHash,
      isDuplicateUpload,
      catalogSize: index.catalog.length,
    },
  };
}

/** Fast pure-JS re-ranking when the user drags the Urgency Boost slider (no ONNX re-run needed!). */
export function rankCatalog(
  queryEmb: Float32Array,
  catalog: PetRecord[],
  embeddings: Float32Array,
  urgencyWeight: number,
  topK = 8
): MatchResult[] {
  const n = catalog.length;
  const scored: { idx: number; visualSim: number; blendedScore: number }[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const offset = i * EMBED_DIM;
    let dot = 0;
    for (let d = 0; d < EMBED_DIM; d++) {
      dot += queryEmb[d] * embeddings[offset + d];
    }
    const visualSim = Math.max(0, Math.min(1, (dot + 1) / 2));
    // Re-rank only among visually plausible candidates by weighting raw cosine dot + LightGBM urgency
    const rawCos = Math.max(0, dot);
    const blendedScore = (1 - urgencyWeight) * rawCos + urgencyWeight * catalog[i].urgency_prob;
    scored[i] = { idx: i, visualSim, blendedScore };
  }

  scored.sort((a, b) => b.blendedScore - a.blendedScore);
  return scored.slice(0, topK).map((s, rank) => ({
    pet: catalog[s.idx],
    visualSim: s.visualSim,
    blendedScore: s.blendedScore,
    rank: rank + 1,
  }));
}
