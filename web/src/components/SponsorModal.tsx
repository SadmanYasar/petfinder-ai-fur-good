"use client";

import { useState } from "react";
import { CheckCircle2, Download, Heart, ShieldCheck, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { normalizePetName } from "@/lib/format";
import { downloadKeepsakeCard } from "@/lib/keepsake-card";
import type { MatchResult } from "@/lib/types";

interface SponsorModalProps {
  match: MatchResult | null;
  userPhotoUrl: string | null;
  onClose: () => void;
  onConfirmSponsor: (petId: string, amountRm: number) => boolean;
}

const TIERS = [
  { rm: 10, impact: "2 meals" },
  { rm: 20, impact: "4 meals" },
  { rm: 35, impact: "1 vaccine" },
  { rm: 50, impact: "Vet check" },
];

export function SponsorModal({
  match,
  userPhotoUrl,
  onClose,
  onConfirmSponsor,
}: SponsorModalProps) {
  const [selectedRm, setSelectedRm] = useState<number>(match?.pet.bounty_rm ?? 20);
  const [donorName, setDonorName] = useState("");
  const [includeCard, setIncludeCard] = useState(true);
  const [completed, setCompleted] = useState(false);
  const [downloading, setDownloading] = useState(false);

  if (!match) return null;
  const { pet, visualSim } = match;
  const displayName = normalizePetName(pet.name);
  const totalRm = selectedRm + (includeCard ? 10 : 0);
  const healthSummary = [
    pet.health,
    pet.sterilized === "Yes" ? "Neutered" : "Not Neutered",
    pet.vaccinated === "Yes" ? "Vaccinated" : "Not Vaccinated",
    pet.dewormed === "Yes" ? "Dewormed" : "Not Dewormed",
  ].join(" · ");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const ok = onConfirmSponsor(pet.id, totalRm);
    if (!ok) return;
    setCompleted(true);
    toast.success(`Thank you! RM ${totalRm} (${Math.floor(totalRm / 5)} shelter meals) pledged for ${pet.name}!`);
  }

  async function handleDownloadCard() {
    if (!userPhotoUrl) return;
    setDownloading(true);
    try {
      await downloadKeepsakeCard({
        userPhotoUrl,
        pet,
        visualSim,
        amountRm: totalRm,
        donorName,
      });
      toast.success("Twin Sponsor Keepsake Card downloaded!");
    } catch {
      toast.error("Could not render keepsake card.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sponsor-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-enter max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#E8E0CC] bg-white shadow-2xl">
        {/* PetFinder Blue Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between bg-[#1877F2] px-5 py-3.5 text-white">
          <h2 id="sponsor-modal-title" className="text-base font-bold">
            {userPhotoUrl
              ? `Sponsor ${displayName} (${Math.round(visualSim * 100)}% Twin)`
              : `Sponsor ${displayName}`}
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

        <div className="p-5">
          {!completed ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Large Hero Photo Card — strict 16:10 framing */}
              <div className="overflow-hidden rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7]">
                <div className="relative aspect-[16/10] max-h-56 w-full overflow-hidden bg-[#F4F1E8]">
                  <img
                    src={`/pets/${pet.id}.jpg`}
                    alt={pet.name}
                    className="h-full w-full object-cover object-center"
                  />
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs tabular-nums">
                    {Math.round(pet.urgency_prob * 100)}% chance of waiting 100+ days
                  </span>
                </div>
                <div className="px-3.5 py-2.5">
                  <p className="text-sm font-extrabold text-[#1A202C]">
                    {pet.bounty_label}
                  </p>
                  <p className="text-xs text-[#5A6577]">
                    {pet.breed} · {pet.gender} · {pet.state}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#1E7E34]">
                    {healthSummary}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#4A5568]">
                    {pet.desc}
                  </p>
                </div>
              </div>

              {/* Amount Tiers */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#1A202C]">
                  Choose Micro-Sponsorship (MYR)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {TIERS.map((tier) => (
                    <button
                      key={tier.rm}
                      type="button"
                      onClick={() => setSelectedRm(tier.rm)}
                      className={`pressable flex flex-col items-center rounded-xl border py-2 text-center tabular-nums ${
                        selectedRm === tier.rm
                          ? "border-[#1877F2] bg-[#1877F2] text-white"
                          : "border-[#E5D7B3] bg-white text-[#1A202C] hover:border-[#1877F2]"
                      }`}
                    >
                      <span className="text-sm font-bold">RM {tier.rm}</span>
                      <span
                        className={`text-[10px] font-medium ${
                          selectedRm === tier.rm ? "text-white/85" : "text-[#5A6577]"
                        }`}
                      >
                        {tier.impact}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Premium Digital Keepsake Toggle */}
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#F7B924]/60 bg-[#FFF9E6] p-3">
                <input
                  type="checkbox"
                  checked={includeCard}
                  onChange={(e) => setIncludeCard(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#1877F2]"
                />
                <div className="text-xs">
                  <span className="inline-flex items-center gap-1 font-bold text-[#1A202C]">
                    <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                    + RM 10 Twin Sponsor Keepsake Card
                  </span>
                  <p className="mt-0.5 text-[#5A6577]">
                    Generates a high-res shareable portrait pairing your pet &amp; {pet.name} (100% goes to shelter care).
                  </p>
                </div>
              </label>

              {/* Optional Name */}
              <div>
                <label
                  htmlFor="donor-name"
                  className="mb-1 block text-xs font-bold text-[#1A202C]"
                >
                  Your Name on Keepsake Card (optional)
                </label>
                <input
                  id="donor-name"
                  type="text"
                  maxLength={40}
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="e.g. Aisyah & Oyen"
                  className="w-full rounded-xl border border-[#E5D7B3] px-3 py-2 text-sm text-[#1A202C] outline-none focus:border-[#1877F2]"
                />
              </div>

              {/* Sandbox Notice */}
              <p className="flex items-center gap-1.5 rounded-lg bg-[#F4F6F9] px-3 py-2 text-[11px] text-[#4A5568]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#28A745]" />
                <span>
                  <strong>Simulated Sandbox Checkout:</strong> No real card or FPX charge is made. In production, hooks into PetFinder.my FPX / Stripe payout rails.
                </span>
              </p>

              <button
                type="submit"
                className="pressable flex w-full items-center justify-center gap-2 rounded-xl bg-[#28A745] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#218838] tabular-nums"
              >
                <Heart className="h-4 w-4 fill-current" />
                Complete Simulated Pledge · RM {totalRm}
              </button>
            </form>
          ) : (
            <div className="space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#28A745]/15 text-[#28A745]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-[#1A202C]">
                  Thank you for sponsoring {pet.name}!
                </h3>
                <p className="mt-1 text-xs text-[#5A6577]">
                  Simulated RM {totalRm} micro-bounty logged for {pet.state} shelter care.
                </p>
              </div>

              {includeCard && userPhotoUrl ? (
                <button
                  type="button"
                  disabled={downloading}
                  onClick={handleDownloadCard}
                  className="pressable flex w-full items-center justify-center gap-2 rounded-xl bg-[#1877F2] px-4 py-3 text-sm font-bold text-white hover:bg-[#1361C7] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  {downloading ? "Rendering PNG..." : "Download Twin Sponsor Card (PNG)"}
                </button>
              ) : null}

              <button
                type="button"
                onClick={onClose}
                className="pressable w-full rounded-xl border border-[#E5D7B3] py-2.5 text-sm font-semibold text-[#1A202C] hover:bg-[#FFFDF5]"
              >
                Back to Matches
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
