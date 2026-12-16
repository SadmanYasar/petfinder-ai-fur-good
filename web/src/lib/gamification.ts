import type { PetRecord } from "./types";

/**
 * Goal-Gradient Progress: deterministic demo community base funding (25%..65%)
 * plus the user's live session sponsorship so donors can complete a pet's care goal.
 */
export function getPetGoalState(pet: PetRecord, userSponsoredRm: number) {
  let hash = 0;
  for (let i = 0; i < pet.id.length; i++) {
    hash = (hash * 31 + pet.id.charCodeAt(i)) % 997;
  }
  const goalRm = pet.bounty_rm * 2;
  const seedPct = 0.25 + (hash % 41) / 100;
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
