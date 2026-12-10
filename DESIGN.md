# FakeCheck Design System

Single source of truth for FakeCheck styling, typography, colour tokens, layout, and UI patterns.

## 1. Mood & Principles
- **Mood:** Calm, precise, trustworthy. Lots of air, hairline borders, light type weights, restrained colour.
- **Elevation:** Flat surfaces with 1px hairline borders. `shadow-sm` at most; no heavy drop shadows.
- **Restraint:** No emoji. No decorative gradients except one subtle overlay (`bg-gradient-to-b from-ink/60 to-transparent` or subtle top/bottom dark vignette) in the dark hero.
- **Accessibility:** Minimum 4.5:1 text contrast. Minimum 44px (`min-h-11`) tap target for interactive controls. Visible focus ring (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss`) on all interactive elements. One `<h1>` per page. Every input has a `<label>`.
- **Motion:** Subtle fade or slide-up on load and 200ms–700ms hover transitions, strictly gated behind `motion-safe:` / `@media (prefers-reduced-motion: no-preference)`.
- **Copy tone:** Calm and plain (e.g., *"Check a code in seconds. Know before you buy."*). Never overpromise health or legal outcomes.

---

## 2. Typography
- **Primary font:** `Inter` only, weights `200`, `300`, `400`, `500`, `600`, loaded via `next/font/google` in `src/app/layout.tsx` (no CDN links, no Geist, no Bricolage Grotesque, no DM Sans, no JetBrains Mono).
- **Theme mapping:** Expose `--font-inter` as `--font-sans` in Tailwind `@theme inline`. Set `-webkit-font-smoothing: antialiased` on `html` and `body`.
- **Code monospace exception:** Product codes (and code-input / raw JSON blocks) use the system monospace stack (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`) with zero external font imports so `0`/`O` and `1`/`I` stay distinguishable.

### Type Scale & Roles
| Role | Weight | Size & Tracking | Usage |
| --- | --- | --- | --- |
| Display Headline | Line 1: `200` (extralight)<br>Line 2: `600` (semibold) | `text-5xl` on mobile; `lg:text-7xl` (line 1) & `lg:text-9xl` (line 2), `tracking-tight`, line 2 pulled up slightly (`-mt-1 sm:-mt-2 lg:-mt-4`) to overlap bottom of line 1 | Dark Hero headline |
| Page / Section Heading | `300` (light) | `text-2xl`–`text-4xl`, `tracking-tight` | Section `<h2>` headings, page `<h1>` titles |
| Big Numerals | `200` (extralight) | `text-4xl`–`text-6xl`, `tabular-nums`, `tracking-tight` | Live platform stats, dashboard KPI totals |
| Body | `400` (regular) | `15px`–`16px` (`text-[15px]` / `text-base`), `leading-relaxed`, `text-muted-text` | Prose, descriptions, empty states |
| Labels / Badges / Buttons / Table Headers | `500` (medium) | `12px`–`13px` (`text-xs`), `uppercase`, `tracking-[0.12em]` | Form labels, `<th>`, pills, primary/secondary buttons |

---

## 3. Colour Tokens (Tailwind v4 `@theme inline`)
Defined in `src/app/globals.css`:

| Token | Hex | CSS Variable | Purpose |
| --- | --- | --- | --- |
| `background` | `#F6F5F1` | `--color-background` | Page canvas (warm off-white) |
| `surface` | `#FCFBF8` | `--color-surface` | Card / elevated paper surface |
| `ink` | `#141613` | `--color-ink` | Primary text, primary buttons, dark sections |
| `muted` | `#ECEAE3` | `--color-muted` | Subtle tracks, pill/input fills, skeleton backgrounds |
| `muted-text` | `#6A6D66` | `--color-muted-text` | Secondary copy, table headers, helper text |
| `border` | `#DDDAD1` | `--color-border` | 1px hairline borders & dividers |
| `moss` | `#6B8E3D` | `--color-moss` | Primary accent, focus rings, GENUINE accent |
| `moss-text` | `#4F6B2A` | `--color-moss-text` | GENUINE / APPROVED text on 12% moss tint |
| `amber` | `#B7791F` | `--color-amber` | SUSPICIOUS / WARNING / PENDING accent |
| `amber-text` | `#8A5A12` | `--color-amber-text` | SUSPICIOUS / MEDIUM text on 12% amber tint |
| `terracotta` | `#B5472F` | `--color-terracotta` | NOT FOUND / BURNED / HIGH / error accent |
| `terracotta-text` | `#8F3320` | `--color-terracotta-text` | NOT FOUND / BURNED / HIGH / error text on 12% terracotta tint |

