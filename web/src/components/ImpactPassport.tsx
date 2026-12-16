"use client";

import { Award, Check, Flame, Utensils } from "lucide-react";
import {
  getGuardianBadges,
  getGuardianRank,
  type PassportState,
} from "@/lib/gamification";

interface ImpactPassportProps {
  passport: PassportState;
}

export function ImpactPassport({ passport }: ImpactPassportProps) {
  const rank = getGuardianRank(passport);
  const badges = getGuardianBadges(passport);
  const mealsFunded = Math.floor(passport.totalRm / 5);
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <section
      aria-label="Your Paw Guardian Impact"
      className="mt-5 overflow-hidden rounded-2xl border border-[#E8E0CC] bg-white p-4 shadow-xs sm:px-5"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Guardian Badge + Level Progress */}
        <div className="flex items-center gap-3.5">
          <img
            src="/illustrations/guardian-badge.jpg"
            alt="Paw Guardian badge"
            className="h-14 w-14 shrink-0 rounded-2xl border border-[#F7B924]/50 bg-white object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-[#1A202C]">
                {rank.title}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4C4] px-2 py-0.5 text-[11px] font-bold text-[#9A6700] tabular-nums">
                <Flame className="h-3 w-3 text-[#E67E22]" />
                Day {passport.streakDays}
              </span>
              {mealsFunded > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#28A745]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#1E7E34] tabular-nums">
                  <Utensils className="h-3 w-3" />
                  {mealsFunded} shelter meal{mealsFunded === 1 ? "" : "s"} funded
                </span>
              ) : null}
            </div>

            <div className="mt-1.5 flex items-center gap-2.5">
              <div className="h-2 w-40 overflow-hidden rounded-full bg-[#EFE9D8] sm:w-52">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1877F2] to-[#28A745] transition-all duration-300"
                  style={{ width: `${rank.progressPct}%` }}
                />
              </div>
              <span className="text-[11px] font-semibold text-[#5A6577]">
                {rank.nextHint}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Collectible Sticker Badges */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#5A6577] tabular-nums">
            <Award className="h-3.5 w-3.5 text-[#F5A623]" />
            Badges ({unlockedCount}/{badges.length}):
          </span>
          {badges.map((b) => (
            <span
              key={b.id}
              title={b.desc}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                b.unlocked
                  ? "border-[#28A745]/30 bg-[#28A745]/10 text-[#1E7E34]"
                  : "border-[#E8E0CC] bg-[#FAF8F2] text-[#8C96A5]"
              }`}
            >
              {b.unlocked ? <Check className="h-3 w-3 stroke-[3]" /> : null}
              {b.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
