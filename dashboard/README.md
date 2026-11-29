# Readi — Team Project Dashboard

A **separate, lightweight, publicly deployable static dashboard** for hackathon teammates
(2× presentation/PPT + 1× QA/demo). It is **not** the main product and does not modify
the main application's codebase (`backend/` + `frontend/`).

- **Source of truth:** `../PROJECT.md` + `../UI_SPEC.md` (still say "planning phase"; **not rewritten**). Current implementation truth = actual code + verified checks in `index.html`.
- **Status snapshot (2026-11-28):** main app **implemented**; backend **27/27 pytest passed**; frontend **build + TypeScript passed**; frontend **lint has 1 error**; live API smoke verified; **main app NOT deployed**; **this dashboard NOT deployed** (no public URL claimed); **no secrets**.
- **Tech:** single `index.html` + `styles.css`. **Zero dependencies, no build step, no backend, no auth, no external services, no secrets.**

---

## Project files

```
dashboard/
├── index.html      # one-page dashboard: status, features, stack, architecture, QA, presentation, pending
├── styles.css      # Warm Paper Studio tokens (per UI_SPEC.md §4–§6); no framework
└── README.md       # this file: local run + deployment + pending
```

No `package.json`, no lockfiles, no fonts/CDNs, no images, no JS. Separate from `backend/` + `frontend/`.

---

## Local run instructions

Simplest — **open `dashboard/index.html` directly in any browser.** No build, no install.

Or serve the folder over HTTP (from repo root `/home/vr/dev/readi`):

```bash
python3 -m http.server 4173 --directory dashboard      # → http://localhost:4173
# any static server works; nothing to configure
```

No environment variables, no `.env`, no API keys.

---

## Deployment instructions (free static hosting: Vercel or Cloudflare Pages)

Pure static site; **no build command, no output framework, no secrets**. (This dashboard is static; it is
independent of the main app, which itself needs a local FastAPI backend + optional Ollama and is not
deployed here.)

### Vercel
1. vercel.com → **Add New… → Project** → import repo. **Root Directory:** `dashboard`. **Framework:** `Other`. **Build Command:** none. **Output Directory:** `.`.
2. Or CLI (your own login; not run here): `vercel deploy ./dashboard --prod`.

### Cloudflare Pages
1. **Workers & Pages → Create → Pages**; upload `dashboard/` or connect repo. **Build command:** none. **Output directory:** `dashboard` (or `.`).
2. Or CLI (your own login; not run here): `npx wrangler pages deploy dashboard`.

No env vars/keys/credentials/private logs are used or exposed. Works offline once loaded. Independent; no backend.

---

## Public URL

**Not yet deployed.** Nothing about deployment success is claimed; **no public URL** has been verified. Once
actually deployed, record the real `https://…` here and in `index.html` (“Links pending”). Main-app **demo
link: pending** (local-only design; not deployed).

---

## What still needs to be filled in

- Final **public URL of this dashboard** after real deployment. Main app **public demo URL** when it exists/verified.
- **Push repo** + verify public remote `git@github.com:VardanRattan/readi.git`; currently `origin` set, `main`, **no commits/pushed in this session**; remote not verified.
- **PPT / presentation links**; **teammate names/roles/contacts**.
- **Fix frontend lint error** `react-hooks/set-state-in-effect` at `frontend/src/app/analyze/page.tsx:50` (not modified by me).
- **Browser E2E + mobile (375/768/1440) + print + WCAG + performance** QA; **measured** latency/score samples.
- **UNRESOLVED-01** Ollama pull + latency (observed `ollama_ready=true`, `qwen2.5:3b`, **coach→fallback** in smoke; not “enhanced”).
- **UNRESOLVED-02** confirm names + **4 vs 6 JDs** with PPT/QA (code: 3 personas + **4** JDs; docs say 6).
- **UNRESOLVED-03** charting (code: **no recharts**, meter bars; UI_SPEC commits SVG arcs; no charting lib).
- **Update source docs** to mark IMPLEMENTED + record code-vs-doc deltas (not done; not my task; **source docs not modified**).

---

## Honesty / accuracy

Everything traces to `PROJECT.md`, `UI_SPEC.md`, `submission.txt`, actual `backend/` + `frontend/` code, my
own verification (backend `uv run pytest` = **27 passed**; `bun --bun next build` OK; `bun run lint` = **1 error**;
live smoke on throwaway DB). Source statuses (`APPROVED`/`PROPOSED`/`UNRESOLVED`/`IMPLEMENTED`) preserved;
nothing upgraded; **no invented features, status, numbers, deployments, or secrets**; `.env.local` values not
shown. Main app untouched; this is a separate lightweight project with **fewer** dependencies.
