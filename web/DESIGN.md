# DESIGN.md — Shelter Twin (PetFinder.my AI Fur Good)

## 1. Brand Personality & Color Tokens
Warm, trustworthy, approachable Malaysian animal-welfare aesthetic inspired by PetFinder.my's mobile app and website:

| Token | Hex | Usage |
|---|---|---|
| `--pf-blue` | `#1877F2` | Primary actions, active tabs, match pills, interactive focus |
| `--pf-blue-dark` | `#1361C7` | Primary button hover state |
| `--pf-gold` | `#F7B924` | Signature PetFinder trust ribbon & warm highlight accents |
| `--pf-butter` | `#FFF8DC` | Outer page canvas (warm, inviting, never sterile white) |
| `--pf-surface` | `#FFFFFF` | Primary cards, hero sheet, modals |
| `--pf-surface-warm` | `#FFFDF7` | Secondary recessed panels, upload dropzone, preview frame |
| `--pf-green` | `#28A745` | `FOR ADOPTION` ribbon, 100% funded state, verified checkmarks |
| `--pf-amber` | `#D97706` | High long-stay urgency warning (`>= 40%`) |
| `--pf-border` | `#E8E0CC` | Soft warm hairline borders |
| `--pf-ink` | `#1A202C` | Primary headings & high-contrast body text |
| `--pf-muted` | `#5A6577` | Secondary metadata & helper copy |

---

## 2. Typography System (`next/font/google`)
- **Display / Headings & Buttons:** `Plus Jakarta Sans` (`600`, `700`, `800`, tight tracking `-0.02em`) — warm, friendly, modern geometric personality.
- **Body & UI Metadata:** `Nunito` (`400`, `600`, `700`) — rounded, approachable pet-friendly readability.
- **Numeric Data:** Always apply `tabular-nums` to match percentages, RM amounts, latency, and goal progress bars so numbers never jitter.

---

## 3. Responsive Layout & Breakpoint Contract
- **Mobile (`360px–639px`):**
  - Single-row sticky header with `whitespace-nowrap` on brand and action buttons—zero awkward text wrapping or overflow.
  - Compact single-line trust strip (`Private & Instant · Photos stay on your device`).
  - Stacked hero (`Upload Zone` first, `Sample Pets` below in a crisp `grid-cols-3` square grid).
  - Auto-scroll smoothly to `#twin-results` once matching completes so mobile users immediately see their matches.
- **Tablet (`640px–1023px`):** 2-column pet card grid (`sm:grid-cols-2`), horizontal urgency slider bar.
- **Desktop (`1024px+`):** `max-w-6xl` centered sheet, 12-column hero split (`7/5`), 4-column pet card grid (`lg:grid-cols-4`).

---

## 4. Image Aspect-Ratio & Framing Contract (Zero Distortion)
- **Pet Cards:** `aspect-[4/3]` container, `h-full w-full object-cover object-center`, `loading="lazy"`.
- **Query Preview:** `aspect-[4/3]` container, `h-full w-full object-cover object-center`.
- **Sample Pet Chips:** `aspect-square` container, `h-full w-full object-cover object-center`.
- **Sponsor Modal Hero:** `aspect-[16/10]` (`max-h-56`) container, `h-full w-full object-cover object-center`.
- **Mascot Illustration:** Fixed height `h-32 sm:h-36 w-auto object-contain` (never stretched or cropped).

---

## 5. Psychology & UX Navigation Patterns
1. **Hick's Law (Low Friction):** One unmistakable primary CTA (*Choose Pet Photo*) + 1-click sample pets + 1-click *Surprise Me* empathy hook.
2. **Goal-Gradient Effect:** Every pet card displays a live care-goal bar (*"RM 15 / RM 40 — Just RM 25 left"*) so donors feel immediate agency.
3. **Tangible Impact Anchoring:** RM tiers map directly to concrete outcomes (`RM 10 = 2 meals`, `RM 20 = 4 meals`, `RM 35 = 1 vaccine`, `RM 50 = Vet check`).
4. **Progressive Disclosure:** Warm, jargon-free copy on the main page; all ML validation metrics, backbone shootout bars, and unit economics live cleanly inside the tabbed **How It Works** modal.
5. **Effortless Navigation:** Quick filter pills (`All`, `Dogs`, `Cats`, `Needs Help Most`) above results + smooth scroll-to-results after matching + `"Try Another Photo"` jump-back button.

---

## 6. Motion & Micro-Interaction Contract (`emil-design-eng`)
- **Custom Easing:** `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (never `ease-in` for UI).
- **Durations:** Buttons `160ms`, hovers `200ms`, modals `200ms`, card entrances `260ms`.
- **Tactile Press:** Every interactive button uses `.pressable` (`:active { transform: scale(0.97) }`).
- **Natural Entry:** Modals enter from `scale(0.96); opacity: 0` (never `scale(0)`).
- **Pointer-Gated Hovers:** Card hover lift (`translateY(-2px)`) only inside `@media (hover: hover) and (pointer: fine)`.
- **Accessibility:** Full `@media (prefers-reduced-motion: reduce)` fallback disabling transforms and scroll animations.