### Semantic Verdicts
Never rely on colour alone: every verdict displays a status word + simple linear icon + tinted badge/card.
- **GENUINE / APPROVED:** `#4F6B2A` text on `#6B8E3D/12` tint, `#6B8E3D` accent/icon.
- **SUSPICIOUS / PENDING / MEDIUM:** `#8A5A12` text on `#B7791F/12` tint, `#B7791F` accent/icon.
- **NOT FOUND / BURNED / REJECTED / HIGH:** `#8F3320` text on `#B5472F/12` tint, `#B5472F` accent/icon.
- **Neutral (`UNUSED`, `CLAIMED`, `LOW`, `NEW`, `REVIEWED`):** `text-ink` or `text-muted-text` on `bg-muted` with hairline `border-border`.

### Dark Sections
- Background: `bg-ink` (`#141613`) with off-white `text-background` (`#F6F5F1`), muted copy `text-background/70`, hairline borders `border-background/15`.

---

## 4. Layout & Spacing
- **Container width:** `max-w-6xl` (`mx-auto w-full px-4 sm:px-6`).
- **Section vertical rhythm:** `py-12` on mobile (`< 768px`), `md:py-20` to `lg:py-28` on desktop.
- **Responsive floor:** Clean layout from `360px` wide up with zero horizontal page scroll (`overflow-x-auto` wraps tables).

---

## 5. Components & Patterns
- **Cards (`Card`):** `rounded-2xl border border-border bg-surface transition-colors duration-300 hover:border-ink/30` (hairline border, darkens slightly on hover, no heavy shadow).
- **Buttons (`Button`, `ButtonLink`):**
  - `min-h-11` (44px tap height), `rounded-full`, `text-xs font-medium uppercase tracking-[0.12em]`.
  - Primary: `bg-ink text-background hover:bg-ink/85`.
  - Secondary: `border border-border bg-transparent text-ink hover:border-ink/40 hover:bg-muted/50`.
  - Trailing arrow nudges `4px` right (`motion-safe:group-hover:translate-x-1`) on hover.
  - Focus ring: `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-moss`.
- **Inputs & Selects (`FormField` + input styles):**
  - `min-h-11 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-[15px] text-ink`.
  - Focus: `focus:border-moss focus:outline-none focus:ring-2 focus:ring-moss/25`.
  - Label above in label style (`text-xs font-medium uppercase tracking-[0.12em] text-muted-text`).
  - Errors in `text-terracotta-text` with a small line alert icon.
- **Tables (`Table`):**
  - Wrapped in `overflow-x-auto` so mobile scrolls only the table.
  - No vertical borders; hairline row dividers (`border-b border-border`).
  - Header cells in label style (`text-xs font-medium uppercase tracking-[0.12em] text-muted-text`) with generous padding (`px-4 py-3`).
- **StatusBadge (`StatusBadge`):**
  - Pill (`rounded-full px-3 py-1 text-xs font-medium uppercase tracking-[0.12em]`) with 12% tint background and darker accessible text + optional icon.
- **ProgressBar (`ProgressBar`):**
  - `h-1` (4px) height, `bg-muted` track, coloured fill (`bg-moss`, `bg-amber`, `bg-terracotta`), `rounded-full overflow-hidden`. Used on `/brand/dashboard` and `/regulator` inline bars.
- **Link Lists (`LinkRow`):**
  - Bottom hairline (`border-b border-border` or `border-background/15` on dark sections), `min-h-11`, arrow slides in from `-8px` (`-translate-x-2 opacity-0 motion-safe:group-hover:translate-x-0 group-hover:opacity-100`) on hover.
- **Icons:**
  - Thin line icons in Solar Linear style via offline bundled `@iconify/react` + `@iconify-icons/solar` (or inline SVGs with `strokeWidth={1.5}` if needed). Used sparingly for verdicts, arrows, alert, check.
- **Printable QR Sheet (`/brand/batches/[id]/sheet`):**
  - Screen chrome uses the FakeCheck design system inside `.no-print`.
  - The printable QR grid and `@media print` CSS stay pure `#ffffff` background with pure `#000000` QR codes and mono code text.
