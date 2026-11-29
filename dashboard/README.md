# Readi — Team Project Dashboard

A **separate, lightweight, publicly deployable static dashboard** for hackathon teammates
(2× presentation/PPT + 1× QA/demo). It is **not** the main product and does not modify
the main application's codebase.

- **Source of truth:** `../PROJECT.md` + `../UI_SPEC.md`
- **Status snapshot:** Full-stack MVP and Winning Layer **implemented & verified (22/22 pytest passing)**; main app active on **http://localhost:3000** (backend on **http://localhost:8002**); this static dashboard is ready for local opening or free static hosting (Vercel/Cloudflare Pages).
- **Tech:** single `index.html` + `styles.css`. **Zero dependencies, no build step, no backend, no auth, no external services, no secrets.**

---

## Project files

```
dashboard/
├── index.html      # entire one-page dashboard (semantic, accessible, responsive)
├── styles.css      # Warm Paper Studio tokens (per UI_SPEC.md §4–§6); no framework
└── README.md       # this file: local run + deployment + pending info
```

Nothing else. No `package.json`, no lockfiles, no fonts/CDNs, no images, no JS.

---

## Local run instructions

Simplest — **open `dashboard/index.html` directly in any browser.** No build, no install.

Or serve the folder over HTTP (works from the repo root `/home/vr/dev/readi`):

```bash
# Python 3 (any platform)
python3 -m http.server 4173 --directory dashboard
# → open http://localhost:4173
```

```bash
# if the main app's toolchain is present (Bun), any static server works too, e.g.:
bunx serve dashboard            # or: npx serve dashboard   (not required)
```

No environment variables, no `.env`, no API keys — there is nothing to configure.

---

## Deployment instructions (free static hosting: Vercel or Cloudflare Pages)

This is a pure static site; **no build command, no output framework, no secrets**.

### Vercel

Dashboard:

1. vercel.com → **Add New… → Project** → import the repository.
2. **Root Directory:** `dashboard`.
3. **Framework Preset:** `Other`. **Build Command:** _(empty / none)_. **Output Directory:** `.` (or `dashboard` if root is repo root).
4. Deploy → Vercel issues a public `https://*.vercel.app` URL.

CLI (requires your own Vercel login; not run here):

```bash
npm i -g vercel        # or use `npx vercel`; main app uses Bun, this site needs nothing
vercel deploy ./dashboard --prod
```

### Cloudflare Pages

Dashboard:

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Upload assets**, upload the `dashboard/` folder contents; or connect the git repo.
2. **Build command:** _(empty)_. **Build output directory:** `dashboard` (or `.` if uploading contents directly).
3. Deploy → Cloudflare issues a public `https://*.pages.dev` URL.

CLI (requires your own Cloudflare login; not run here):

```bash
npx wrangler pages deploy dashboard
```

### Notes

- **No environment variables, API keys, credentials, or private logs are used or exposed.**
- Safe on any static host; works offline once loaded.
- Independent of the main app; no backend required.

---

## Public URL

**Not yet deployed.** No public URL has been created and **nothing about deployment
success is claimed.** Once actually deployed, record the real URL here and on the
page (“Links pending” section). _(Final public URL: pending.)_

Main app **demo link:** **Active at http://localhost:3000** (with FastAPI backend on `http://localhost:8002`).
Per `PROJECT.md` §23, the app is optimized for local live-demo execution with zero cloud dependency.
FastEmbed ONNX embeddings are cached locally and Ollama GPU coaching runs on `qwen2.5:3b`.
Verified local run commands for the main app are included on the page.

---

## What still needs to be filled in

- Final **public URL of this dashboard** (after real deployment on Vercel or Cloudflare Pages).
- **Repository URL** (when pushing to GitHub/GitLab).
- **PPT / presentation links** (owned by the two presentation teammates).
- **Teammate names / roles / contacts.**
- _(Completed & verified in codebase:)_ 22/22 pytest unit/integration tests passing; UNRESOLVED-01 resolved (`qwen2.5:3b` active on Ollama GPU); UNRESOLVED-02 resolved (3 contrast personas & 4 JDs seeded); UNRESOLVED-03 resolved (pure SVG gauges with 0 hydration issues).

---

## Honesty / accuracy notes

Everything on the page is traced to `PROJECT.md`, `UI_SPEC.md`, or `submission.txt`.
Source statuses (`APPROVED` / `PROPOSED` / `UNRESOLVED` / `IMPLEMENTED`) are preserved;
nothing is upgraded. No invented features, technical decisions, performance numbers,
demo links, deployments, or secrets. This dashboard is a separate lightweight project
and intentionally uses fewer dependencies than the main app’s documented stack.
