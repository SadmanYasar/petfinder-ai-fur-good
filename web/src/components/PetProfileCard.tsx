"use client";

import { AlertTriangle, CheckCircle2, Heart, ShieldCheck } from "lucide-react";
import { formatAgeShort, normalizePetName } from "@/lib/format";
import { getPetGoalState } from "@/lib/gamification";
import type { MatchResult } from "@/lib/types";

interface PetProfileCardProps {
  match: MatchResult;
  index: number;
  sponsoredRm: number;
  isSpotlight?: boolean;
  onSponsor: (match: MatchResult) => void;
}

const STAGGER_DELAYS = [0, 35, 65, 95, 120, 145, 170, 190];

export function PetProfileCard({
  match,
  index,
  sponsoredRm,
  isSpotlight = false,
  onSponsor,
}: PetProfileCardProps) {
  const { pet, visualSim, rank } = match;
  const displayName = normalizePetName(pet.name);
  const simPct = Math.round(visualSim * 100);
  const riskPct = Math.round(pet.urgency_prob * 100);
  const isHighRisk = riskPct >= 40;
  const goal = getPetGoalState(pet, sponsoredRm);

  return (
    <article
      onClick={() => onSponsor(match)}
      className="pet-card card-enter flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E8E0CC] bg-white shadow-xs"
      style={{ animationDelay: `${STAGGER_DELAYS[index] ?? 190}ms` }}
    >
      {/* 1. Pet Photo + Match Badge + Status Ribbon */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1E8]">
        <img
          src={`/pets/${pet.id}.jpg`}
          alt={`${displayName}, ${pet.breed} for adoption in ${pet.state}`}
          loading="lazy"
          className="h-full w-full object-cover object-center"
        />
        <span
          className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-sm tabular-nums ${
            isSpotlight ? "bg-[#D97706]" : "bg-[#1877F2]"
          }`}
        >
          {isSpotlight ? "Needs Help Most" : `#${rank} · ${simPct}% Twin`}
        </span>
        {sponsoredRm > 0 ? (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#28A745] px-2.5 py-1 text-[11px] font-bold text-white shadow-sm tabular-nums">
            <ShieldCheck className="h-3 w-3" />
            RM {sponsoredRm}
          </span>
        ) : null}
      </div>

      <div className="bg-[#28A745] px-3 py-1 text-center text-[10px] font-bold tracking-wider text-white uppercase">
        FOR ADOPTION · {pet.state}
      </div>

      {/* Airy 4-Element Card Body (Health & full bio live in modal via Progressive Disclosure) */}
      <div className="flex flex-1 flex-col gap-3 p-3.5">
        {/* 2. Name + 1-Line Summary */}
        <div>
          <h3 className="truncate text-base font-extrabold leading-snug text-[#1A202C]">
            {displayName}
          </h3>
          <p className="mt-0.5 truncate text-xs text-[#5A6577]">
            {formatAgeShort(pet.age_months)} · {pet.gender} · {pet.breed}
          </p>
        </div>

        {/* 3. Single Standout Urgency Callout */}
        <div
          className={`flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-bold tabular-nums ${
            isHighRisk
              ? "bg-[#FFF4E5] text-[#B45309]"
              : "bg-[#F2FBF4] text-[#1E7E34]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            {isHighRisk ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> : null}
            <span>{isHighRisk ? "Overlooked · High Need" : "Wait Risk (100+ days)"}</span>
          </span>
          <span>{riskPct}%</span>
        </div>

        {/* 4. Clean Goal Progress Bar + Primary CTA */}
        <div className="mt-auto space-y-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
              <span className="truncate font-bold text-[#1A202C]">{pet.bounty_label}</span>
              <span className="shrink-0 font-extrabold text-[#1877F2] tabular-nums">
                RM {goal.raisedRm}/{goal.goalRm}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6EFFC]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${goal.pct}%`,
                  backgroundColor: goal.isCompleted ? "#28A745" : "#1877F2",
                }}
              />
            </div>
            <p className="mt-1 text-[11px] text-[#5A6577]">
              {goal.isCompleted ? (
                <span className="inline-flex items-center gap-1 font-bold text-[#1E7E34]">
                  <CheckCircle2 className="h-3 w-3" />
                  100% funded!
                </span>
              ) : (
                <span>Just RM {goal.remainingRm} left · Tap for details</span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSponsor(match);
            }}
            className={`pressable flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-white shadow-xs ${
              goal.isCompleted
                ? "bg-[#28A745] hover:bg-[#218838]"
                : "bg-[#1877F2] hover:bg-[#1361C7]"
            }`}
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span className="tabular-nums">
              {goal.isCompleted
                ? `Add Bonus Support (+RM ${pet.bounty_rm})`
                : `Chip In RM ${Math.min(pet.bounty_rm, goal.remainingRm)}`}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
