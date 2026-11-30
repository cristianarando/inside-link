# ADR 0001 — Premium Visual Redesign of Rich HUB Micro-Landings & Public Directory

- **Status:** Accepted & Implemented
- **Date:** 2026-11-30
- **Scope:** Public HUB pages (`/[slug]`), Public Directory (`/`), Admin Live Preview & Visual Editor, Curated Project Art Direction

---

## 1. Context & Diagnosis

Before this redesign, InsideLink HUB pages (`src/components/hub/hub-landing-html.ts`) shared a visual structure reminiscent of an administrative card with a raw rectangular screenshot pinned above stacked action buttons (`max-width: 680px`). That approach introduced four design failures:

1. **Card confinement on desktop (`1366×768` / `1920×1080`)**: Large viewports surrounded a fixed card container with dead margins, wasting horizontal canvas and breaking the rhythm between editorial storytelling and technical artifacts.
2. **UI-on-Dark clashing**: Light-themed software screenshots (e.g. `CrowdSafe Physics` and `Reservation Microsystem`) sat at the top of the card as primary covers, competing visually with typography and leaving dark letterbox bars on square captures like `FluentTube` (`1430×1378`).
3. **Dashboard-style metadata clutter**: Engineering stack details were rendered inside generic callout alert boxes (`Engineering focus`) and dense `#tag` badges right under action buttons.
4. **Admin Preview Drift**: `HubLivePreviewPanel` maintained a separate React re-implementation (`HubEditorialCard`) that diverged in CSS layout, media queries, GitHub repo metadata, and typography from `renderHubLandingHtml()`.

---

## 2. Architectural & Design Decisions

### 2.1. Canonical Pure-TS HTML Renderer + 1:1 `<iframe srcDoc>` Admin Preview

To eliminate rendering drift permanently while avoiding client bundle leaks (`node:crypto` inside `src/server/og/presentation.ts`), we split rendering into:

- **Client- and server-safe core** ([`src/components/hub/hub-document-renderer.ts`](../../src/components/hub/hub-document-renderer.ts)) composed of clean single-responsibility submodules:
  - [`src/components/hub/hub-html-utils.ts`](../../src/components/hub/hub-html-utils.ts) — pure `escapeHtml` & public base URL helpers.
  - [`src/components/hub/hub-styles.ts`](../../src/components/hub/hub-styles.ts) — responsive CSS driven by the active preset (`720px–860px` single-column, up to `1080px` horizontal `split`).
  - [`src/components/hub/hub-hero-renderer.ts`](../../src/components/hub/hub-hero-renderer.ts) — Hero Composer (`conceptual`, `framed`, `split`, `minimal`) + preset chromes (`bleed`, `lab`, `window`, `schematic`, `editorial`, `minimal`).
  - [`src/components/hub/hub-blocks-renderer.ts`](../../src/components/hub/hub-blocks-renderer.ts) — 10-step editorial hierarchy (`eyebrow` -> `h1` -> lead prose -> `.cta-cluster` -> deduplicated GitHub repo card -> responsive `Tech Stack` cards -> embeds/code/notes -> independent `Screenshot Gallery` + native `<dialog data-hub-lightbox>` -> footer).
  - [`src/components/hub/hub-client-script.ts`](../../src/components/hub/hub-client-script.ts) — safe event wiring for `sendBeacon` click tracking, privacy embeds, broken-image fallback, and accessible keyboard Lightbox navigation (`Escape`, `ArrowLeft`, `ArrowRight`).
- **SSR Route Wrapper** ([`src/components/hub/hub-landing-html.ts`](../../src/components/hub/hub-landing-html.ts)) appends server-generated Open Graph meta tags (`renderOgMetaTags`) onto `renderHubDocumentHtml`.
- **1:1 Admin Preview** ([`src/components/admin/link-form/hub-live-preview-panel.tsx`](../../src/components/admin/link-form/hub-live-preview-panel.tsx)) invokes `renderHubDocumentHtml(..., { previewMode: true })` directly inside a sandboxed `<iframe srcDoc>` across **Mobile (`390px`)**, **Tablet (`768px`)**, and **Desktop (`100%`)** viewports.

### 2.2. Data-Driven Layout Presets & Extended `HubAppearance`

Rather than hardcoding per-slug pages or adding risky database migrations, all layout presets and art-direction controls extend the existing `links.hub_appearance_json` JSON contract (validated via Zod in `src/lib/hub-appearance.ts` and preset metadata in `src/lib/hub-presets.ts`):

