# InsideLink — Portfolio Integration Contract (`links-manifest.json` v1)

> **Document ID:** `docs/06-portfolio-integration-contract.md`  
> **Schema Source:** `src/lib/portfolio-manifest.ts`  
> **Engine & Route:** `src/server/services/portfolio-sync.service.ts` · `POST /api/v1/links/sync-preview`  
> **Canonical Boundary:** `https://cristianarando.dev` (Portfolio source of truth) -> `https://links.cristianarando.dev` (InsideLink discovery & routing layer)

---

## 1. Architectural Separation & Non-Coupling Policy

1. **Zero Cross-Repo Deploy Coupling:** `inside-link` never mounts the `my-portfolio` repository at build time and requires **no private tokens or external API keys**.
2. **Owner-Only Preview Sync (No Background Cron Mutations):** Synchronization runs only when triggered by the authenticated owner in `/admin/settings` (`Sync` tab) via `POST /api/v1/links/sync-preview`, with mandatory dry-run diff review before writing any change.
3. **Canonical Source:** Editorial prose, blog articles, case studies, and full CV assets live permanently on `cristianarando.dev`. InsideLink stores only curated distribution cards, short slugs, rich HUB blocks, and privacy-first telemetry.

---

## 2. Static Manifest Contract (`version: "1.0" | "1.1"`)

Optional future endpoint served by Astro on the portfolio:

- **Default URL:** `https://cristianarando.dev/links-manifest.json`
- **Access:** Static public read-only JSON (`Content-Type: application/json; charset=utf-8`), containing **strictly public metadata** (no secrets, no internal IDs, no draft items).
- **Editorial Cover Images (`v1.1` optional):** Manifest items may supply `eyebrow`, `coverImageUrl` (validated by `SafeEditorialImageUrlSchema`: same-origin `/covers/...` or credential-free `https://` raster URL — internal `/src/assets/` paths are rejected), and `coverAlt`. Manual `hubAppearance` cover overrides in InsideLink are always preserved during sync.

```json
{
  "version": "1.0",
  "generatedAt": "2026-11-30T00:00:00Z",
  "canonicalOrigin": "https://cristianarando.dev",
  "items": [
    {
      "stableId": "project:kerr-spacetime-workstation",
      "suggestedSlug": "kerr",
      "kind": "project",
      "locale": "en",
      "title": "Kerr Spacetime Workstation",
      "description": "Interactive relativistic raytracing and geodesic visualizer.",
      "canonicalUrl": "https://cristianarando.dev/en/projects/kerr-spacetime-workstation/",
      "repoUrl": "https://github.com/cristianarando/kerr-spacetime-workstation",
      "demoUrl": "https://kerr.cristianarando.dev/",
      "category": "project",
      "tags": ["rust", "wasm", "physics", "graphics"],
      "updatedAt": "2026-11-30T00:00:00Z"
    }
  ]
}
```

### Field Validation (`PortfolioManifestSchema`)

| Field                   | Constraints                                                                       |
| :---------------------- | :-------------------------------------------------------------------------------- |
| `version`               | Literal `"1.0"`                                                                   |
| `generatedAt`           | ISO-8601 datetime string                                                          |
| `canonicalOrigin`       | `https:` origin string (`https://cristianarando.dev`)                             |
| `items`                 | `1..250` `PortfolioManifestItem` objects                                          |
| `items[].stableId`      | Unique non-empty identifier (`1..80` chars)                                       |
| `items[].suggestedSlug` | Optional lowercase slug (`3..100` chars)                                          |
| `items[].kind`          | `"project" \| "case-study" \| "article" \| "research" \| "resource" \| "profile"` |
| `items[].locale`        | `"en" \| "es" \| "de" \| "ru" \| "ja"`                                            |
| `items[].canonicalUrl`  | Strict `https:` URL pointing to portfolio origin                                  |
| `items[].repoUrl`       | Optional strict `https:` repository URL                                           |
| `items[].demoUrl`       | Optional strict `https:` live demo URL (never `/admin`)                           |
| `items[].category`      | Optional normalized category slug (`CategorySlugSchema`)                          |
| `items[].tags`          | Up to `10` short tag strings                                                      |

---

## 3. Outbound Fetch Security & SSRF Protections

When `POST /api/v1/links/sync-preview` fetches `manifestUrl` (instead of receiving pasted JSON):

1. **HTTPS Only:** Plaintext `http:` URLs are rejected before any DNS lookup.
2. **Strict Host Allowlist:** Only `cristianarando.dev` and the configured `NEXT_PUBLIC_PORTFOLIO_URL` host are permitted.
3. **Private-IP & DNS-Rebinding Guard (`assertSafeMetadataUrl`):** Blocks `localhost`, loopback, RFC1918 private ranges, CGNAT, link-local / cloud metadata IPs (`169.254.169.254`), and IPv6 ULA across both the initial request and up to **2** `manual` redirects.
4. **Hard Limits:** `4000ms` request timeout (`AbortSignal.timeout`) and `256 KB` (`262,144` bytes) maximum payload cap enforced cleanly while streaming response chunks.

---

## 4. Non-Destructive Preview & Selective Apply Invariants

`POST /api/v1/links/sync-preview` supports two modes (`action: "preview" | "apply"`):

1. **Matching Order:** First attempts lookup by candidate slug (`suggestedSlug` or normalized `stableId`), then falls back to `title` comparison when unambiguously matched.
2. **Conflict & Diff Visibility (`SyncCandidatePreview`):** Each entry is classified as `"create"`, `"update"`, `"unchanged"`, or `"conflict"` with explicit `changedFields` and warning flags so the owner decides case-by-case which `stableIds` to apply.
3. **Strict Preservation Rules on `"apply"`:**
   - **Never deletes** existing links absent from the manifest.
   - **Never touches** `id`, `clicks_count`, `click_events`, `password_hash`, `is_pinned`, `is_active`, `is_public`, `sort_order`, or `is_noindex` on existing rows.
   - **Never replaces existing HUB block `id`s**—if the manifest updates a case study / repo / demo block on an existing `HUB`, matching block IDs (`"case-study"`, `"docs"`, `"repo"`, `"github-repo"`, `"demo"`, `"live-demo"`) are retained in place so per-block CTR history stays intact.
