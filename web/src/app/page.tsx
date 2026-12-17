"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  Camera,
  HeartHandshake,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { PetFinderHeader } from "@/components/PetFinderHeader";
import { PetProfileCard } from "@/components/PetProfileCard";
import { SponsorModal } from "@/components/SponsorModal";
import { UnitEconomicsModal } from "@/components/UnitEconomicsModal";
import { findShelterTwins, loadPetIndex, rankCatalog } from "@/lib/onnx-engine";
import type {
  InferenceTelemetry,
  MatchResult,
  PetRecord,
  SamplePet,
} from "@/lib/types";

export default function HomePage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLElement | null>(null);
  const pledgeTimestampsRef = useRef<number[]>([]);
  const lastBlobUrlRef = useRef<string | null>(null);

  const [samples, setSamples] = useState<SamplePet[]>([]);
  const [catalog, setCatalog] = useState<PetRecord[]>([]);
  const [embeddings, setEmbeddings] = useState<Float32Array | null>(null);

  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [queryEmbedding, setQueryEmbedding] = useState<Float32Array | null>(null);
  const [urgencyWeight, setUrgencyWeight] = useState<number>(0.25);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "Dog" | "Cat" | "urgent">("all");
  const [telemetry, setTelemetry] = useState<InferenceTelemetry | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [activeSponsor, setActiveSponsor] = useState<MatchResult | null>(null);
  const [showEconomics, setShowEconomics] = useState(false);
  const [sponsoredByPet, setSponsoredByPet] = useState<Record<string, number>>({});
  const [totalSponsoredRm, setTotalSponsoredRm] = useState(0);
  const [sponsorCount, setSponsorCount] = useState(0);

  // Load 6 unseen sample photos + 1,500-pet index in parallel on mount
  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/samples/samples.json").then((r) => r.json() as Promise<SamplePet[]>),
      loadPetIndex(),
    ])
      .then(([sampleList, idx]) => {
        if (!active) return;
        setSamples(sampleList);
        setCatalog(idx.catalog);
        setEmbeddings(idx.embeddings);
      })
      .catch(() => {
        if (active) toast.error("Failed to load PetFinder starter catalog.");
      });
    return () => {
      active = false;
    };
  }, []);

  // Re-rank in <2ms whenever the user adjusts the Urgency Boost slider (no ONNX re-run!)
  const handleUrgencyChange = useCallback(
    (nextWeight: number) => {
      setUrgencyWeight(nextWeight);
      if (queryEmbedding && embeddings && catalog.length > 0) {
        setMatches(rankCatalog(queryEmbedding, catalog, embeddings, nextWeight, 8));
      }
    },
    [queryEmbedding, embeddings, catalog]
  );

  const runImageMatch = useCallback(
    async (srcUrl: string) => {
      setIsMatching(true);
      setUserPhotoUrl(srcUrl);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = "anonymous";
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Could not decode image"));
          el.src = srcUrl;
        });

        const res = await findShelterTwins(img, urgencyWeight, 8);
        setQueryEmbedding(res.embedding);
        setMatches(res.matches);
        setActiveFilter("all");
        setTelemetry(res.telemetry);

        // Smoothly guide mobile/desktop users straight to their matches
        requestAnimationFrame(() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          resultsRef.current?.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "start",
          });
        });

        if (res.telemetry.isDuplicateUpload) {
          toast.warning(
            "Looks like you already matched this photo—here are your rescue twins again!"
          );
        }
      } catch (err) {
        console.error(err);
        toast.error("Could not process image in browser. Please try a JPG or PNG photo.");
      } finally {
        setIsMatching(false);
      }
    },
    [urgencyWeight]
  );

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast.error("Please upload a JPG, PNG, or WebP pet photo.");
        return;
      }
      if (file.size > 12 * 1024 * 1024) {
        toast.error("Photo is larger than 12 MB. Please choose a smaller image.");
        return;
      }
      const objUrl = URL.createObjectURL(file);
      if (lastBlobUrlRef.current) {
        URL.revokeObjectURL(lastBlobUrlRef.current);
      }
      lastBlobUrlRef.current = objUrl;
      void runImageMatch(objUrl);
    },
    [runImageMatch]
  );

  const handleConfirmSponsor = useCallback((petId: string, amountRm: number) => {
    const now = Date.now();
    const recent = pledgeTimestampsRef.current.filter((t) => now - t < 60_000);
    if (recent.length >= 5) {
      toast.error("Rate limit active: max 5 simulated pledges per minute.");
      return false;
    }
    pledgeTimestampsRef.current = [...recent, now];
    setSponsoredByPet((prev) => ({
      ...prev,
      [petId]: (prev[petId] ?? 0) + amountRm,
    }));
    setTotalSponsoredRm((prev) => prev + amountRm);
    setSponsorCount((prev) => prev + 1);
    return true;
  }, []);

  const handleSpotlightOverlooked = useCallback(() => {
    if (catalog.length === 0) return;
    const overlooked = catalog.filter((p) => p.urgency_prob >= 0.55);
    const pool = overlooked.length > 0 ? overlooked : catalog;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setActiveSponsor({
      pet: pick,
      visualSim: 0.92,
      blendedScore: pick.urgency_prob,
      rank: 1,
    });
  }, [catalog]);

  const visibleMatches = matches.filter((m) => {
    if (activeFilter === "Dog" || activeFilter === "Cat") {
      return m.pet.species === activeFilter;
    }
    if (activeFilter === "urgent") {
      return m.pet.urgency_prob >= 0.4;
    }
    return true;
  });

  return (
    <div id="top" className="min-h-screen pb-16">
      <PetFinderHeader
        totalSponsoredRm={totalSponsoredRm}
        sponsorCount={sponsorCount}
        onOpenEconomics={() => setShowEconomics(true)}
      />

      <main className="mx-auto mt-6 max-w-6xl px-4 sm:px-6">
        {/* Hero Card (White Sheet on PetFinder Warm Cream Canvas) */}
        <section className="overflow-hidden rounded-3xl border border-[#E8E0CC] bg-white shadow-sm">
          <div className="grid gap-6 p-4 sm:p-6 md:grid-cols-12 md:p-8">
            {/* Left Copy & Upload Zone */}
            <div className="flex flex-col justify-center md:col-span-7">
              <span className="mb-2.5 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FFF4C4] px-3 py-1 text-xs font-bold text-[#9A6700]">
                <Sparkles className="h-3.5 w-3.5" />
                Turn everyday pet-lover moments into shelter funding
              </span>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#1A202C] sm:text-4xl">
                Upload your pet. Meet their{" "}
                <span className="text-[#1877F2]">Shelter Twin</span>.
              </h1>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#5A6577]">
                Upload a photo of your dog or cat to meet a real rescue animal in Malaysia who looks
                just like them—automatically prioritizing older and overlooked shelter pets who need
                food and vet care most.
              </p>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                className={`mt-5 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
                  dragActive
                    ? "border-[#1877F2] bg-[#1877F2]/5"
                    : "border-[#D9CEB2] bg-[#FFFDF7] hover:border-[#1877F2]"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                />
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
                  {isMatching ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5" />
                  )}
                </div>
                <p className="text-sm font-bold text-[#1A202C]">
                  {isMatching
                    ? "Finding your pet's shelter twin..."
                    : "Drop a photo of your dog or cat here"}
                </p>
                <p className="mt-1 text-xs text-[#5A6577]">
                  Private &amp; instant · Your photo never leaves your device
                </p>
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    disabled={isMatching}
                    onClick={() => fileInputRef.current?.click()}
                    className="pressable inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1361C7] disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Choose Pet Photo
                  </button>
                  <button
                    type="button"
                    disabled={catalog.length === 0}
                    onClick={handleSpotlightOverlooked}
                    className="pressable inline-flex items-center gap-1.5 rounded-xl border border-[#F7B924] bg-[#FFF9E6] px-3.5 py-2 text-xs font-bold text-[#9A6700] hover:bg-[#FFF2C2] disabled:opacity-50"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    Surprise Me: Overlooked Pet
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Uploaded Preview + 1-Click Unseen Samples */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#EFE9D8] bg-[#FFFDF7] p-4 md:col-span-5">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#5A6577] uppercase">
                  {userPhotoUrl ? "Your Pet" : "Your Twin Preview"}
                </p>

                {userPhotoUrl ? (
                  <div className="mt-2.5 aspect-[4/3] w-full overflow-hidden rounded-xl border border-[#E5D7B3] bg-white">
                    <img
                      src={userPhotoUrl}
                      alt="Uploaded pet photo"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : (
                  <div className="mt-2.5 flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#EFE9D8] bg-white p-3 text-center">
                    <img
                      src="/illustrations/mascot-duo.jpg"
                      alt="Friendly rescue puppy and kitten mascots"
                      className="h-32 w-auto object-contain sm:h-36"
                    />
                    <p className="mt-1.5 text-xs font-semibold text-[#5A6577]">
                      Ready to meet your rescue twin!
                    </p>
                  </div>
                )}
              </div>

              {/* 6 Unseen Sample Pet Chips */}
              <div className="mt-4">
                <p className="mb-2 text-[11px] font-semibold text-[#5A6577]">
                  No photo handy? Tap a pet to try:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {samples.map((s) => (
                    <button
                      key={s.file}
                      type="button"
                      disabled={isMatching}
                      onClick={() => void runImageMatch(s.file)}
                      className="pressable group flex flex-col items-center overflow-hidden rounded-xl border border-[#E5D7B3] bg-white p-1 text-left hover:border-[#1877F2] disabled:opacity-60"
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-lg bg-[#F4F1E8]">
                        <img
                          src={s.file}
                          alt={s.label}
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <span className="mt-1 w-full truncate px-1 text-center text-[10px] font-bold text-[#1A202C]">
                        {s.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Urgency Re-Ranking Control Bar */}
          {matches.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE9D8] bg-[#FFF9E6] px-6 py-3.5">
              <div className="flex items-center gap-3">
                <SlidersHorizontal className="h-4 w-4 text-[#1877F2]" />
                <div>
                  <label
                    htmlFor="urgency-slider"
                    className="block text-xs font-bold text-[#1A202C] tabular-nums"
                  >
                    Prioritize Overlooked Pets: {Math.round(urgencyWeight * 100)}%
                  </label>
                  <p className="text-[11px] text-[#5A6577]">
                    Balance closest lookalike with rescue pets waiting longest for a home
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-semibold text-[#5A6577]">Closest Lookalike</span>
                <input
                  id="urgency-slider"
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.05}
                  value={urgencyWeight}
                  onChange={(e) => handleUrgencyChange(parseFloat(e.target.value))}
                  className="w-36 accent-[#1877F2] sm:w-44"
                />
                <span className="text-[11px] font-semibold text-[#B45309]">Needs Help Most</span>
              </div>
              {telemetry ? (
                <div className="flex items-center gap-2 text-[11px] font-semibold text-[#4A5568] tabular-nums">
                  <span className="rounded-full bg-white px-2.5 py-1 shadow-xs">
                    Matched {telemetry.catalogSize.toLocaleString()} rescues in {telemetry.inferenceMs + telemetry.searchMs}ms
                  </span>
                  {telemetry.isDuplicateUpload ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-amber-800">
                      <AlertCircle className="h-3 w-3" />
                      Already matched
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Results Grid */}
        {matches.length > 0 ? (
          <section
            id="twin-results"
            ref={resultsRef}
            className="mt-8 scroll-mt-28"
            aria-label="Matched Shelter Twins"
          >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-[#1A202C] sm:text-2xl">
                  Your Top {visibleMatches.length} Shelter Twins
                </h2>
                <p className="text-xs text-[#5A6577]">
                  Matched by appearance and how urgently they need shelter support. Pick a pet to fund their food or vet care.
                </p>
              </div>

              {/* Quick Filter Pills + Jump Back Up */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "Dog", label: "Dogs" },
                    { id: "Cat", label: "Cats" },
                    { id: "urgent", label: "Needs Help Most" },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setActiveFilter(pill.id)}
                    className={`pressable rounded-full border px-3 py-1 text-xs font-bold whitespace-nowrap ${
                      activeFilter === pill.id
                        ? "border-[#1877F2] bg-[#1877F2] text-white"
                        : "border-[#E5D7B3] bg-white text-[#4A5568] hover:border-[#1877F2]"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
                <a
                  href="#top"
                  className="pressable inline-flex items-center gap-1 rounded-full border border-[#E5D7B3] bg-[#FFFDF5] px-3 py-1 text-xs font-bold text-[#1877F2] whitespace-nowrap hover:border-[#1877F2]"
                >
                  <ArrowUp className="h-3 w-3" />
                  Try Another
                </a>
              </div>
            </div>

            {visibleMatches.length > 0 ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {visibleMatches.map((m, idx) => (
                  <PetProfileCard
                    key={m.pet.id}
                    match={m}
                    index={idx}
                    sponsoredRm={sponsoredByPet[m.pet.id] ?? 0}
                    onSponsor={setActiveSponsor}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E8E0CC] bg-white p-8 text-center text-sm text-[#5A6577]">
                No matches in this filter—tap{" "}
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className="font-bold text-[#1877F2] hover:underline"
                >
                  All
                </button>{" "}
                to see all 8 shelter twins.
              </div>
            )}
          </section>
        ) : null}
      </main>

      <SponsorModal
        match={activeSponsor}
        userPhotoUrl={userPhotoUrl}
        onClose={() => setActiveSponsor(null)}
        onConfirmSponsor={handleConfirmSponsor}
      />

      <UnitEconomicsModal
        open={showEconomics}
        onClose={() => setShowEconomics(false)}
      />
    </div>
  );
}
