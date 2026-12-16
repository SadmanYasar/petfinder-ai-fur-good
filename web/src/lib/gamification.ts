import type { PetRecord } from "./types";

const STORAGE_KEY = "pf_shelter_twin_passport_v1";

export interface PassportState {
  matchesCount: number;
  totalRm: number;
  sponsoredByPet: Record<string, number>;
  overlookedHelped: number;
  cardsDownloaded: number;
  lastVisitDate: string;
  streakDays: number;
}

export interface GuardianBadge {
  id: string;
  label: string;
  desc: string;
  unlocked: boolean;
}

export interface GuardianRank {
  title: string;
  nextTitle: string | null;
  progressPct: number;
  nextHint: string;
}

export function getDefaultPassport(): PassportState {
  const today = new Date().toISOString().slice(0, 10);
  return {
    matchesCount: 0,
    totalRm: 0,
    sponsoredByPet: {},
    overlookedHelped: 0,
    cardsDownloaded: 0,
    lastVisitDate: today,
    streakDays: 1,
  };
}

export function loadPassport(): PassportState {
  if (typeof window === "undefined") return getDefaultPassport();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPassport();
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    const today = new Date().toISOString().slice(0, 10);
    const prevDate = parsed.lastVisitDate ?? today;
    let streak = parsed.streakDays ?? 1;

    if (prevDate !== today) {
      const diffMs = new Date(today).getTime() - new Date(prevDate).getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      streak = diffDays === 1 ? streak + 1 : 1;
    }

    return {
      matchesCount: parsed.matchesCount ?? 0,
      totalRm: parsed.totalRm ?? 0,
      sponsoredByPet: parsed.sponsoredByPet ?? {},
      overlookedHelped: parsed.overlookedHelped ?? 0,
      cardsDownloaded: parsed.cardsDownloaded ?? 0,
      lastVisitDate: today,
      streakDays: streak,
    };
  } catch {
    return getDefaultPassport();
  }
}

export function savePassport(state: PassportState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private-mode storage errors
  }
}

export function getGuardianRank(state: PassportState): GuardianRank {
  const pts = state.matchesCount * 10 + state.totalRm * 2 + state.cardsDownloaded * 15;
  if (pts >= 220) {
    return {
      title: "Rescue Champion",
      nextTitle: null,
      progressPct: 100,
      nextHint: "Top rank unlocked! You are a hero for Malaysian rescues.",
    };
  }
  if (pts >= 100) {
    return {
      title: "Shelter Hero",
      nextTitle: "Rescue Champion",
      progressPct: Math.min(100, Math.round(((pts - 100) / 120) * 100)),
      nextHint: "Sponsor one more rescue pet to reach Rescue Champion",
    };
  }
  if (pts >= 30) {
    return {
      title: "Kind Paw",
      nextTitle: "Shelter Hero",
      progressPct: Math.min(100, Math.round(((pts - 30) / 70) * 100)),
      nextHint: "Sponsor RM 35+ in shelter care to reach Shelter Hero",
    };
  }
  if (pts >= 10) {
    return {
      title: "Twin Seeker",
      nextTitle: "Kind Paw",
      progressPct: Math.min(100, Math.round(((pts - 10) / 20) * 100)),
      nextHint: "Sponsor your first rescue twin to unlock Kind Paw",
    };
  }
  return {
    title: "Curious Friend",
    nextTitle: "Twin Seeker",
    progressPct: 15,
    nextHint: "Match your first pet photo to become a Twin Seeker",
  };
}

export function getGuardianBadges(state: PassportState): GuardianBadge[] {
  const sponsoredCount = Object.keys(state.sponsoredByPet).length;
  return [
    {
      id: "first-twin",
      label: "First Twin Found",
      desc: "Matched a pet photo",
      unlocked: state.matchesCount >= 1,
    },
    {
      id: "kind-paw",
      label: "Kind Paw",
      desc: "Funded a rescue care goal",
      unlocked: sponsoredCount >= 1,
    },
    {
      id: "overlooked-hero",
      label: "Overlooked Hero",
      desc: "Helped a 40%+ long-stay pet",
      unlocked: state.overlookedHelped >= 1,
    },
    {
      id: "keepsake-sharer",
      label: "Keepsake Collector",
      desc: "Saved a Twin Sponsor card",
      unlocked: state.cardsDownloaded >= 1,
    },
  ];
}

/**
 * Goal-Gradient Progress: deterministic demo community base funding (25%..65%)
 * plus the user's live sponsorship so donors can push a pet's goal to 100%!
 */
export function getPetGoalState(pet: PetRecord, userSponsoredRm: number) {
  let hash = 0;
  for (let i = 0; i < pet.id.length; i++) {
    hash = (hash * 31 + pet.id.charCodeAt(i)) % 997;
  }
  const goalRm = pet.bounty_rm * 2; // e.g., RM 40, RM 70, RM 90, RM 100
  const seedPct = 0.25 + (hash % 41) / 100; // 25% .. 65%
  const communityBaseRm = Math.round((goalRm * seedPct) / 5) * 5;
  const raisedRm = communityBaseRm + userSponsoredRm;
  const remainingRm = Math.max(0, goalRm - raisedRm);
  const pct = Math.min(100, Math.round((raisedRm / goalRm) * 100));

  return {
    goalRm,
    raisedRm,
    remainingRm,
    pct,
    isCompleted: remainingRm === 0,
  };
}
