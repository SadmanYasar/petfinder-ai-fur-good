"use client";

import { BarChart3, Cpu, HeartHandshake, ShieldCheck } from "lucide-react";

interface PetFinderHeaderProps {
  totalSponsoredRm: number;
  sponsorCount: number;
  onOpenEconomics: () => void;
}

export function PetFinderHeader({
  totalSponsoredRm,
  sponsorCount,
  onOpenEconomics,
}: PetFinderHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5D7B3] bg-white/95 backdrop-blur-sm">
      {/* Top PetFinder.my Brand Bar */}
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          {/* Authentic multi-color PetFinder.my inspired paw icon */}
          <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="8" cy="14" r="3.4" fill="#E53935" />
            <circle cx="14.5" cy="8.5" r="3.6" fill="#7ED321" />
            <circle cx="22.5" cy="8.5" r="3.6" fill="#4FC3F7" />
            <circle cx="28.5" cy="14.5" r="3.3" fill="#F5A623" />
            <path
              d="M18 15.5C13.2 15.5 9.8 19.6 10.6 24.4C11.2 27.8 14.3 29.5 18 29.5C21.7 29.5 24.8 27.8 25.4 24.4C26.2 19.6 22.8 15.5 18 15.5Z"
              fill="#E83E8C"
            />
          </svg>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold tracking-tight text-[#F5A623]">
                Pet<span className="text-[#1877F2]">Finder</span>
                <span className="text-sm font-bold text-[#E83E8C]">.my</span>
              </span>
              <span className="rounded-full bg-[#1877F2]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1877F2]">
                Shelter Twin
              </span>
            </div>
            <p className="hidden text-xs text-[#5A6577] sm:block">
              AI Fur Good · On-Device Visual Twin &amp; Urgency Micro-Funding
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {sponsorCount > 0 ? (
            <div className="flex items-center gap-1.5 rounded-full bg-[#28A745]/10 px-3 py-1.5 text-xs font-semibold text-[#1E7E34] tabular-nums">
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>
                RM {totalSponsoredRm} raised ({sponsorCount})
              </span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onOpenEconomics}
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-[#E5D7B3] bg-[#FFFDF5] px-3 py-1.5 text-xs font-semibold text-[#1A202C] hover:border-[#1877F2] hover:text-[#1877F2]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#1877F2]" />
            <span>Cost &amp; ML Specs</span>
          </button>
        </div>
      </div>

      {/* PetFinder.my Signature Gold Accent Ribbon */}
      <div className="bg-[#F7B924] text-[#1A202C]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs font-semibold sm:px-6">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <Cpu className="h-3.5 w-3.5" />
              100% In-Browser EfficientNet-B0 ONNX ($0 Inference)
            </span>
            <span className="hidden items-center gap-1 md:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              dHash Duplicate &amp; Rate-Limit Guard Active
            </span>
          </div>
          <span className="rounded bg-black/10 px-2 py-0.5 text-[11px] font-bold">
            Sandbox Demo · Starter Dataset Only
          </span>
        </div>
      </div>
    </header>
  );
}
