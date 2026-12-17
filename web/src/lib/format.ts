/** Clean messy raw listing titles like "SNICKERS!! (dumped At Megam)" -> "Snickers". */
export function normalizePetName(raw: string): string {
  const cleaned = raw
    .replace(/\([^)]*\)/g, "")
    .replace(/\([^)]*$/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/\[[^\]]*$/g, "")
    .replace(/[!?.]{2,}/g, "")
    .replace(/[-–—]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Rescue Friend";

  // Convert ALL-CAPS names to clean Title Case
  const isAllCaps = cleaned === cleaned.toUpperCase() && /[A-Z]/.test(cleaned);
  if (isAllCaps) {
    return cleaned
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 26);
  }
  return cleaned.slice(0, 26);
}

export function formatAgeShort(months: number): string {
  if (months < 12) return `${months} mo${months === 1 ? "" : "s"}`;
  const yrs = Math.floor(months / 12);
  const rem = months % 12;
  return rem === 0 ? `${yrs} yr${yrs === 1 ? "" : "s"}` : `${yrs}y ${rem}m`;
}
