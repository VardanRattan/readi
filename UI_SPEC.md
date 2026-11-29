# Readi — UI/UX Design & Frontend Specification

> **Document Status:** Authoritative Visual & Interaction Specification (`PROPOSED` — awaiting user review alongside `PROJECT.md`)  
> **Companion Blueprint:** [PROJECT.md](./PROJECT.md) (Authoritative for product scope, data models, routes, and API contracts)  
> **Target Stack:** Next.js App Router, TypeScript, Tailwind CSS, Bun (`bun --bun`), `@fontsource` self-hosted fonts, `lucide-react`  
> **Last Updated:** 2026-11-28

---

## 1. Product & UX Summary

**Readi** is an evidence-first employability workspace for students and early-career job seekers. Instead of presenting a noisy career portal or generic "ATS score" dashboard, the UX centers on one calm, high-signal diagnostic loop:

**Primary 3-Minute Demo Path (MVP):** Pick Seeded Persona → Pick Preset JD → Analyze → Read **Application Verdict + Dual Scores + Inline Proof + Static Roadmap**.  
**Secondary Custom Path:** Paste Resume (`parse-text` in MVP; PDF upload in Level 2) or Edit Profile (cloning presets safely) → Paste Custom JD → Analyze.

### Concept & UX Thesis

- **Concept Thesis:** _"Editorial Career Critique Desk: Immediate Application Decision → Dual-score clarity (Compatibility vs. Readiness) → Three-tier proof diagnosis with inline evidence → Prioritized proof roadmap."_
- **Key UX Differentiator:** Make the difference between **"listed a keyword"** and **"proved it with a project"** unmistakable at first glance with inline proof snippets, and answer **"Am I ready to apply, and what is my next best proof to build?"** immediately.
- **Scope Alignment Note:** Per `PROJECT.md` Section 9, **4 MVP routes** (`/`, `/profile`, `/analyze`, `/analysis/[id]`) + **1 Level 2 route** (`/compare`) cover the entire product. No marketing splash pages, settings pages, or auth walls are added.
- **Flagged Alignment Notes vs. `PROJECT.md`:**
  - `PROJECT.md` (`UNRESOLVED-03`) is resolved in favor of **minimal SVG score arcs + crisp CSS horizontal bars** (zero `recharts` SSR/Bun quirks).
  - Self-hosted `.woff2` fonts via `@fontsource` packages are specified for offline hackathon venue reliability (frontend-only dependency; no backend impact).

---

## 2. Design Principles

1. **Application Decision First:** Answer _"Ready to Apply / Build Proof First / Close Core Gaps First"_ and _"Next Best Action"_ at the top of the report—never hide the takeaway behind dashboard scrolling.
2. **Calm Editorial Precision (No Generic AI-Slop Dark Neon):** High-contrast warm paper canvas with ink typography, hairline dividers, and restrained semantic color—legible on both laptop screens and bright hackathon judging projectors.
3. **Zero-Risk Demo & Forgiving Inputs:** Seeded contrasting personas (`Aarav` vs. `Meera`) run end-to-end in 3 clicks without touching a parser; custom pasted resumes (`parse-text`) and Level 2 PDF uploads always pass through an editable 6-pillar review screen.
4. **Backend-Authoritative Truth:** Frontend never invents or sums score deltas locally; all scores, verdicts, and Level 2 Simulator recalculations come directly from FastAPI.
5. **Fast 24-Hour Buildability:** Reuse one small set of primitives (`Card`, `Badge`, `StatusBanner`, `Tabs`, `Button`); defer custom animations, modals, and print styles until Level 1 MVP passes end-to-end QA.

---

## 3. Visual Direction

- **Aesthetic Family:** **Warm Paper Studio** (inspired by an editorial portfolio review desk / career diagnostic notebook).
- **Restrained Surface Philosophy:**
  - Warm archival paper background (`#f8f6f1`) paired with crisp white elevated primary cards (`#ffffff`) and subtle recessed warm-stone wells (`#f1ede4`).
  - **Restrained Elevation:** Reserve box shadows and borders **strictly** for top-level primary cards and `<dialog>` modals. Nested skill rows, roadmap items, and table entries sit on flat surfaces separated by one subtle `1px` hairline divider (`divide-y` with `--line-hairline`)—no nested card-inside-card clutter.
- **Semantic Color Restraint:**
  - **Deep Forest Sage (`#2f5d50`)** = Primary actions, **Strong (Proven)** skills, `"Ready to Apply"` verdict, positive Simulator deltas.
  - **Warm Amber / Ochre (`#b45309`)** = **Weak / Unverified** skills (needs project proof), `"Build Proof First"` verdict.
  - **Brick Terracotta (`#b91c1c`)** = **Missing** required skills, `"Close Core Gaps First"` verdict, and validation errors.
  - Neutral slate/stone (`#57534e`) for secondary metadata, so semantic colors carry real diagnostic meaning.

---

## 4. Color Tokens

Define CSS custom properties in `frontend/src/app/globals.css` (using perceptual `color-mix(in oklab, ...)` derivations where supported, with hex fallbacks):

