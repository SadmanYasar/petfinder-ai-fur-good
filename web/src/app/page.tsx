"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  Camera,
  HeartHandshake,
  Info,
  Loader2,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";
import { PetFinderHeader } from "@/components/PetFinderHeader";
import { PetProfileCard } from "@/components/PetProfileCard";
import { SponsorModal } from "@/components/SponsorModal";
import { UnitEconomicsModal } from "@/components/UnitEconomicsModal";
import { normalizePetName } from "@/lib/format";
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
  const matchRequestIdRef = useRef<number>(0);

  const [samples, setSamples] = useState<SamplePet[]>([]);
  const [catalog, setCatalog] = useState<PetRecord[]>([]);
  const [embeddings, setEmbeddings] = useState<Float32Array | null>(null);

  const [userPhotoUrl, setUserPhotoUrl] = useState<string | null>(null);
  const [activeSampleFile, setActiveSampleFile] = useState<string | null>(null);
  const [queryEmbedding, setQueryEmbedding] = useState<Float32Array | null>(null);
  const [urgencyWeight, setUrgencyWeight] = useState<number>(0.25);
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "Dog" | "Cat" | "urgent">("all");
  const [telemetry, setTelemetry] = useState<InferenceTelemetry | null>(null);
  const [isMatching, setIsMatching] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const [activeSponsor, setActiveSponsor] = useState<MatchResult | null>(null);
  const [showEconomics, setShowEconomics] = useState(false);
  const [zoomPhotoUrl, setZoomPhotoUrl] = useState<string | null>(null);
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

  // Close active modal or zoom lightbox on Escape key
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (zoomPhotoUrl) setZoomPhotoUrl(null);
      else if (activeSponsor) setActiveSponsor(null);
      else if (showEconomics) setShowEconomics(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomPhotoUrl, activeSponsor, showEconomics]);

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
    async (srcUrl: string, sampleFile: string | null = null) => {
      const reqId = ++matchRequestIdRef.current;
      setIsMatching(true);
      setUserPhotoUrl(srcUrl);
      setActiveSampleFile(sampleFile);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.crossOrigin = "anonymous";
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Could not decode image"));
          el.src = srcUrl;
        });

        const res = await findShelterTwins(img, urgencyWeight, 8);
        // Ignore stale response if user triggered a newer match while in-flight
        if (reqId !== matchRequestIdRef.current) return;

        setQueryEmbedding(res.embedding);
        setMatches(res.matches);
        setActiveFilter("all");
        setTelemetry(res.telemetry);

        if (res.telemetry.isDuplicateUpload) {
          toast.warning(
            "Looks like you already matched this photo—here are your rescue twins again!"
          );
        }

        requestAnimationFrame(() => {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          resultsRef.current?.scrollIntoView({
            behavior: reduced ? "auto" : "smooth",
            block: "start",
          });
        });
      } catch (err) {
        if (reqId !== matchRequestIdRef.current) return;
        console.error(err);
        toast.error("Could not process image in browser. Please try a JPG or PNG photo.");
      } finally {
        if (reqId === matchRequestIdRef.current) {
          setIsMatching(false);
        }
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
      void runImageMatch(objUrl, null);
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

  const avgUrgencyPct =
    matches.length > 0
      ? Math.round(
          (matches.reduce((sum, m) => sum + m.pet.urgency_prob, 0) / matches.length) * 100
        )
      : 0;
  const isLowConfidence = matches.length > 0 && matches[0].visualSim < 0.62;

  // Curated initial spotlight so the landing page is rich & immediately actionable (no empty void)
  const initialSpotlight: MatchResult[] =
    matches.length === 0 && catalog.length > 0
      ? catalog
          .filter((p) => p.urgency_prob >= 0.55)
          .slice(0, 4)
          .map((pet, idx) => ({
            pet,
            visualSim: 0.9,
            blendedScore: pet.urgency_prob,
            rank: idx + 1,
          }))
      : [];

  return (
    <div id="top" className="min-h-screen pb-16">
      <PetFinderHeader
        totalSponsoredRm={totalSponsoredRm}
        sponsorCount={sponsorCount}
        onOpenEconomics={() => setShowEconomics(true)}
      />

      <main className="mx-auto mt-5 max-w-6xl px-3.5 sm:px-6">
        {/* Compact Unified Single-Stage Input Hero */}
        <section className="overflow-hidden rounded-3xl border border-[#E8E0CC] bg-white shadow-sm">
          <div className="p-4 sm:p-6">
            {/* Top Row: Headline + Compact Upload Bar */}
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4C4] px-3 py-0.5 text-[11px] font-bold text-[#9A6700]">
                  <Sparkles className="h-3 w-3" />
                  Turn everyday pet moments into shelter funding
                </span>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1A202C] sm:text-3xl">
                  Upload your pet. Meet their{" "}
                  <span className="text-[#1877F2]">Shelter Twin</span>.
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5A6577] sm:text-sm">
                  Meet a real Malaysian rescue who looks like your pet—prioritizing older &amp;
                  overlooked animals who need food and vet care most.
                </p>
              </div>

              {/* Compact Unified Dropzone + Active Query Thumbnail */}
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
                className={`flex items-center gap-3.5 rounded-2xl border-2 border-dashed p-3.5 transition-colors lg:min-w-[400px] ${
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

                {/* Active Photo (clickable to zoom) or Mascot Thumbnail */}
                {userPhotoUrl ? (
                  <button
                    type="button"
                    onClick={() => setZoomPhotoUrl(userPhotoUrl)}
                    title="Click to zoom photo"
                    className="pressable group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#E5D7B3] bg-white shadow-xs sm:h-28 sm:w-28"
                  >
                    <img
                      src={userPhotoUrl}
                      alt="Selected pet — click to zoom"
                      className="h-full w-full object-cover object-center"
                    />
                    <span className="absolute bottom-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white opacity-90 transition-opacity group-hover:opacity-100">
                      <ZoomIn className="h-3.5 w-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border border-[#E5D7B3] bg-white sm:h-28 sm:w-28">
                    <img
                      src="/illustrations/mascot-duo.jpg"
                      alt="Rescue puppy and kitten"
                      className="h-full w-full object-contain p-1.5"
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-extrabold text-[#1A202C] sm:text-sm">
                    {isMatching ? "Finding your rescue twin..." : "Drop a dog or cat photo here"}
                  </p>
                  <p className="text-[11px] text-[#5A6577]">
                    Private &amp; instant · Stays on your device
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isMatching}
                      onClick={() => fileInputRef.current?.click()}
                      className="pressable inline-flex items-center gap-1.5 rounded-xl bg-[#1877F2] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-[#1361C7] disabled:opacity-60"
                    >
                      {isMatching ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>Choose Photo</span>
                    </button>
                    <button
                      type="button"
                      disabled={catalog.length === 0}
                      onClick={handleSpotlightOverlooked}
                      className="pressable inline-flex items-center gap-1 rounded-xl border border-[#F7B924] bg-[#FFF9E6] px-2.5 py-1.5 text-xs font-bold text-[#9A6700] hover:bg-[#FFF2C2] disabled:opacity-50"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      <span>Surprise Me</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Inline Sample Strip — Part of the Same Unified Input Module */}
            <div className="mt-4 border-t border-[#F1ECE0] pt-3.5">
              <div className="mb-2 flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5A6577]">
                  <Camera className="h-3.5 w-3.5 text-[#1877F2]" />
                  <span>No photo handy? Tap a pet to match instantly:</span>
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {samples.map((s) => {
                  const isActive = activeSampleFile === s.file;
                  return (
                    <button
                      key={s.file}
                      type="button"
                      disabled={isMatching}
                      onClick={() => void runImageMatch(s.file, s.file)}
                      className={`pressable flex items-center gap-2 rounded-xl border p-1.5 text-left transition-colors disabled:opacity-60 ${
                        isActive
                          ? "border-[#1877F2] bg-[#1877F2]/8 ring-2 ring-[#1877F2]/30"
                          : "border-[#E8E0CC] bg-[#FFFDF7] hover:border-[#1877F2]"
                      }`}
                    >
                      <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F4F1E8]">
                        <img
                          src={s.file}
                          alt={s.label}
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                      <span className="min-w-0 truncate text-[11px] font-bold text-[#1A202C]">
                        {normalizePetName(s.label)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Urgency Re-Ranking Bar with Cause-and-Effect Cue */}
          {matches.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE9D8] bg-[#FFF9E6] px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#1877F2]" />
                <div>
                  <label
                    htmlFor="urgency-slider"
                    className="block text-xs font-extrabold text-[#1A202C] tabular-nums"
                  >
                    Prioritize Overlooked Pets: {Math.round(urgencyWeight * 100)}%
                  </label>
                  <p className="text-[11px] text-[#5A6577] tabular-nums">
                    Avg wait risk of Top 8:{" "}
                    <strong className="text-[#B45309]">{avgUrgencyPct}%</strong> ·{" "}
                    {urgencyWeight === 0
                      ? "Pure visual lookalikes"
                      : urgencyWeight >= 0.35
                        ? "Strongly boosting high-need rescues"
                        : "Balanced lookalike + shelter need"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-bold text-[#5A6577]">Lookalike</span>
                <input
                  id="urgency-slider"
                  type="range"
                  min={0}
                  max={0.5}
                  step={0.05}
                  value={urgencyWeight}
                  onChange={(e) => handleUrgencyChange(parseFloat(e.target.value))}
                  className="w-32 accent-[#1877F2] sm:w-44"
                />
                <span className="text-[11px] font-bold text-[#B45309]">High Need</span>
              </div>

              {telemetry ? (
                <div className="flex items-center gap-2 text-[11px] font-bold text-[#4A5568] tabular-nums">
                  <span className="rounded-full bg-white px-2.5 py-1 shadow-xs">
                    {telemetry.catalogSize.toLocaleString()} rescues ·{" "}
                    {telemetry.inferenceMs + telemetry.searchMs}ms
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

        {/* Friendly Low-Confidence / Non-Pet Nudge */}
        {isLowConfidence ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[#F7B924]/70 bg-[#FFF9E6] px-4 py-3 text-xs text-[#7A5200]">
            <Info className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span>
              <strong>Tip for a closer match:</strong> That photo was a bit tricky to read—try a
              brighter close-up of a dog or cat for an even sharper shelter twin!
            </span>
          </div>
        ) : null}

        {/* Loading Skeleton State */}
        {isMatching ? (
          <section className="mt-6" aria-label="Loading matches">
            <div className="mb-3 h-6 w-48 animate-pulse rounded-lg bg-[#E8E0CC]" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-2xl border border-[#E8E0CC] bg-white"
                >
                  <div className="aspect-[4/3] w-full animate-pulse bg-[#EFE9D8]" />
                  <div className="space-y-2.5 p-3.5">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-[#EFE9D8]" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-[#F5F0E3]" />
                    <div className="h-8 w-full animate-pulse rounded-xl bg-[#EFE9D8]" />
                    <div className="h-9 w-full animate-pulse rounded-xl bg-[#DCE8FA]" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Initial Spotlight Grid (shown before first match so landing page feels alive) */}
        {!isMatching && matches.length === 0 && initialSpotlight.length > 0 ? (
          <section className="mt-6" aria-label="Overlooked Rescues Waiting Longest">
            <div className="mb-3.5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#1A202C] sm:text-xl">
                  Overlooked Rescues Waiting Longest Right Now
                </h2>
                <p className="text-xs text-[#5A6577]">
                  High-priority Malaysian shelter pets estimated to wait 100+ days. Upload your pet above to find your personal lookalike!
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {initialSpotlight.map((m, idx) => (
                <PetProfileCard
                  key={m.pet.id}
                  match={m}
                  index={idx}
                  sponsoredRm={sponsoredByPet[m.pet.id] ?? 0}
                  isSpotlight
                  onSponsor={setActiveSponsor}
                />
              ))}
            </div>
          </section>
        ) : null}

        {/* Results Grid */}
        {!isMatching && matches.length > 0 ? (
          <section
            id="twin-results"
            ref={resultsRef}
            className="mt-6 scroll-mt-28"
            aria-label="Matched Shelter Twins"
          >
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-[#1A202C] sm:text-2xl">
                  Your Top {visibleMatches.length} Shelter Twins
                </h2>
                <p className="text-xs text-[#5A6577]">
                  Tap any pet to view full health notes, story, and care goal details.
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
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      {activeSponsor ? (
        <SponsorModal
          key={activeSponsor.pet.id}
          match={activeSponsor}
          userPhotoUrl={userPhotoUrl}
          onClose={() => setActiveSponsor(null)}
          onConfirmSponsor={handleConfirmSponsor}
        />
      ) : null}

      {showEconomics ? (
        <UnitEconomicsModal
          open={showEconomics}
          onClose={() => setShowEconomics(false)}
        />
      ) : null}

      {/* Photo Zoom Lightbox */}
      {zoomPhotoUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Zoomed pet photo"
          onClick={() => setZoomPhotoUrl(null)}
        >
          <div
            className="modal-enter relative max-h-[85vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomPhotoUrl(null)}
              aria-label="Close zoom preview"
              className="pressable absolute right-3.5 top-3.5 z-10 rounded-full bg-black/65 p-1.5 text-white hover:bg-black/85"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={zoomPhotoUrl}
              alt="Zoomed pet preview"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
