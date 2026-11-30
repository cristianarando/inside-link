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
  - [`src/components/hub/hub-styles.ts`](../../src/components/hub/hub-styles.ts) — compact single-column shortlink card layout (`max-width: 400px`, `16px` padding, `10px` card spacing, `144px` cover height, `40px` action buttons, neutral `#09090b` / `#111113` / `#27272a` / `#f4f4f5` / `#a1a1aa` / `#e4e4e7` / `#18181b` tokens by default).
  - [`src/components/hub/hub-hero-renderer.ts`](../../src/components/hub/hub-hero-renderer.ts) — compact `144px` artistic cover / framed raster image supporting clickable `coverTargetUrl`.
  - [`src/components/hub/hub-blocks-renderer.ts`](../../src/components/hub/hub-blocks-renderer.ts) — compact 8-step content hierarchy (`144px` cover -> concise eyebrow -> `19px` title -> 2-line `13px` description -> primary/secondary/`GitHub` `40px` button stack -> minimal `← All links` / `Copy link` footer), while keeping `techStack`, `gallery` lightbox, and `tags` strictly **opt-in** via `sectionVisibility`.
  - [`src/components/hub/hub-client-script.ts`](../../src/components/hub/hub-client-script.ts) — safe event wiring for `sendBeacon` click tracking, privacy embeds, broken-image fallback, and accessible keyboard Lightbox navigation (`Escape`, `ArrowLeft`, `ArrowRight`) when gallery sections are explicitly opted in.
- **SSR Route Wrapper** ([`src/components/hub/hub-landing-html.ts`](../../src/components/hub/hub-landing-html.ts)) appends server-generated Open Graph meta tags (`renderOgMetaTags`) onto `renderHubDocumentHtml`.
- **1:1 Admin Preview** ([`src/components/admin/link-form/hub-live-preview-panel.tsx`](../../src/components/admin/link-form/hub-live-preview-panel.tsx)) invokes `renderHubDocumentHtml(..., { previewMode: true })` directly inside a sandboxed `<iframe srcDoc>` across **Mobile (`390px`)**, **Tablet (`768px`)**, and **Desktop (`100%`)** viewports.

### 2.2. Neutral Default Palette, Intrinsic Vector Identity & Opt-In Sections

Rather than expanding HUBs into portfolio landing pages or forcing colored buttons, HUBs enforce a strict compact neutral link-card presentation by default while preserving optional per-link overrides in `links.theme_json` and `links.hub_appearance_json`:

- **Default Neutral Monochrome UI**: When `link.theme` is unset (or `arctic-mono`), primary CTA buttons use `#e4e4e7` / `#18181b` and secondary / GitHub buttons use `#161618` / `#27272a`. Project-specific color lives inside each bespoke vector cover artwork (`hero-artworks.ts`, `hero-artworks-infra.ts`).
- **Opt-In Extended Blocks (`isHubSectionVisible`)**: `hero`, `repo`, and `footer` render by default; `techStack`, `gallery`, and `tags` (along with technical `"Engineering focus"` callouts) are **off by default** and render only when `sectionVisibility` explicitly sets them to `true`.
- **Target Compact Budget**: Standard 2–3 link project HUBs render at `400px` desktop width and `412–460px` total height (`400–520px` budget) so all primary links sit immediately above the fold on both desktop and mobile viewports.

### 2.3. Security & Privacy Invariants Preserved

- **Strict Origin SVG Policy**: Remote `.svg`/`.svgz` URLs remain strictly rejected by `validateEditorialImageUrl`. Only validated local `/covers|brand|screenshots/*.svg` assets and enum-locked built-in SVG artworks are permitted, with per-render `uid` isolation.
- **No Unintended Navigation Leaks in Admin Previews**: `previewMode: true` disables external link navigation and beacon dispatches inside `<iframe srcDoc>` while keeping lightbox and UI controls testable.
- **PIN & Scheduled Link Isolation**: `toPublicLinkDTO` exposes `heroArtwork`, `eyebrow`, and `layoutPreset` **only** when `type === "HUB" && isPublic && !hasPin && !isScheduled`; PIN-protected and scheduled entries return `null` across all visual metadata fields.

### 2.4. Public Directory (`/`) 3-Tier Visual Hierarchy

Upgraded `src/components/public-links/` (`hero-header.tsx`, `public-link-cards.tsx`, `public-link-directory.tsx`) on a `max-w-6xl` canvas:

1. **Tier 1 (Flagship Spotlight HUBs)**: Pinned HUBs (and standalone category HUBs such as `/research`) promote into full-width horizontal split cards displaying vector artwork, monospace eyebrow, concise summary, and tags.
2. **Tier 2 (Standard Rich HUB Cards)**: Balanced `sm:grid-cols-2 lg:grid-cols-3` showcase grid displaying project-specific dark-mode vector artwork thumbnails (or custom raster covers when configured) aligned via per-project accent glow.
3. **Tier 3 (Compact Direct Utility Tiles)**: Direct links (`github`, `linkedin`, `portfolio`, `resume`, `blog`, `uses`, `bookshelf`, `pentest`, `credentials`) remain sleek, compact single-line-summary utility tiles (`CompactDirectLinkCard`) rather than inflated boxy cards.

---

## 3. Project Art Direction Matrix (Compact Default + Intrinsic Cover Palette)

| Slug            | Eyebrow                | Vector Artwork            | UI Chrome          | Cover Illustration Palette                      |
| :-------------- | :--------------------- | :------------------------ | :----------------- | :---------------------------------------------- |
| `/kerr`         | `SCIENTIFIC COMPUTING` | `kerr-black-hole`         | Neutral Monochrome | Emerald (`#10b981`) + Amber (`#f59e0b`)         |
| `/crowdsafe`    | `PEDESTRIAN DYNAMICS`  | `crowdsafe-evacuation`    | Neutral Monochrome | Laboratory Teal (`#14b8a6`) + Amber (`#f59e0b`) |
| `/onelink`      | `MULTI-TENANT SAAS`    | `onelink-architecture`    | Neutral Monochrome | Cyan (`#06b6d4`) + Blue (`#3b82f6`)             |
| `/fluenttube`   | `LOCAL-FIRST AI`       | `fluenttube-waveform`     | Neutral Monochrome | Cosmic Violet (`#8b5cf6`)                       |
| `/inside-link`  | `EDGE INFRASTRUCTURE`  | `insidelink-network`      | Neutral Monochrome | Emerald (`#10b981`)                             |
| `/reservations` | `SCHEDULING SYSTEM`    | `reservations-timeline`   | Neutral Monochrome | Sky Blue (`#0ea5e9`)                            |
| `/my-portfolio` | `DIGITAL IDENTITY`     | `portfolio-constellation` | Neutral Monochrome | Cosmic Indigo (`#6366f1`)                       |
| `/research`     | `ACADEMIC SECURITY`    | `research-lattice`        | Neutral Monochrome | Arctic Mono (`#e4e4e7`)                         |
