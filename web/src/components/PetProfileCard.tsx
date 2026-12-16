"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Heart, MapPin, ShieldCheck } from "lucide-react";
import { getPetGoalState } from "@/lib/gamification";
import type { MatchResult } from "@/lib/types";

interface PetProfileCardProps {
  match: MatchResult;
  index: number;
  sponsoredRm: number;
  onSponsor: (match: MatchResult) => void;
}

function formatAge(months: number): string {
  if (months < 12) return `${months} Month${months === 1 ? "" : "s"}`;
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  return rem === 0 ? `${yrs} Yr${yrs === 1 ? "" : "s"}` : `${yrs}y ${rem}m`;
}

const STAGGER_DELAYS = [0, 40, 75, 105, 130, 155, 180, 200];

export function PetProfileCard({
  match,
  index,
  sponsoredRm,
  onSponsor,
}: PetProfileCardProps) {
  const [expanded, setExpanded] = useState(false);
  const { pet, visualSim, rank } = match;
  const simPct = Math.round(visualSim * 100);
  const riskPct = Math.round(pet.urgency_prob * 100);
  const isHighRisk = riskPct >= 40;
  const goal = getPetGoalState(pet, sponsoredRm);

  const healthSummary = [
    pet.health,
    pet.sterilized === "Yes" ? "Neutered" : "Not Neutered",
    pet.vaccinated === "Yes" ? "Vaccinated" : "Not Vaccinated",
    pet.dewormed === "Yes" ? "Dewormed" : "Not Dewormed",
  ].join(", ");

  return (
    <article
      className="pet-card card-enter flex flex-col overflow-hidden rounded-2xl border border-[#E8E0CC] bg-white shadow-sm"
      style={{ animationDelay: `${STAGGER_DELAYS[index] ?? 200}ms` }}
    >
      {/* Photo Area with Match Badge */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F4F1E8]">
        <img
          src={`/pets/${pet.id}.jpg`}
          alt={`${pet.name}, ${pet.breed} for adoption in ${pet.state}`}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
          <span className="rounded-full bg-[#1877F2] px-2.5 py-1 text-xs font-bold text-white shadow-sm tabular-nums">
            #{rank} · {simPct}% Twin
          </span>
        </div>
        {sponsoredRm > 0 ? (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#28A745] px-2.5 py-1 text-xs font-bold text-white shadow-sm tabular-nums">
            <ShieldCheck className="h-3.5 w-3.5" />
            RM {sponsoredRm} Funded
          </span>
        ) : null}
      </div>

      {/* Authentic PetFinder.my "FOR ADOPTION" Green Ribbon */}
      <div className="bg-[#28A745] px-3 py-1 text-center text-[11px] font-bold tracking-wider text-white uppercase">
        FOR ADOPTION · {pet.state}
      </div>

      {/* Pet Name & Profile Table (inspired by PetFinder.my Mobile App) */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <div>
            <h3 className="text-lg font-extrabold leading-tight text-[#1A202C]">
              {pet.name}
            </h3>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#5A6577]">
              <MapPin className="h-3 w-3 shrink-0 text-[#1877F2]" />
              <span>
                {formatAge(pet.age_months)} · {pet.gender} · {pet.breed}
              </span>
            </p>
          </div>
        </div>

        {/* Calibrated LightGBM Long-Stay Risk Meter */}
        <div className="mb-3 rounded-xl border border-[#EFE9D8] bg-[#FFFDF7] p-2.5">
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-[#1A202C]">
              {isHighRisk ? (
                <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
              ) : null}
              Chance of Waiting 100+ Days
            </span>
            <span
              className={`font-bold tabular-nums ${
                isHighRisk ? "text-[#B45309]" : "text-[#1E7E34]"
              }`}
            >
              {riskPct}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3D2]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(8, riskPct)}%`,
                backgroundColor: isHighRisk ? "#F59E0B" : "#28A745",
              }}
            />
          </div>
          <p className="mt-1 text-[11px] text-[#5A6577]">
            {isHighRisk
              ? "Overlooked pet — high priority for shelter support"
              : "Estimated from age, breed & shelter history"}
          </p>
        </div>

        {/* Health Details Row (PetFinder.my style) */}
        <div className="mb-3 border-t border-[#F1ECE0] pt-2 text-xs text-[#4A5568]">
          <span className="font-semibold text-[#1A202C]">Health: </span>
          {healthSummary}
        </div>

        <div className="mb-4">
          <p
            className={`text-xs leading-relaxed text-[#5A6577] ${
              expanded ? "" : "line-clamp-2"
            }`}
          >
            {pet.desc}
          </p>
          {pet.desc.length > 90 ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-1 text-[11px] font-bold text-[#1877F2] hover:underline"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          ) : null}
        </div>

        {/* Goal-Gradient Micro-Funding Progress Bar */}
        <div className="mb-3 rounded-xl border border-[#DCE8FA] bg-[#F7FAFF] p-2.5">
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px]">
            <span className="truncate font-bold text-[#1A202C]">{pet.bounty_label}</span>
            <span className="shrink-0 font-extrabold text-[#1877F2] tabular-nums">
              RM {goal.raisedRm} / {goal.goalRm}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE8FA]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${goal.pct}%`,
                backgroundColor: goal.isCompleted ? "#28A745" : "#1877F2",
              }}
            />
          </div>
          <p className="mt-1 text-[11px] font-medium text-[#4A5568]">
            {goal.isCompleted ? (
              <span className="inline-flex items-center gap-1 font-bold text-[#1E7E34]">
                <CheckCircle2 className="h-3 w-3" />
                Care goal 100% funded!
              </span>
            ) : (
              <span>
                Just <strong>RM {goal.remainingRm}</strong> left to complete this goal
              </span>
            )}
          </p>
        </div>

        {/* Micro-Bounty CTA */}
        <div className="mt-auto">
          <button
            type="button"
            onClick={() => onSponsor(match)}
            className={`pressable flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-sm ${
              goal.isCompleted
                ? "bg-[#28A745] hover:bg-[#218838]"
                : "bg-[#1877F2] hover:bg-[#1361C7]"
            }`}
          >
            <Heart className="h-4 w-4 fill-current" />
            <span className="tabular-nums">
              {goal.isCompleted
                ? `Add Bonus Support (+RM ${pet.bounty_rm})`
                : `Chip In RM ${Math.min(pet.bounty_rm, goal.remainingRm)} · Help ${pet.name}`}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