| Token Name                | Value / Formula                                 | Usage                                                                                                 |
| :------------------------ | :---------------------------------------------- | :---------------------------------------------------------------------------------------------------- |
| `--bg-canvas`             | `#f8f6f1`                                       | Main page background                                                                                  |
| `--surface-card`          | `#ffffff`                                       | Primary elevated cards, forms, panels                                                                 |
| `--surface-well`          | `#f1ede4`                                       | Recessed wells, dropzones, inactive tabs, code/snippet boxes                                          |
| `--surface-soft`          | `color-mix(in oklab, #f8f6f1 55%, #ffffff)`     | Subtle alternating rows / sticky headers                                                              |
| `--ink-primary`           | `#1c1917`                                       | Headings, primary copy, primary numbers                                                               |
| `--ink-secondary`         | `#57534e`                                       | Descriptions, labels, subtitles                                                                       |
| `--ink-muted`             | `#78716c`                                       | Placeholders, timestamps, tertiary hints                                                              |
| `--line-hairline`         | `rgba(28, 25, 23, 0.09)`                        | Card borders, section dividers                                                                        |
| `--line-strong`           | `rgba(28, 25, 23, 0.18)`                        | Input borders, hover outlines, `<kbd>` edges                                                          |
| `--accent-primary`        | `#2f5d50`                                       | Primary buttons, active nav/tab indicators, Strong status                                             |
| `--accent-primary-hover`  | `#24493f`                                       | Hover state for primary buttons                                                                       |
| `--accent-primary-soft`   | `color-mix(in oklab, #2f5d50 11%, #ffffff)`     | Strong skill pill fill, positive delta tint                                                           |
| `--status-weak`           | `#b45309`                                       | Weak/Unverified skill text & gauge markers                                                            |
| `--status-weak-soft`      | `color-mix(in oklab, #d97706 12%, #ffffff)`     | Weak skill badge background                                                                           |
| `--status-weak-border`    | `color-mix(in oklab, #d97706 28%, transparent)` | Weak skill badge border                                                                               |
| `--status-missing`        | `#b91c1c`                                       | Missing skill text, error text                                                                        |
| `--status-missing-soft`   | `color-mix(in oklab, #dc2626 10%, #ffffff)`     | Missing skill badge background                                                                        |
| `--status-missing-border` | `color-mix(in oklab, #dc2626 26%, transparent)` | Missing skill badge border                                                                            |
| `--accent-coach`          | `#6d4aff` _(or warm indigo `#4338ca`)_          | Subtle badge for RTX 3050 AI-tailored coaching (`#4338ca` fits Warm Paper better — **use `#4338ca`**) |
| `--accent-coach-soft`     | `color-mix(in oklab, #4338ca 10%, #ffffff)`     | Coaching status pill fill                                                                             |
| `--focus-ring`            | `#2f5d50`                                       | `2px solid` `:focus-visible` outline with `2px` offset                                                |

### Contrast Verification (WCAG AA+)

- `--ink-primary` (`#1c1917`) on `--bg-canvas` (`#f8f6f1`): **~15.8:1** (AAA).
- `--ink-secondary` (`#57534e`) on `--surface-card` (`#ffffff`): **~7.4:1** (AAA).
- `#ffffff` on `--accent-primary` (`#2f5d50`): **~7.6:1** (AAA).
- `--status-weak` (`#b45309`) on `--status-weak-soft`: **~5.0:1** (AA).
- `--status-missing` (`#b91c1c`) on `--status-missing-soft`: **~5.6:1** (AA).

---

## 5. Typography Tokens

### Font Stack (Self-Hosted Offline via `@fontsource`)

Install in `frontend/package.json`:

- `@fontsource-variable/fraunces` → `--font-display` (Editorial page titles & hero statement)
- `@fontsource-variable/plus-jakarta-sans` → `--font-sans` (UI body, forms, controls, navigation)
- `@fontsource-variable/jetbrains-mono` → `--font-mono` (Scores, percentages, confidence values, hours, shortcuts)

### Global Typography Rules

```css
body {
  font-family:
    var(--font-sans),
    system-ui,
    -apple-system,
    sans-serif;
  -webkit-font-smoothing: antialiased;
  font-feature-settings: "cv11", "ss01";
  color: var(--ink-primary);
  background: var(--bg-canvas);
}
.num-tabular {
  font-variant-numeric: tabular-nums;
}
```

_Rule:_ Never apply `select-none` to `<p>`, headings, snippets, or roadmap advice so users can freely copy skills and feedback.

### Type Scale

| Token             | Font                  | Size / Line-Height                  | Weight | Tracking                     | Usage                                                        |
| :---------------- | :-------------------- | :---------------------------------- | :----- | :--------------------------- | :----------------------------------------------------------- |
| `--text-hero`     | Display Serif         | `clamp(2rem, 3.6vw, 3rem)` / `1.08` | `600`  | `-0.025em`                   | Home `/` primary headline                                    |
| `--text-h1`       | Display Serif         | `1.75rem–2.125rem` / `1.15`         | `600`  | `-0.02em`                    | Route page titles (`/profile`, `/analyze`, `/analysis/[id]`) |
| `--text-h2`       | UI Sans               | `1.25rem` / `1.3`                   | `650`  | `-0.015em`                   | Major section headers                                        |
| `--text-h3`       | UI Sans               | `1rem` / `1.4`                      | `600`  | `-0.01em`                    | Card titles, sub-sections                                    |
| `--text-body`     | UI Sans               | `0.9375rem` (15px) / `1.55`         | `400`  | `0`                          | Standard body text, snippets                                 |
| `--text-small`    | UI Sans               | `0.8125rem` (13px) / `1.45`         | `500`  | `0`                          | Helper text, form labels, secondary meta                     |
| `--text-micro`    | UI Sans / Mono        | `0.75rem` (12px) / `1.3`            | `600`  | `+0.03em` (uppercase labels) | Section kickers, tier badges                                 |
| `--text-score-lg` | Mono (`tabular-nums`) | `2.25rem` (36px) / `1.0`            | `700`  | `-0.03em`                    | Gauge primary score (`78%`)                                  |

