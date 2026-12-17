"use client";

import { HeartHandshake, HelpCircle, ShieldCheck, Sparkles } from "lucide-react";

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
      {/* Top Brand Bar — rock-solid single row on mobile & desktop */}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:px-6 sm:py-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <svg
            width="32"
            height="32"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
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
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-lg font-extrabold tracking-tight text-[#F5A623] sm:text-xl">
                Pet<span className="text-[#1877F2]">Finder</span>
                <span className="text-xs font-bold text-[#E83E8C] sm:text-sm">.my</span>
              </span>
              <span className="rounded-full bg-[#1877F2]/10 px-2 py-0.5 text-[10px] font-bold text-[#1877F2] sm:text-[11px]">
                Shelter Twin
              </span>
            </div>
            <p className="hidden truncate text-xs text-[#5A6577] md:block">
              Match your pet with a rescue animal who needs a helping paw
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          {sponsorCount > 0 ? (
            <div className="inline-flex items-center gap-1 rounded-full bg-[#28A745]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#1E7E34] whitespace-nowrap tabular-nums sm:px-3 sm:text-xs">
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
              <span>RM {totalSponsoredRm}</span>
              <span className="hidden sm:inline">raised ({sponsorCount})</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onOpenEconomics}
            className="pressable inline-flex items-center gap-1.5 rounded-xl border border-[#E5D7B3] bg-[#FFFDF5] px-2.5 py-1.5 text-xs font-bold text-[#1A202C] whitespace-nowrap hover:border-[#1877F2] hover:text-[#1877F2] sm:px-3.5"
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#1877F2]" />
            <span>How It Works</span>
          </button>
        </div>
      </div>

      {/* PetFinder.my Signature Gold Accent Ribbon — clean & non-breaking on mobile */}
      <div className="bg-[#F7B924] text-[#1A202C]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-1.5 text-[11px] font-bold sm:px-6 sm:text-xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex items-center gap-1 truncate">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Private &amp; Instant — Photos stay on your device</span>
            </span>
            <span className="hidden items-center gap-1 whitespace-nowrap md:inline-flex">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              Supporting Malaysian Shelters &amp; Rescuers
            </span>
          </div>
          <span className="shrink-0 rounded-md bg-black/10 px-2 py-0.5 text-[10px] font-extrabold whitespace-nowrap sm:text-[11px]">
            Sandbox Demo
          </span>
        </div>
      </div>
    </header>
  );
}
