"use client";

import { useState } from "react";
import {
  Camera,
  CheckCircle2,
  Cpu,
  DollarSign,
  Heart,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

interface UnitEconomicsModalProps {
  open: boolean;
  onClose: () => void;
}

const BACKBONES = [
  { name: "MobileNetV3-Small", size: "3.6 MB", acc: 92.5, selected: false },
  { name: "EfficientNet-B0 (Shipped)", size: "15.9 MB", acc: 97.4, selected: true },
  { name: "DINOv2-Small", size: "82.6 MB", acc: 99.2, selected: false },
];

export function UnitEconomicsModal({ open, onClose }: UnitEconomicsModalProps) {
  const [tab, setTab] = useState<"guide" | "specs">("guide");

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-enter flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E8E0CC] bg-white shadow-2xl">
        {/* Header with Segmented Tabs */}
        <div className="bg-[#1877F2] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="how-it-works-title" className="text-lg font-extrabold tracking-tight">
                How Shelter Twin Works
              </h2>
              <p className="text-xs text-white/80">
                Built for PetFinder.my · Turning pet-lover moments into shelter funding
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="pressable rounded-xl p-1.5 text-white/85 hover:bg-white/15 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Clean 2-Tab Switcher */}
          <div className="mt-3.5 inline-flex rounded-xl bg-black/15 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setTab("guide")}
              className={`pressable rounded-lg px-3.5 py-1.5 transition-colors ${
                tab === "guide"
                  ? "bg-white text-[#1877F2] shadow-xs"
                  : "text-white/85 hover:text-white"
              }`}
            >
              For Pet Lovers
            </button>
            <button
              type="button"
              onClick={() => setTab("specs")}
              className={`pressable rounded-lg px-3.5 py-1.5 transition-colors ${
                tab === "specs"
                  ? "bg-white text-[#1877F2] shadow-xs"
                  : "text-white/85 hover:text-white"
              }`}
            >
              ML Validation &amp; Unit Economics
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto p-5 sm:p-6">
          {tab === "guide" ? (
            <div key="guide" className="soft-reveal space-y-5">
              {/* 3-Step Visual Journey */}
              <div className="grid gap-3.5 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2]/10 text-[#1877F2]">
                    <Camera className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-extrabold tracking-wider text-[#1877F2] uppercase">
                    Step 1
                  </span>
                  <h3 className="mt-0.5 text-sm font-extrabold text-[#1A202C]">
                    Upload Your Pet
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6577]">
                    Pick any photo of your dog or cat. Matching runs privately on your device—your photo is never uploaded to a server.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7B924]/20 text-[#B45309]">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-extrabold tracking-wider text-[#B45309] uppercase">
                    Step 2
                  </span>
                  <h3 className="mt-0.5 text-sm font-extrabold text-[#1A202C]">
                    Meet Overlooked Twins
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6577]">
                    We find rescue animals in Malaysia who look like your pet—while giving extra visibility to older &amp; injured pets waiting 100+ days.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#28A745]/15 text-[#1E7E34]">
                    <Heart className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-extrabold tracking-wider text-[#1E7E34] uppercase">
                    Step 3
                  </span>
                  <h3 className="mt-0.5 text-sm font-extrabold text-[#1A202C]">
                    Fund Care &amp; Save Card
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#5A6577]">
                    Complete a pet&apos;s food or vet care goal and download a shareable Twin Sponsor keepsake card pairing your pet with the rescue you helped.
                  </p>
                </div>
              </div>

              {/* Warm Trust Strip */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#E8E0CC] bg-[#FFF9E6] p-4 text-center tabular-nums">
                <div>
                  <p className="text-xl font-extrabold text-[#1877F2]">1,500</p>
                  <p className="text-[11px] font-semibold text-[#5A6577]">Malaysian Rescues</p>
                </div>
                <div className="border-x border-[#E8E0CC]">
                  <p className="text-xl font-extrabold text-[#1E7E34]">RM 5</p>
                  <p className="text-[11px] font-semibold text-[#5A6577]">= 1 Shelter Meal</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold text-[#B45309]">100%</p>
                  <p className="text-[11px] font-semibold text-[#5A6577]">Private On-Device</p>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[#EFE9D8] bg-[#FAF8F2] px-4 py-3 text-xs text-[#5A6577]">
                <span>Want to inspect our model validation, ONNX parity, and cost math?</span>
                <button
                  type="button"
                  onClick={() => setTab("specs")}
                  className="pressable shrink-0 font-bold text-[#1877F2] hover:underline"
                >
                  View ML Specs →
                </button>
              </div>
            </div>
          ) : (
            <div key="specs" className="soft-reveal space-y-4">
              {/* 4 KPI Stat Tiles */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-3">
                  <p className="text-[10px] font-bold tracking-wide text-[#5A6577] uppercase">
                    LightGBM AUC
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#1877F2]">0.7609</p>
                  <p className="text-[10px] text-[#5A6577]">5-fold GroupKFold</p>
                </div>
                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-3">
                  <p className="text-[10px] font-bold tracking-wide text-[#5A6577] uppercase">
                    Species R@1
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#1E7E34]">97.4%</p>
                  <p className="text-[10px] text-[#5A6577]">Breed R@5: 65.2%</p>
                </div>
                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-3">
                  <p className="text-[10px] font-bold tracking-wide text-[#5A6577] uppercase">
                    ONNX Parity
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#1A202C]">0.0000</p>
                  <p className="text-[10px] text-[#5A6577]">15.9 MB · 375 KB idx</p>
                </div>
                <div className="rounded-2xl border border-[#28A745]/30 bg-[#F2FBF4] p-3">
                  <p className="text-[10px] font-bold tracking-wide text-[#1E7E34] uppercase">
                    Inference Cost
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#1E7E34]">$0.00</p>
                  <p className="text-[10px] text-[#1E7E34]">per 1,000 users</p>
                </div>
              </div>

              {/* Visual Backbone Shootout Bars */}
              <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#1A202C]">
                    <Cpu className="h-4 w-4 text-[#1877F2]" />
                    Vision Backbone Shootout (2,000 Queries · Size vs. Species R@1)
                  </h3>
                </div>
                <div className="space-y-2.5">
                  {BACKBONES.map((b) => (
                    <div key={b.name} className="text-xs">
                      <div className="mb-1 flex items-center justify-between tabular-nums">
                        <span
                          className={
                            b.selected
                              ? "font-extrabold text-[#1877F2]"
                              : "font-medium text-[#4A5568]"
                          }
                        >
                          {b.name}
                        </span>
                        <span className="text-[11px] font-semibold text-[#5A6577]">
                          {b.size} · <strong className="text-[#1A202C]">{b.acc}%</strong>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE3D2]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${b.acc}%`,
                            backgroundColor: b.selected ? "#1877F2" : "#A0AEC0",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Side-by-Side Economics & Anti-Abuse */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4 text-xs">
                  <h3 className="mb-2 flex items-center gap-1.5 font-extrabold text-[#1A202C]">
                    <DollarSign className="h-4 w-4 text-[#28A745]" />
                    Unit Economics (per 1,000 Users)
                  </h3>
                  <ul className="space-y-1.5 text-[#4A5568]">
                    <li>
                      <strong>Hosting + Inference:</strong> $0–$2/mo (Cloudflare Workers static assets + browser WASM).
                    </li>
                    <li>
                      <strong>Projected Raised:</strong> 3% conv. × RM 30 avg ={" "}
                      <strong className="text-[#1E7E34]">RM 900 (~$200)</strong> (&gt;99% net margin before ~2% FPX/Stripe fees).
                    </li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4 text-xs">
                  <h3 className="mb-2 flex items-center gap-1.5 font-extrabold text-[#1A202C]">
                    <ShieldCheck className="h-4 w-4 text-[#D97706]" />
                    Safeguards &amp; Data Integrity
                  </h3>
                  <ul className="space-y-1.5 text-[#4A5568]">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#28A745]" />
                      <span>64-bit perceptual <code>dHash</code> flags duplicate uploads (Hamming ≤ 6).</span>
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#28A745]" />
                      <span>5-pledge/min session rate limit &amp; starter-dataset only (zero scraping).</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