- **7 Reusable Presets**: `cinematic`, `scientific-research`, `saas-product`, `developer-infrastructure`, `editorial`, `minimal`, `professional`.
- **Domain Theme Tokens** (`src/lib/themes.ts`): Preserved all 6 dark presets and added `laboratory-teal` (`#14b8a6`), `sky-architect` (`#0ea5e9`), and `cosmic-indigo` (`#6366f1`), plus optional `secondaryAccentHex` (`--il-accent-2` / `--il-accent-2-rgb`).
- **Editorial Separation of Conceptual Art vs. Real Software Captures**:
  - Conceptual hero stages render deterministic server/shared vector compositions (`src/components/hub/hero-artworks.ts` + `hero-artworks-infra.ts`) locked strictly to the `HUB_HERO_ARTWORK_IDS` enum (`preserveAspectRatio="xMidYMid meet"` so mobile `390px` never clips important visual elements).
  - Real software captures live cleanly in `appearance.gallery` (and legacy `image` blocks, deduplicated by URL) with an accessible full-resolution Lightbox.
  - Generic `"Engineering focus"` callouts are cleanly superseded whenever structured `appearance.techStack` cards are configured, preserving backward compatibility for legacy HUBs without manual cleanup.

### 2.3. Security & Privacy Invariants Preserved

- **Zero Arbitrary SVG Injection**: User/remote `.svg` and `.svgz` URLs remain strictly rejected by `validateEditorialImageUrl`. Only enum-validated built-in artworks render inline SVG vectors, with `uid` isolation to avoid gradient ID collisions on multi-card pages.
- **No Unintended Navigation Leaks in Admin Previews**: `previewMode: true` disables external link navigation and beacon dispatches inside `<iframe srcDoc>` while keeping lightbox and UI controls testable.
- **PIN & Scheduled Link Isolation**: `toPublicLinkDTO` exposes `heroArtwork`, `eyebrow`, and `layoutPreset` **only** when `type === "HUB" && isPublic && !hasPin && !isScheduled`; PIN-protected and scheduled entries return `null` across all visual metadata fields.

### 2.4. Public Directory (`/`) 3-Tier Visual Hierarchy

Upgraded `src/components/public-links/` (`hero-header.tsx`, `public-link-cards.tsx`, `public-link-directory.tsx`) on a `max-w-6xl` canvas:

1. **Tier 1 (Flagship Spotlight HUBs)**: Pinned HUBs (and standalone category HUBs such as `/research`) promote into full-width horizontal split cards displaying vector artwork, monospace eyebrow, concise summary, and tags.
2. **Tier 2 (Standard Rich HUB Cards)**: Balanced `sm:grid-cols-2 lg:grid-cols-3` showcase grid displaying project-specific dark-mode vector artwork thumbnails (or custom raster covers when configured) aligned via per-project accent glow.
3. **Tier 3 (Compact Direct Utility Tiles)**: Direct links (`github`, `linkedin`, `portfolio`, `resume`, `blog`, `uses`, `bookshelf`, `pentest`, `credentials`) remain sleek, compact single-line-summary utility tiles (`CompactDirectLinkCard`) rather than inflated boxy cards.

---

## 3. Project Art Direction Matrix

| Slug            | Layout Preset              | Hero Composition | Vector Artwork            | Accent                                          |
| :-------------- | :------------------------- | :--------------- | :------------------------ | :---------------------------------------------- |
| `/kerr`         | `cinematic`                | `conceptual`     | `kerr-black-hole`         | Emerald (`#10b981`) + Amber (`#f59e0b`)         |
| `/crowdsafe`    | `scientific-research`      | `conceptual`     | `crowdsafe-evacuation`    | Laboratory Teal (`#14b8a6`) + Amber (`#f59e0b`) |
| `/onelink`      | `saas-product`             | `split`          | `onelink-architecture`    | Midnight Cyan (`#06b6d4`) + Blue (`#3b82f6`)    |
| `/fluenttube`   | `cinematic`                | `conceptual`     | `fluenttube-waveform`     | Cosmic Violet (`#8b5cf6`)                       |
| `/inside-link`  | `developer-infrastructure` | `conceptual`     | `insidelink-network`      | Obsidian Emerald (`#10b981`)                    |
| `/reservations` | `saas-product`             | `conceptual`     | `reservations-timeline`   | Sky Architect (`#0ea5e9`)                       |
| `/my-portfolio` | `editorial`                | `conceptual`     | `portfolio-constellation` | Cosmic Indigo (`#6366f1`)                       |
| `/research`     | `scientific-research`      | `conceptual`     | `research-lattice`        | Arctic Mono (`#f4f4f5`)                         |
