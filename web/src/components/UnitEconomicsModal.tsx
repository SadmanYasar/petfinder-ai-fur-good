"use client";

import { Cpu, DollarSign, ShieldAlert, X } from "lucide-react";

interface UnitEconomicsModalProps {
  open: boolean;
  onClose: () => void;
}

export function UnitEconomicsModal({ open, onClose }: UnitEconomicsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="econ-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-enter max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E8E0CC] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#1877F2] px-5 py-3.5 text-white">
          <h2 id="econ-title" className="text-base font-bold">
            ML Validation, Anti-Abuse &amp; Unit Economics
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="pressable rounded-lg p-1 text-white/85 hover:bg-white/15 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs text-[#4A5568]">
          {/* Section 1: ML Metrics */}
          <section className="rounded-xl border border-[#EFE9D8] bg-[#FFFDF7] p-3.5">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#1A202C]">
              <Cpu className="h-4 w-4 text-[#1877F2]" />
              1. Validated Models Behind This App
            </h3>
            <ul className="space-y-1.5 leading-relaxed">
              <li>
                <strong>Tabular Urgency Model (LightGBM E06):</strong> 5-fold{" "}
                <code>GroupKFold(RescuerID)</code> on 14,993 listings →{" "}
                <strong>ROC-AUC 0.7609</strong>, PR-AUC 0.5401, Brier 0.1676 (vs. Dummy 0.462 / Logistic 0.668).
              </li>
              <li>
                <strong>Vision Twin Model (EfficientNet-B0 PCA-128 ONNX):</strong>{" "}
                Selected from a 3-backbone shootout (MobileNetV3 92.5% vs.{" "}
                <strong>EfficientNet-B0 97.4% Species R@1, 65.2% Breed R@5</strong> vs. DINOv2 99.2% at 5.4× size).
              </li>
              <li>
                <strong>Numerical Parity:</strong> PyTorch vs. ONNX max diff ={" "}
                <code>0.000000</code>. Model size: <strong>15.92 MB</strong>; 1,500-pet f16 index: <strong>375 KB</strong>.
              </li>
            </ul>
          </section>

          {/* Section 2: Unit Economics */}
          <section className="rounded-xl border border-[#EFE9D8] bg-[#FFFDF7] p-3.5">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#1A202C]">
              <DollarSign className="h-4 w-4 text-[#28A745]" />
              2. Operating Cost vs. Projected Funds (per 1,000 Active Users)
            </h3>
            <div className="grid grid-cols-2 gap-2.5 tabular-nums">
              <div className="rounded-lg border border-[#E5D7B3] bg-white p-2.5">
                <p className="text-[11px] text-[#5A6577]">Inference Cost (1,000 users)</p>
                <p className="mt-0.5 text-lg font-extrabold text-[#28A745]">$0.00 / mo</p>
                <p className="text-[10px] text-[#5A6577]">100% browser WASM ONNX</p>
              </div>
              <div className="rounded-lg border border-[#E5D7B3] bg-white p-2.5">
                <p className="text-[11px] text-[#5A6577]">Static Hosting + CDN</p>
                <p className="mt-0.5 text-lg font-extrabold text-[#28A745]">$0 – $2 / mo</p>
                <p className="text-[10px] text-[#5A6577]">Vercel / Cloudflare Pages free tier</p>
              </div>
            </div>
            <p className="mt-2.5 leading-relaxed">
              <strong>Conservative Fundraising Projection:</strong> At a modest{" "}
              <strong>3% conversion</strong> (30 donors / 1,000 users) × RM 30 avg pledge (RM 20 micro-bounty + RM 10 keepsake card) ={" "}
              <strong>RM 900 (~$200) raised per 1,000 users</strong> — a{" "}
              <strong>&gt;99% net margin</strong> after hosting (excluding standard ~2% FPX/Stripe gateway fees).
            </p>
          </section>

          {/* Section 3: Anti-Abuse */}
          <section className="rounded-xl border border-[#EFE9D8] bg-[#FFFDF7] p-3.5">
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[#1A202C]">
              <ShieldAlert className="h-4 w-4 text-[#D97706]" />
              3. Practical Bot &amp; Abuse Safeguards
            </h3>
            <ul className="space-y-1 leading-relaxed">
              <li>
                <strong>64-bit Perceptual dHash:</strong> Flags recycled/duplicate uploads (Hamming distance ≤ 6) so bot scripts cannot farm sponsor-matched actions.
              </li>
              <li>
                <strong>Session Pledge Rate Limit:</strong> Caps rapid-fire simulated pledges per session (max 5 pledges / minute) with clear user feedback.
              </li>
              <li>
                <strong>Strict No-Scraping Policy:</strong> All 1,500 listings &amp; thumbnails come solely from the official Kaggle starter dataset.
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