---

## 6. Spacing & Layout System

- **Base Unit:** `4px` (`0.25rem`) scale (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`).
- **Max Container Width:** `1200px` (`max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8`).
- **Focused Form Width (`/analyze`, `/profile` single-column parts):** `880px` max for comfortable reading/input line lengths.
- **Border Radii:**
  - `--radius-sm`: `8px` (buttons, inputs, skill chips, `<kbd>` badges)
  - `--radius-md`: `12px` (nested sub-cards, list rows, modals)
  - `--radius-lg`: `16px` (primary cards, dashboard containers)
  - `--radius-pill`: `9999px` (status badges, filter pills)
- **Elevation & Borders:**
  - `--shadow-card`: `0 1px 2px rgba(28,25,23,0.04), 0 12px 32px -16px rgba(28,25,23,0.09), inset 0 1px 0 rgba(255,255,255,0.85)`
  - `--shadow-floating`: `0 20px 50px -12px rgba(28,25,23,0.18), 0 0 0 1px rgba(28,25,23,0.08)` (dialogs, popovers)
  - Hairline dividers: `1px solid var(--line-hairline)` (`divide-y` inside telemetry/skill lists rather than stacking borders inside borders).

---

## 7. Responsive Rules

| Breakpoint                             | Target             | Layout Behavior                                                                                                                                                                                                                              |
| :------------------------------------- | :----------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `< 640px` (Mobile, `375px` min)        | Phone              | Single column (`grid-cols-1`), `16px` horizontal page padding, Dual Gauges stack vertically, Skill Diagnosis tabs scroll horizontally cleanly without overflow, sticky bottom or compact top action bar for "Run Analysis" / "Save Profile". |
| `640px – 1023px` (Tablet)              | Tablet             | 2-column score gauges, 2-column form inputs for basic fields, drawer overlays full width.                                                                                                                                                    |
| `>= 1024px` (Desktop, `1280px–1440px`) | Laptop / Projector | Full workspace grids: Dashboard pairs `Decision Banner` above `Dual Scores (5 cols) + 6-Pillar CSS Bars (7 cols)` above `Skill Diagnosis (7 cols) + Roadmap (5 cols)`.                                                                       |

**Hard Rule:** `0px` horizontal page overflow across `375px`, `768px`, and `1440px`.

---

## 8. Navigation & Route Map

### Persistent Top App Bar (`Navbar.tsx`, Height `60px`)

- **Left:** Readi wordmark/monogram (`Readi` in Display Serif + subtle `"YE-02"` mono tag). Clicking returns to `/`.
- **Center (Desktop) — Level 1 MVP Nav Links:**
  1. `Workspace` (`/`)
  2. `Profile` (`/profile`)
  3. `Analyze JD` (`/analyze`)
     _(Level 2 adds `Compare` (`/compare`) to both desktop and mobile navigation when `/compare` is built; omitted entirely during Level 1.)_
- **Right:** **Active Persona Switcher Dropdown/Selector** (shows current `full_name` + pill `"Preset"` or `"Custom"` + chevron). Switching persona updates `WorkspaceContext` immediately across all pages!
- **Mobile (`< 768px`):** Wordmark + compact Persona pill + clean Menu toggle opening a vertical slide-down nav tray.

### Route Map

1. `/` — Workspace Hub & Quick Start (MVP)
2. `/profile` — 6-Pillar Candidate Profile & Resume Upload/Review (MVP)
3. `/analyze` — Target Job Description Input & Analysis Launcher (MVP)
4. `/analysis/[id]` — Employability Diagnosis, Dual Scores, Evidence & Roadmap Simulator (MVP + Level 2)
5. `/compare` — Saved Analysis History & Multi-JD Comparison (Level 2)

---

## 9. Screen-by-Screen Specifications

### Screen 1: `/` — Workspace Hub & 3-Minute Demo Launcher (`MVP`)

- **Purpose:** Immediate showcase for judges and fast start for students—proves why keyword-stuffing fails within 5 seconds and lets judges launch a live analysis in 1–2 clicks without touching a form.
- **Layout Hierarchy:**
  1. **Top Hero Strip (Asymmetric 12-Col Split, compact — fits above the fold on `1440×900`):**
     - _Left (7 cols):_ Editorial Display Serif headline (_"Know if you are job-ready — before you apply."_), 2-line concrete subcopy explaining Proof Checking + Dual Scores, and 2 CTAs: **Primary (`"Run Instant Demo Analysis →"` — 1-click analyzes active preset persona against Preset JD 1 and opens `/analysis/[id]` directly, or `"Choose Role on /analyze"`)** + **Secondary (`"Test Your Own Resume"` → `/profile`)**.
     - _Right (5 cols):_ **Interactive "Keyword vs. Proven" Card** (compact toggle switching `"Docker listed in Skills"` [`Weak · 45% weight`] vs. `"Docker deployed in Project"` [`Strong · 100% weight`]).
  2. **Contrasting Demo Personas (`2` Cards in MVP; expandable in Level 2):**
     - Displays the seeded profiles from `GET /api/profiles` (`Aarav Sharma — Weak Proof / Keyword-Heavy` vs. `Meera Nair — Strong Builder Missing Cloud Tools`) plus any user-created custom profiles.
     - Shows name, headline, counts (`8 skills · 1 project · 0 mo exp`), active indicator, and direct actions: **1-click `"Analyze vs. Backend Intern →"`** (runs `POST /api/analyses` and opens `/analysis/[id]`), `"Choose Custom JD"` (`/analyze`), or `"Edit as New Profile"` (`/profile`).
  3. **Recent Analyses Strip (Conditional — shown if `GET /api/analyses` has rows):**
     - Compact hairline-divided list showing Profile → Target JD Title, Verdict badge, Compatibility %, Readiness %, date, and `"Open Report →"` (`/analysis/[id]`).
- **Mobile (`375px`):** Headline + CTAs stack first; Persona cards stack cleanly; preview card sits below CTAs.

---

### Screen 2: `/profile` — 6-Pillar Profile Builder & Editable Resume Review (`MVP` paste-text / `Level 2` PDF)

- **Purpose:** Satisfies FR-01 & FR-02a in MVP (plus FR-02b PDF upload in Level 2) without risking mutation of seeded presets.
- **Layout Hierarchy (Single-Column Focused Workspace `max-w-[920px]`):**
  1. **Header Bar & Preset Guard:** Active Profile selector / `"+ New Blank Profile"` / `"Reset Presets"` (clicking `"Reset Presets"` calls `POST /api/profiles/reset-presets`, immediately reloads `GET /api/profiles` into `WorkspaceContext`, and replaces `localStorage` `readi_active_profile_id` only if stale/missing).
     - **Preset Cloning Rule:** If the currently selected profile has `is_preset === true`, inputs open with a clear banner: _"Viewing read-only demo preset. Save edits as your own profile without altering the demo baseline."_ Primary button reads **`"Edit as New Profile (Clone)"`** (`POST /api/profiles/{id}/clone`) or `"Save & Analyze JD →"` (auto-clones then navigates).
  2. **Resume Import Panel:**
     - **MVP (`POST /api/resume/parse-text`):** Expandable `"Paste Resume Text"` textarea (`>= 30` chars) + `"Extract into Form"` button.
     - **Level 2 (`POST /api/resume/parse`):** Drag-and-drop **`.pdf` / `.txt` upload zone** (max 5 MB) added above the paste box once Level 1 passes QA.
     - **Post-Parse Review Banner:** Displays _"Extracted from resume — verify sections below before saving"_ plus any `parser_warnings`.
  3. **6-Pillar Structured Editor (Shared `Card` + hairline `divide-y` sections):**
     - **Basic Info:** Full Name (required), Headline, Email (optional).
     - **1. Technical Skills** & **2. Soft Skills:** `SkillTagInput` chips.
     - **3. Projects _(High-Evidence Pillar)_** & **4. Experience _(High-Evidence Pillar)_:** Dynamic row add/remove.
     - **5. Certifications** & **6. Education:** Dynamic row add/remove.
  4. **Sticky Bottom Action Bar (when dirty / mobile):** Unsaved indicator + `"Save Profile"` (disabled while pending) + `"Save & Analyze JD →"`. Drafts preserved in `localStorage` if a save fails.

---

### Screen 3: `/analyze` — Target JD Input & Launcher (`MVP`)

- **Purpose:** Pair the active candidate profile with a controlled preset JD or custom JD and launch deterministic analysis (`POST /api/analyses`).
- **Layout Hierarchy (2-Column Desktop Split `12 cols`: Left 4 cols = Candidate Snapshot; Right 8 cols = Target JD):**
  - **Left Column — Active Candidate Summary Card:**
    - Displays active profile name, headline, 6-pillar counts, `"Switch Persona"` dropdown, and `"Edit / Clone Profile"` link (`/profile`).
    - Blocks or warns cleanly if the selected profile has 0 skills, 0 projects, and 0 experience.
  - **Right Column — Target Job Description Selector & Editor:**
    - **Controlled Preset JD Chips (`GET /api/jds`):** Clicking a preset card (e.g., _Backend Software Engineer Intern — NovaPay_) selects `jd_id` and previews its text/title/level; editing the text switches seamlessly to `jd_input`.
    - **Custom JD Form:** Job Title (required), Company (optional), Level (`Intern` / `Entry` / `Junior`), JD Textarea (`50–15,000` chars).
    - **Primary Action:** `"Analyze Compatibility & Readiness"` (disabled while request is in flight to prevent duplicate `POST`s → navigates to `/analysis/[id]`).
- **Loading State:** Client-side simulated status label cycling cleanly inside the button/card (_"Parsing JD skills → Matching project evidence → Generating roadmap..."_) while awaiting the single `POST /api/analyses` response (no backend streaming assumed).

---

### Screen 4: `/analysis/[id]` — Employability Diagnosis & Roadmap (`MVP` + `Level 2`)

This is the **flagship demo screen**. It immediately answers **"Should I apply?"** and **"What should I build next?"** above the fold.

- **Header Strip:**
  - Context: `[Profile Name]` → `[JD Title @ Company]` (`Intern/Entry/Junior`) + Engine Badge (`fastembed_cpu` or `tfidf_fallback`).
  - Actions: `"Analyze Another JD"` (`/analyze`), plus Level 2 actions `"Compare Roles"` (`/compare`) and `"Print Report"` (`window.print()`, optional L2).

- **Band 0 — Application Decision Verdict Banner (Top Priority Callout):**
  - Displays deterministic `decision_verdict` badge (**`"Ready to Apply"`** in Sage / **`"Build Proof First"`** in Amber / **`"Close Core Gaps First"`** in Brick) alongside **`next_best_action`** (e.g., _"Next Best Proof: Containerize an existing backend service with Docker"_).

- **Band 1 — Executive Score Overview (`12 cols`: 5 cols Dual Scores + 7 cols 6-Pillar CSS Bars):**
  - **Left (Dual Score Display — `ScoreDisplay.tsx`):**
    - Side-by-side **JD Compatibility Score** _(labeled: "Role-specific match to this JD")_ vs. **Job Readiness Score** _(labeled: "Holistic employability across 6 pillars & project depth")_ (`tabular-nums`). In Level 1, simple crisp SVG score rings or numeric meters; in Level 2, overlays **backend-returned** Simulator delta pill (`+12.0% simulated`) and `"Reset Simulation"` button (`completed_roadmap_ids: []`).
    - Diagnostic 2-sentence `summary_text` directly below.
  - **Right (6-Pillar Breakdown — `PillarChart.tsx`):**
    - 6 crisp **CSS horizontal progress bars** (`Technical Skills 30%`, `Projects & Proof 25%`, `Experience 15%`, `Soft Skills 10%`, `Certifications 10%`, `Education 10%`) showing exact `0–100` in mono `tabular-nums`, reconciling directly with the weighted `Job Readiness Score`.

- **Band 2 — Core Diagnostic Split (`12 cols`: Left `7 cols` Skill Diagnosis + Right `5 cols` Roadmap):**
  - **Left Column (`7 cols` — `SkillDiagnosisTabs.tsx`):**
    - Segmented Tab Bar: `Strong (Proven)` | `Weak / Unverified` | `Missing` | `All`.
    - Hairline-divided (`divide-y`) rows—each row displays:
      - Skill Name + Tier Badge (`Required` / `Preferred` / `Soft`) + Match Method (`Exact`, `Alias`, `Semantic 84%`).
      - **Inline Evidence Line (MVP Required!):** Every `Strong` and `Weak` row directly prints its 1-line `evidence_source` + `evidence_snippet` (e.g., `Proven in Expense Tracker API: "Built REST APIs with Python and FastAPI..."` or `Unverified: Listed in Technical Skills only — no project proof`).
      - _(Level 2)_ Clicking a row opens `EvidenceDialog.tsx` (`<dialog>`) for expanded full-snippet inspection.
  - **Right Column (`5 cols` — `RoadmapPanel.tsx`):**
    - **Level 1 MVP:** Clean static ordered list of Roadmap Step items (Priority Badge `P1–P4`, `~estimated_hours`, `why_it_matters`, highlighted `proof_project` callout, prerequisites, resource links).
    - **Level 2 Upgrade:** Adds backend-authoritative `"Simulate Done"` checkboxes (`PATCH /api/analyses/{id}/simulator` — disabled while pending, persists checkpoints on the `Analysis` row across refresh) and optional non-blocking `POST /api/analyses/{id}/coach` polish badge (`coaching_status`: `"disabled" | "pending" | "enhanced" | "fallback"`).
    - **Empty Roadmap State:** Sage banner: _"Zero critical gaps detected — your profile shows verified proof for every core requirement."_

- **Print Layout (`@media print` — Optional Level 2 Polish):**
  - Pure CSS print rules hiding `Navbar`, action buttons, and Simulator checkboxes. No backend export service.

---

### Screen 5: `/compare` — Multi-JD Comparison & History (`Level 2`)

- **Purpose:** Lets students and judges compare one candidate's saved analyses across multiple target roles side-by-side to identify their highest-probability target role.
- **Layout Hierarchy:**
  1. **Profile Filter Bar:** Select candidate profile (`WorkspaceContext` active profile by default).
  2. **Side-by-Side Role Matrix (Responsive Table / Cards on Mobile):**
     - Columns: Role & Company, Level, **JD Compatibility %**, **Job Readiness %**, Strong / Weak / Missing counts, Top Gap to Fix, and `"Open Full Report →"` (`/analysis/[id]`).
     - Highlights the **"Highest Compatibility & Readiness"** row (comparison label for highest average of Compatibility + Readiness among compared JDs—not a recommender) with a subtle sage badge.
  3. **Empty State:** If the active profile has `< 2` analyses, explains what comparison unlocks and links straight to `/analyze`.

---

## 10. Component Inventory

All components live under `frontend/src/components/` (reusing shared `ui/` primitives: `Card`, `Badge`, `Button`, `StatusBanner`, `Tabs`):

| Component                    | Scope    | Responsibility                                                                                                     |
| :--------------------------- | :------- | :----------------------------------------------------------------------------------------------------------------- |
| `ui/*`                       | MVP      | Reusable `Card`, `Badge`, `Button`, `StatusBanner`, `Tabs` primitives with restrained hairline/shadow tokens.      |
| `Navbar.tsx`                 | MVP      | Top navigation, active route highlighting, active Persona Switcher dropdown (with stale-ID recovery), mobile menu. |
| `PersonaCard.tsx`            | MVP      | Compact card for seeded/custom profiles on `/` with pillar counts & 1-click demo actions.                          |
| `ProofComparisonPreview.tsx` | MVP      | Interactive `"Keyword Listed"` vs `"Project Proven"` demo widget in `/` hero.                                      |
| `ProfileForm.tsx`            | MVP      | 6-pillar editable profile form, preset clone guard, `localStorage` draft preservation, validation.                 |
| `ResumeImport.tsx`           | MVP / L2 | Paste-text resume extractor (`parse-text` in MVP) + `.pdf`/`.txt` drag-and-drop (`parse` in L2) + warnings.        |
| `SkillTagInput.tsx`          | MVP      | Accessible tag-chip input with Enter/Comma add, Backspace/click remove, taxonomy autocomplete.                     |
| `JdPickerForm.tsx`           | MVP      | Preset JD selector cards + custom JD title/company/level/text editor with in-flight submit lock.                   |
| `DecisionBanner.tsx`         | MVP      | Prominent Verdict (`Ready to Apply` / `Build Proof First` / `Close Core Gaps First`) + Next Best Action callout.   |
| `ScoreDisplay.tsx`           | MVP / L2 | Dual score meters (`JD Compatibility` vs `Job Readiness`, `tabular-nums`) + L2 backend-synced Simulator deltas.    |
| `PillarChart.tsx`            | MVP      | 6-pillar weighted CSS horizontal bars with weights & `tabular-nums`.                                               |
| `SkillDiagnosisTabs.tsx`     | MVP / L2 | Filterable `Strong / Weak / Missing / All` tabs with **inline evidence snippets** (MVP) + L2 modal trigger.        |
| `EvidenceDialog.tsx`         | L2       | Accessible `<dialog>` modal showing full resume snippet, evidence source, and semantic confidence.                 |
| `RoadmapPanel.tsx`           | MVP / L2 | Static prioritized roadmap cards (MVP), upgraded in L2 with backend-authoritative Simulator checkboxes & `/coach`. |
| `CompareTable.tsx`           | L2       | Side-by-side multi-JD comparison table (collapses to stacked cards on mobile).                                     |

---

## 11. Component Behavior & Interaction States

1. **Persona Switcher (`Navbar.tsx`) & Stale Profile Recovery:**
   - Lists `Presets` grouped above `Your Profiles` + `"+ Create New Profile"`.
   - Stores `readi_active_profile_id` in `localStorage`. If `GET /api/profiles` no longer contains that ID (stale/deleted), `WorkspaceContext` automatically falls back to the first preset persona (`Aarav`) and shows a dismissible info banner.
2. **Skill Tag Input (`SkillTagInput.tsx`):**
   - Typing filters local taxonomy suggestions (fetched once from `GET /api/taxonomy/skills`).
   - Pressing `Enter` or `,` commits chip (deduplicated case-insensitively); clicking `×` or `Backspace` on empty input removes last chip.
3. **Backend-Authoritative Simulator (`ScoreDisplay.tsx` + `RoadmapPanel.tsx` — Level 2):**
   - **No frontend score summing.** When a `"Simulate Done"` checkbox is toggled, frontend disables simulator checkboxes (`isSimulating=true`) and sends `PATCH /api/analyses/{id}/simulator` with the new `completed_roadmap_ids` array.
   - UI updates gauges, 6-pillar CSS bars, and `simulated_decision_verdict` directly from the authoritative API response, persisting checkpoints on the `Analysis` row (refreshing `/analysis/[id]` reproduces the exact simulated state; `"Reset Simulation"` sends `[]`; underlying `Profile` is untouched).
4. **Evidence Inspector (`EvidenceDialog.tsx` — Level 2):**
   - Native HTML `<dialog>` (`showModal()` / `close()`), closes on `Escape` or backdrop click, returns focus to the clicked skill row.
5. **Optional Progressive GPU Coaching (`RoadmapPanel.tsx` — Level 2):**
   - Runs **only** when `ENABLE_OLLAMA_COACH` is enabled on backend and `analysis.coaching_status === "pending"` (guarded against React StrictMode duplicate calls).
   - Non-blocking `"Polishing project wording on local GPU..."` pill updates `summary_text` and `proof_project` prose if `enhanced`, or hides silently on `fallback`—never changing any numbers or classifications.

---

## 12. Form & Validation Behavior

| Form / Field                         | Rules                                                                               | Error / Helper Presentation                                                                                                      |
| :----------------------------------- | :---------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------- |
| **Pasted Resume (`parse-text` MVP)** | Text `30–30,000` chars.                                                             | Inline helper + error if under `30` chars before `POST`.                                                                         |
| **File Upload (`parse` L2)**         | Accept `.pdf`, `.txt`; max size `5 MB`.                                             | Client-side check before upload; inline brick error banner (`"File exceeds 5 MB limit"` or `"Please upload a PDF or TXT file"`). |
| **Profile `full_name`**              | Required, `2–80` chars.                                                             | Inline field error on blur/submit (`"Enter candidate name"`).                                                                    |
| **Profile Completeness**             | At least 1 technical skill, project, or experience entry required before analyzing. | Soft warning banner on `/analyze` with 1-click link to `/profile`.                                                               |
| **JD `title`**                       | Required when submitting custom JD (`2–120` chars).                                 | Inline error below title input.                                                                                                  |
| **JD `raw_text`**                    | Required, min `50` chars, max `15,000` chars.                                       | Live character counter (`tabular-nums`); inline error if too short to extract meaningful skills.                                 |

---

## 13. Loading, Empty, Error & Success States

- **Initial Page Loading:** Crisp skeleton placeholders matching exact card geometry (no generic spinning circle in an empty white screen).
- **Analysis Running (`/analyze`):** Submit button is disabled (`inFlight` lock prevents duplicate `POST /api/analyses` calls) and cycles **client-side status labels** (_"Parsing JD requirements → Matching project evidence → Computing readiness & roadmap..."_) while awaiting the single synchronous response.
- **Duplicate Request & Draft Safety:**
  - All mutating actions (`Save Profile`, `Clone`, `Extract`, `Analyze`, `Simulator PATCH`) lock their trigger while pending.
  - Failed profile saves preserve the user's unsaved form state (and store a `localStorage` draft snapshot) with an inline retry banner.
  - Stale `selectedProfileId` falls back cleanly to the first seeded persona with a non-blocking notice.
- **Empty States:**
  - _No custom profiles yet:_ Displays the seeded personas cleanly with `"Edit as New Profile"` / `"Create Custom Profile"` prompts.
  - _No analyses yet on `/` or `/compare`:_ Dedicated empty card with `"Run First Analysis →"` button (`/analyze`).
  - _Zero items in a Skill Tab (e.g., `0 Missing` or `0 Weak`):_ Positive contextual message inside the tab rather than an empty box.
- **Error States:**
  - _Backend unreachable (`localhost:8000` down):_ Non-fatal `StatusBanner` at top of screen: _"Cannot reach Readi backend at localhost:8000. Start FastAPI server and retry."_ + `"Retry"` button.
  - _404 `/analysis/[id]` (stale/deleted ID):_ Clean `"Analysis not found"` card with `"Back to Workspace"` and `"Run New Analysis"` buttons.
- **Success States:** Subtle inline confirmation banner (`"Profile saved"`, `"Cloned preset as editable profile"`, `"Resume extracted — verify fields below"`) auto-dismissing after `3.5s` (`role="status"`).

---

## 14. Accessibility Requirements

- **Semantic Landmarks:** `<header>`, `<nav>`, `<main>`, `<section>` with descriptive headings (`<h1>` strictly one per page, sequential `<h2>`/`<h3>`).
- **Interactive Controls:** Native `<button>`, `<a>`, `<input type="checkbox">`, `<dialog>`—never clickable `<div>` elements without keyboard semantics.
- **ARIA Patterns:**
  - `SkillDiagnosisTabs`: `role="tablist"`, `role="tab"`, `aria-selected`, `role="tabpanel"`.
  - `ScoreDisplay`: `role="img"` or `aria-label="JD Compatibility Score: 42.2 percent"` + visible text score.
  - `StatusBanner` / Toasts: `role="status"` (`aria-live="polite"`) for success/coaching updates; `role="alert"` for errors.
  - `EvidenceDialog`: `aria-labelledby`, `aria-modal="true"`, focus trap via native `showModal()`.
- **Keyboard Focus:** Visible `2px solid var(--focus-ring)` with `2px` offset on `:focus-visible`.
- **Contrast & Zoom:** All text meets WCAG AA (`>= 4.5:1`); readable at `200%` browser zoom.

---

## 15. Animation & Transition Rules

- **Restraint First:** Transitions clarify state changes (tab switches, gauge fills, checklist toggles); never block user input with splash screens.
- **GPU-Composited Only:** Animate only `transform`, `opacity`, and SVG `stroke-dashoffset` (`180ms–320ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Score Transitions:** Gauge arc animates over `450ms` on initial view and `250ms` when toggling Simulator checkboxes; numbers use `tabular-nums` so layout width never shifts.
- **Reduced Motion:**
  ```css
  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
  ```

---

## 16. Data Requirements per Screen

| Route            | Required Endpoints (`PROJECT.md` Sec 15)                                                                                                                                                                                                      | Key Fields Used                                                                                                                                                                            |
| :--------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`              | `GET /api/profiles`, `GET /api/analyses`                                                                                                                                                                                                      | Profile `id`, `full_name`, `headline`, `is_preset`, counts; Analysis summary scores & titles.                                                                                              |
| `/profile`       | `GET /api/profiles/{id}`, `POST /api/resume/parse-text` (MVP), `POST /api/resume/parse` (L2), `POST /api/profiles`, `POST /api/profiles/{id}/clone`, `POST /api/profiles/reset-presets`, `PUT /api/profiles/{id}`, `GET /api/taxonomy/skills` | Full 6-pillar `ProfileOut` + `ProfileDraft` + canonical skill autocomplete list.                                                                                                           |
| `/analyze`       | `GET /api/profiles/{id}`, `GET /api/jds`, `POST /api/analyses`                                                                                                                                                                                | Active profile summary, preset `JobDescriptionOut` list, `jd_id` or `jd_input`.                                                                                                            |
| `/analysis/[id]` | `GET /api/analyses/{id}`, `PATCH /api/analyses/{id}/simulator` (L2), `POST /api/analyses/{id}/coach` (L2)                                                                                                                                     | Verdict, Next Best Action, Dual scores, simulated scores, `pillar_scores`, `skill_breakdown` (with inline evidence), `roadmap`, `completed_roadmap_ids`, `coaching_status`, `engine_mode`. |
| `/compare`       | `GET /api/analyses?profile_id=...`, `GET /api/profiles`                                                                                                                                                                                       | List of `AnalysisSummary` per profile for side-by-side comparison.                                                                                                                         |

---

## 17. Mock Data Requirements (For Parallel Frontend Dev Before Backend Finishes)

Until `localhost:8000` endpoints are live, the frontend coding agent may place temporary deterministic fixtures in **`frontend/src/lib/mockData.ts`** (explicitly flagged as mock and toggled via `NEXT_PUBLIC_USE_MOCK=false` default / fallback flag—**must be wired to real FastAPI endpoints before M4 Integration**):

1. **Mock Profiles (`2` Controlled Seed Fixtures matching `PROJECT.md §20.2`):**
   - `Aarav Sharma` — _"Weak-Proof / Keyword-Heavy CS Senior"_: 8 listed skills including `Docker`, `PostgreSQL`, `Git`, with only 1 `Python/FastAPI` project → vs. JD1 (`42.2%` Compat / `44.0%` Readiness, `Build Proof First`); vs. JD2 (`49.9%` Compat / `46.8%` Readiness, `Build Proof First`).
   - `Meera Nair` — _"Strong Full-Stack Builder"_: 3 projects + 3-month internship, missing `Docker` & `Redis` → vs. JD1 (`75.5%` Compat / `87.5%` Readiness, `Build Proof First`, flipping to `87.5%` / `92.6%` `Ready to Apply` after `step-docker`); vs. JD2 (`72.5%` Compat / `85.6%` Readiness, `Build Proof First`).
2. **Mock Preset JDs (`2` Controlled JDs):** Backend Software Engineer Intern (`NovaPay`), Full-Stack Developer (`LaunchGrid`).
3. **Mock `AnalysisOut`:** Matches `PROJECT.md §15` and `§20.2` exact intermediate pillar scores (`Aarav × JD1`: `tech=66.1, proj=30.2, exp=0.0, soft=30.8, certs=50.0, edu=85.0`; `Meera × JD1`: `tech=81.4, proj=81.4, exp=100.0, soft=92.5, certs=100.0, edu=85.0`).

---

## 18. Implementation Priorities

### Phase A — MVP Core UI (`M3` in `PROJECT.md` — Strict Freeze Until E2E QA Passes)

1. Shared primitives (`Card`, `Badge`, `Button`, `StatusBanner`, `Tabs`), `globals.css`, `@fontsource`, `WorkspaceContext` (with stale-ID recovery), typed `api.ts` + `types.ts`.
2. `Navbar.tsx` + Persona Switcher + `/` Workspace Hub (1-click 3-minute demo flow + contrasting personas).
3. `/profile` (6-Pillar Form + preset clone guard + `parse-text` pasted resume extraction).
4. `/analyze` (Profile snapshot + Controlled Preset/Custom JD launcher + pending submit lock).
5. `/analysis/[id]` (`DecisionBanner`, `ScoreDisplay`, 6-pillar CSS `PillarChart`, `SkillDiagnosisTabs` with **inline evidence**, static `RoadmapPanel`).

### Phase B — Winning Layer UI (`M5` in `PROJECT.md` — Starts ONLY After Phase A Passes Full QA Gate)

1. `ResumeImport.tsx` PDF/TXT drag-and-drop (`POST /api/resume/parse`).
2. Backend-authoritative What-If Simulator checkboxes on `RoadmapPanel.tsx` (`PATCH /api/analyses/{id}/simulator`).
3. `EvidenceDialog.tsx` `<dialog>` modal for full snippet/confidence inspection.
4. `/compare` Multi-JD comparison page + `CompareTable.tsx`.
5. Optional progressive `/coach` polish badge + optional `@media print` CSS.

---

## 19. Acceptance Criteria

- [ ] **Visual Fidelity & Restraint:** Warm Paper Studio palette (`#f8f6f1` / `#ffffff` / `#2f5d50` / `#b45309` / `#b91c1c`), self-hosted `@fontsource` fonts (`tabular-nums`), shadows restricted to primary cards/dialogs with flat hairline nested rows.
- [ ] **Zero Horizontal Overflow & Nav Consistency:** Verified cleanly at `375px` (mobile), `768px` (tablet), and `1440px` (desktop); `/compare` hidden from both desktop and mobile nav during Level 1.
- [ ] **3-Minute Demo Flow & Score Reconciliation:** Fresh start → `/` → 1-click preset persona + preset JD → analyze in `< 3s` → Decision Verdict + Dual Scores (clearly labeled Compatibility vs. Readiness, reconciling with displayed 6-pillar scores) + Inline Evidence + Static Roadmap visible immediately with Ollama stopped.
- [ ] **Preset Safety, Cache Invalidation & Stale State:** Editing a preset clones via `/clone`; `"Reset Presets"` reloads profile list & updates stale `localStorage` active-profile IDs; duplicate POSTs blocked while pending; `/analysis/[id]` 404 recovers cleanly.
- [ ] **Simulator & Refresh (Level 2):** Checking/unchecking single or multiple roadmap steps updates scores strictly from `PATCH /api/analyses/{id}/simulator` (never frontend gain summing), handles resetting to `[]`, remains monotonic, and persists identically across browser refresh.
- [ ] **Build & Accessibility:** `bun --bun next build` passes with 0 TypeScript/Next errors; `0` console errors; keyboard Tab/Enter/Escape and `prefers-reduced-motion` verified across tabs, checkboxes, and dialogs.
