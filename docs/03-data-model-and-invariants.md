# InsideLink v2 — Data Model & Persistence Invariants

> **Document ID:** `docs/03-data-model-and-invariants.md`  
> **Database Engine:** Turso (`@libsql/client`, SQLite 3.45+ compatible) + Drizzle ORM (`drizzle-orm/sqlite-core`)  
> **Schema Source:** `src/server/db/schema.ts` & `src/server/db/migrations/0000..0005`  
> **Related Specifications:** [`02-system-architecture.md`](02-system-architecture.md) · [`04-api-and-redirect-engine.md`](04-api-and-redirect-engine.md)

---

## 1. SQLite / libSQL Persistence Conventions

| Dimension               | Standardized Convention                                                                                                                                                                                             |
| :---------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Primary Keys (`id`)** | **ULID** (`TEXT`, 26 chars, e.g., `01J...`) generated via `ulidx` for domain entities (`links`, `click_events`), and singleton `"default"` for `site_settings`. Lexicographically sortable by creation millisecond. |
| **Column Naming**       | `snake_case` in SQLite DDL and indexes; `camelCase` properties in Drizzle TypeScript models.                                                                                                                        |
| **Timestamps**          | `integer("...", { mode: "timestamp_ms" })` storing UTC Unix epoch milliseconds for fast integer range comparisons (`expires_at <= :now_ms`, `starts_at > :now_ms`).                                                 |
| **Booleans**            | `integer("...", { mode: "boolean" })` (`0` or `1`) with explicit `NOT NULL` defaults.                                                                                                                               |
| **Structured JSON**     | `text("...")` serialized/parsed in domain services and strictly validated via Zod (`hub_links_json`, `hub_appearance_json`, `tags_json`, `theme_json`, `routing_rules_json`, `social_links_json`).                  |
| **Foreign Keys**        | Enforced on Turso Cloud natively and explicitly enabled on local `file:` databases via `PRAGMA foreign_keys = ON;` initialization in `src/server/db/index.ts`.                                                      |

---

## 2. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ SESSION : maintains
    USER ||--o{ ACCOUNT : links_oauth
    LINKS ||--o{ CLICK_EVENTS : records_telemetry
    LINKS ||--o{ PIN_ATTEMPTS : rate_limits_pin

    SITE_SETTINGS {
        text id PK "Singleton 'default'"
        text display_name
        text headline
        text bio
        text avatar_url
        text status_text "Nullable live badge"
        text status_color "emerald | amber | rose | cyan | violet | zinc"
        text status_href "Nullable status URL"
        text theme_preset "obsidian-emerald | midnight-cyan | ..."
        text custom_accent_hex "Nullable #RRGGBB"
        text surface_tone "obsidian | graphite | midnight"
        text glow_intensity "none | subtle | vibrant"
        text card_style "glass | bordered | minimal"
        text directory_layout "grouped | bento | grid | list"
        int show_project_thumbnails "Boolean (0 | 1) directory cover previews"
        text social_links_json "JSON SocialLinkItem[]"
        int updated_at "Timestamp ms UTC"
    }

    CATEGORIES {
        text slug PK "Lowercase [a-z0-9][a-z0-9-]{0,39}"
        text label "Display label"
        text description "Nullable subtitle"
        text icon "Lucide icon key"
        int sort_order "Editorial display order"
        int is_visible "Boolean (0 | 1) public visibility"
        int is_system "Boolean (0 | 1) protects 5 historical slugs"
        int created_at "Timestamp ms UTC"
        int updated_at "Timestamp ms UTC"
    }

    LINKS {
        text id PK "ULID (26 chars)"
        text slug UK "Lowercase [a-z0-9-_]{3,100}"
        text type "DIRECT | HUB"
        text destination_url "Nullable when HUB"
        int redirect_status "307 | 301 | 302 | 308"
        int forward_query_params "Boolean (0 | 1), default 0"
        text hub_links_json "JSON HubLinkItem[] (7 block kinds including image)"
        text hub_appearance_json "Nullable HubAppearance JSON (cover/eyebrow/layout)"
        text title
        text description
        text og_image_url
        text og_mode "auto | custom | minimal"
        text category FK "References categories.slug"
        text tags_json "JSON string[]"
        text icon "Brand/Lucide icon key"
        int is_active "Boolean (0 | 1)"
        int is_public "Boolean (0 | 1)"
        int is_pinned "Boolean (0 | 1) visual badge"
        int sort_order "Editorial manual sort position"
        int is_noindex "Boolean (0 | 1) robots & sitemap exclusion"
        text password_hash "Nullable scrypt v1:salt:hash"
        int starts_at "Nullable scheduled launch ms UTC"
        int expires_at "Nullable expiration ms UTC"
        text expired_redirect_url "Nullable fallback URL on expiry"
        int max_clicks "Nullable human click cap"
        int clicks_count "Atomic counter >= 0"
        int is_cloaked "Boolean (0 | 1) fullscreen iframe"
        text theme_json "Nullable LinkThemeOverride JSON"
        text routing_rules_json "Nullable RoutingRule[] JSON"
        text health_status "Nullable healthy | redirect | broken | timeout"
        int health_status_code "Nullable HTTP status"
        int health_latency_ms "Nullable probe latency ms"
        int health_checked_at "Nullable probe timestamp ms"
        int created_at "Timestamp ms UTC"
        int updated_at "Timestamp ms UTC"
    }

    CLICK_EVENTS {
        text id PK "ULID (26 chars)"
        text link_id FK "ON DELETE CASCADE"
        text sub_link_id "Nullable HUB block ID"
        text country "ISO-3166-1 alpha-2 or XX"
        text city "Nullable decoded city name"
        text device "desktop | mobile | tablet | bot"
        text os "Windows | macOS | Android | iOS | Linux | Other"
        text browser "Chrome | Safari | Firefox | Edge | Other"
        text referrer "Normalized hostname or Direct"
        text query_param_ref "Nullable ?ref= or utm_source"
        int clicked_at "Timestamp ms UTC"
    }

    PIN_ATTEMPTS {
        text key PK "SHA-256(UTC_day + secret + IP + link_id)[0..32]"
        text link_id FK "ON DELETE CASCADE"
        int attempts_count "Failed attempts in active window"
        int window_expires_at "Timestamp ms UTC"
    }

    USER {
        text id PK
        text name
        text email UK
        int email_verified
        text image
        int created_at
        int updated_at
    }
```

---

## 3. Logical Table Dictionary

### 3.1. `links` — Polymorphic Shortlinks & Rich HUBs

| Column                      | SQLite Type   | Nullable | Default       | Purpose & Domain Invariants                                                                                                                                                                       |
| :-------------------------- | :------------ | :------- | :------------ | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `id`                        | `TEXT PK`     | `NO`     | —             | 26-character monotonic ULID.                                                                                                                                                                      |
| `slug`                      | `TEXT UNIQUE` | `NO`     | —             | Canonical lowercase slug (`3..100` chars, non-reserved).                                                                                                                                          |
| `type`                      | `TEXT`        | `NO`     | `'DIRECT'`    | `'DIRECT'` or `'HUB'`.                                                                                                                                                                            |
| `destination_url`           | `TEXT`        | `YES`    | `NULL`        | Required when `type = 'DIRECT'`; strict `http://` or `https://`.                                                                                                                                  |
| `redirect_status`           | `INTEGER`     | `NO`     | `307`         | One of `301`, `302`, `307`, `308`.                                                                                                                                                                |
| `forward_query_params`      | `INTEGER`     | `NO`     | `0` (`false`) | Appends incoming URL search params to resolved destination URL when explicitly enabled.                                                                                                           |
| `hub_links_json`            | `TEXT`        | `YES`    | `NULL`        | Required when `type = 'HUB'`; JSON array of `1..12` `HubLinkItem` blocks.                                                                                                                         |
| `title`                     | `TEXT`        | `NO`     | —             | Display title (`1..150` chars) for `/admin`, `/`, `HUB`, and Open Graph.                                                                                                                          |
| `description`               | `TEXT`        | `YES`    | `NULL`        | Optional summary (`<= 500` chars).                                                                                                                                                                |
| `og_image_url`              | `TEXT`        | `YES`    | `NULL`        | Optional custom Open Graph image URL when `og_mode = 'custom'`.                                                                                                                                   |
| `og_mode`                   | `TEXT`        | `NO`     | `'auto'`      | `'auto'` (rich dynamic card), `'custom'` (`og_image_url`), or `'minimal'`.                                                                                                                        |
| `category`                  | `TEXT`        | `NO`     | `'project'`   | Catalog slug validated against `categories` (`professional`, `project`, `knowledge`, `writing`, `research`, `security`, `credentials`, `resource`, `personal`, `social`, `temporary`, or custom). |
| `tags_json`                 | `TEXT`        | `NO`     | `'[]'`        | JSON array of up to 10 normalized tag strings.                                                                                                                                                    |
| `icon`                      | `TEXT`        | `NO`     | `'link'`      | Brand/Lucide icon identifier (e.g., `github`, `youtube`, `globe`, `microscope`, `file-text`).                                                                                                     |
| `is_active`                 | `INTEGER`     | `NO`     | `1` (`true`)  | Manual pause/resume toggle; paused links return `404`.                                                                                                                                            |
| `is_public`                 | `INTEGER`     | `NO`     | `0` (`false`) | Private by default; only `is_public = 1` links in visible categories appear on `/`.                                                                                                               |
| `is_pinned`                 | `INTEGER`     | `NO`     | `0` (`false`) | Pinned visual spotlight badge (`grouped`/`bento`), decoupled from `sort_order` ordering.                                                                                                          |
| `sort_order`                | `INTEGER`     | `NO`     | `0`           | Editorial primary sort key (`sort_order ASC, id DESC`) updated deterministically on reorder.                                                                                                      |
| `is_noindex`                | `INTEGER`     | `NO`     | `0` (`false`) | Excludes the link from `/sitemap.xml` and emits `noindex, nofollow` (without canonical).                                                                                                          |
| `password_hash`             | `TEXT`        | `YES`    | `NULL`        | `scrypt` digest (`v1:<saltHex>:<hashHex>`) enabling PIN protection.                                                                                                                               |
| `starts_at`                 | `INTEGER`     | `YES`    | `NULL`        | Scheduled activation timestamp (ms UTC); holds link behind live countdown until reached.                                                                                                          |
| `expires_at`                | `INTEGER`     | `YES`    | `NULL`        | Expiration timestamp (ms UTC).                                                                                                                                                                    |
| `expired_redirect_url`      | `TEXT`        | `YES`    | `NULL`        | Optional `http(s)` fallback destination (`307`) when expired or `max_clicks` reached.                                                                                                             |
| `max_clicks`                | `INTEGER`     | `YES`    | `NULL`        | Optional positive human-click ceiling.                                                                                                                                                            |
| `clicks_count`              | `INTEGER`     | `NO`     | `0`           | Denormalized atomic counter of valid human visits.                                                                                                                                                |
| `is_cloaked`                | `INTEGER`     | `NO`     | `0` (`false`) | Renders `DIRECT` destination inside a fullscreen `100vw × 100dvh` iframe.                                                                                                                         |
| `theme_json`                | `TEXT`        | `YES`    | `NULL`        | Optional `LinkThemeOverride` JSON (`preset`, `accentHex`, `surfaceTone`, `glowIntensity`).                                                                                                        |
| `routing_rules_json`        | `TEXT`        | `YES`    | `NULL`        | Optional `RoutingRule[]` JSON evaluated by `evaluateSmartRouting`.                                                                                                                                |
| `health_status`             | `TEXT`        | `YES`    | `NULL`        | Last probe status: `'healthy'`, `'redirect'`, `'broken'`, or `'timeout'`.                                                                                                                         |
| `health_status_code`        | `INTEGER`     | `YES`    | `NULL`        | Last HTTP status code observed by the Link Health Scanner.                                                                                                                                        |
| `health_latency_ms`         | `INTEGER`     | `YES`    | `NULL`        | Last roundtrip header latency in milliseconds.                                                                                                                                                    |
| `health_checked_at`         | `INTEGER`     | `YES`    | `NULL`        | Timestamp (ms UTC) of last health check.                                                                                                                                                          |
| `created_at` / `updated_at` | `INTEGER`     | `NO`     | —             | Creation and last-modification UTC timestamps (ms).                                                                                                                                               |

#### Structured JSON Contracts on `links`

```typescript
// 1. Rich HUB Block Item (links.hub_links_json)
export interface HubLinkItem {
  id: string;
  kind:
    | "button"
    | "github-repo"
    | "image"
    | "youtube"
    | "spotify"
    | "code"
    | "callout";
  label: string;
  sublabel?: string | null;
  url?: string | null; // Required for button | github-repo | youtube | spotify; optional for image
  icon: string;
  variant: "primary" | "secondary" | "outline";
  codeText?: string | null; // Required when kind === "code"
  codeLanguage?: string | null;
  calloutTone?: "info" | "tip" | "warning" | null;
  imageUrl?: string | null; // Required when kind === "image"
  imageAlt?: string | null; // Required when kind === "image"
  caption?: string | null;
  imageFit?: "cover" | "contain" | null;
}

// 2. Smart Conditional Routing Rule (links.routing_rules_json)
export interface RoutingRule {
  id: string;
  label?: string;
  destinationUrl: string; // Safe http:// or https:// URL
  countries?: string[]; // ISO-3166-1 alpha-2 codes (e.g., ["BO", "ES", "AR"])
  languages?: string[]; // Primary language prefixes (e.g., ["es", "en"])
  devices?: Array<"mobile" | "desktop" | "tablet">;
  os?: Array<"iOS" | "Android" | "Windows" | "macOS" | "Linux">;
}

// 3. Per-Link Theme Override (links.theme_json)
export interface LinkThemeOverride {
  preset?:
    | "obsidian-emerald"
    | "midnight-cyan"
    | "cosmic-violet"
    | "solar-amber"
    | "crimson-oxide"
    | "arctic-mono"
    | "laboratory-teal"
    | "sky-architect"
    | "cosmic-indigo"
    | "custom";
  accentHex?: string | null;
  surfaceTone?: "obsidian" | "graphite" | "midnight";
  glowIntensity?: "none" | "subtle" | "vibrant";
}

// 4. Editorial Visual Composer & Layout Preset (links.hub_appearance_json)
export interface HubAppearance {
  layoutPreset?:
    | "cinematic"
    | "scientific-research"
    | "saas-product"
    | "developer-infrastructure"
    | "editorial"
    | "minimal"
    | "professional";
  heroComposition?: "conceptual" | "framed" | "split" | "minimal";
  heroArtwork?:
    | "kerr-black-hole"
    | "crowdsafe-evacuation"
    | "onelink-architecture"
    | "fluenttube-waveform"
    | "insidelink-network"
    | "reservations-timeline"
    | "portfolio-constellation"
    | "research-lattice"
    | "abstract-grid"
    | "abstract-orbital"
    | "abstract-nodes"
    | null;
  eyebrow?: string | null;
  coverImageUrl?: string | null;
  coverAlt?: string | null;
  coverTargetUrl?: string | null;
  coverFit?: "cover" | "contain";
  coverAspectRatio?: "16:9" | "2:1" | "3:2" | "21:9" | "4:3";
  coverPosition?: "center" | "top" | "bottom" | "left" | "right";
  secondaryAccentHex?: string | null;
  backgroundStyle?: "aurora" | "grid" | "dots" | "contour" | "minimal";
  overlayGradient?: "none" | "subtle" | "vignette" | "bottom-fade";
  heroAnimated?: boolean;
  techStack?: Array<{ name: string; role: string; icon?: string }>;
  gallery?: Array<{
    id: string;
    imageUrl: string;
    imageAlt: string;
    label?: string | null;
    caption?: string | null;
    fit?: "cover" | "contain";
    aspectRatio?: "16:9" | "2:1" | "3:2" | "21:9" | "4:3";
  }>;
  sectionVisibility?: {
    hero?: boolean; // Defaults true
    repo?: boolean; // Defaults true (renders compact GitHub link row)
    techStack?: boolean; // Defaults false (opt-in only on compact HUB cards)
    gallery?: boolean; // Defaults false (opt-in only on compact HUB cards)
    tags?: boolean; // Defaults false (opt-in only on compact HUB cards)
    footer?: boolean; // Defaults true
  };
  layout?: "showcase" | "classic"; // Legacy fallback
}
```

### 3.2. `site_settings` — Global Profile & Theme Customization Studio

Stores a single canonical row (`id = 'default'`) lazily initialized with sensible defaults if absent:

- **Identity & Status:** `display_name`, `headline`, `bio`, `avatar_url`, `status_text`, `status_color`, `status_href`, and `social_links_json`.
- **Visual System:** `theme_preset` (`obsidian-emerald` default), `custom_accent_hex`, `surface_tone` (`obsidian` `#09090b`, `graphite` `#0d0d12`, `midnight` `#070a12`), `glow_intensity` (`none`, `subtle`, `vibrant`), `card_style` (`glass`, `bordered`, `minimal`), and `directory_layout` (`grouped`, `bento`, `grid`, `list`).

### 3.2b. `categories` — Editorial Category Catalog (Migration `0004`)

Seeded with **11** ordered categories: **5 protected historical system slugs** (`is_system = 1`: `project`, `social`, `resource`, `personal`, `temporary`) and **6 curated optional categories** (`professional`, `knowledge`, `writing`, `research`, `security`, `credentials`), plus idempotent backfill for any pre-existing custom slugs on `links`.

- **Deletion Protection:** Protected `is_system` categories cannot be deleted (`409 SYSTEM_CATEGORY_PROTECTED`). Any custom category with assigned links requires an explicit `reassignTo` catalog slug (`409 CATEGORY_IN_USE` otherwise), executing link reassignment and deletion atomically via `db.batch`.
- **Non-Destructive Public Hiding (`is_visible = 0`):** Hiding a category removes it from `/`, `/api/v1/links/public`, and `/sitemap.xml` via `EXISTS (SELECT 1 FROM categories c WHERE c.slug = links.category AND c.is_visible = 1)` without modifying `links.is_public` or blocking direct `GET /[slug]` access.

### 3.3. `click_events` — Privacy-First Telemetry

Records both primary visits (`sub_link_id IS NULL`) and interactive HUB engagements (`sub_link_id = <block.id>`) with `ON DELETE CASCADE` to `links.id`. Captures `country`, `city`, `device`, `os`, `browser`, normalized `referrer`, `query_param_ref` (`?ref=` or `?utm_source=`), and `clicked_at`—with **zero IP addresses or cookies**. Note on scale: analytics run in a single `db.batch([...])` roundtrip (including category click aggregation); as an `O(E)` scan over matching range rows, introducing an incremental `daily_link_stats` summary table is recommended if `click_events` surpasses ~100k events.

### 3.4. `pin_attempts` — Atomic Brute-Force Limiter

Stores sliding-window PIN failure counters keyed by `SHA-256(utcDay + secret + clientIp + linkId).slice(0, 32)` with `ON DELETE CASCADE` to `links.id`. Updated via single-statement SQLite `INSERT ... ON CONFLICT(key) DO UPDATE` upserts and opportunistically pruned once expired (`> 24h`).

---

## 4. Indexes & Critical SQL Invariants

### 4.1. Index Registry

| Index Name                       | Table & Columns                                  | Query Path Accelerated                                                             |
| :------------------------------- | :----------------------------------------------- | :--------------------------------------------------------------------------------- |
| `idx_links_slug_unique`          | `links(slug)` (`UNIQUE`)                         | `O(log N)` slug resolution on `GET /[slug]`, `unlock`, and `hub-click`.            |
| `idx_links_admin_sort_cursor`    | `links(sort_order, id)`                          | Editorial keyset infinite scroll on `/admin`.                                      |
| `idx_links_public_sort_cursor`   | `links(is_public, is_active, sort_order, id)`    | Public directory `/` keyset feed (`grouped`, `bento`, `grid`, `list`).             |
| `idx_links_category_sort_cursor` | `links(category, sort_order, id)`                | Category-filtered directory & dashboard queries.                                   |
| `idx_categories_order`           | `categories(is_visible, sort_order, slug)`       | Ordered public & admin category catalog queries.                                   |
| `idx_click_events_link_time`     | `click_events(link_id, clicked_at)`              | Per-link `7d`/`30d`/`90d` series, 90d heatmap, and recent stream.                  |
| `idx_click_events_global_time`   | `click_events(clicked_at)`                       | Global overview KPIs, 90d heatmap, 24h UTC distribution, and live stream.          |
| `idx_click_events_sub_link`      | `click_events(link_id, sub_link_id, clicked_at)` | Primary vs. HUB block click segmentation (`sub_link_id IS NULL` vs `IS NOT NULL`). |
| `idx_pin_attempts_expires`       | `pin_attempts(window_expires_at)`                | Fast opportunistic cleanup of expired rate-limit windows.                          |

### 4.2. Compound Keyset Pagination v2 `(sort_order ASC, id DESC)`

Both `/admin` and `/` order items editorially by `sort_order ASC` followed by newest-first monotonic ULIDs `id DESC` (`is_pinned` remains a visual badge only and does not reorder links). The Base64URL v2 cursor encodes `{ v: 2, s: number, id: string }` (`decodeLinkCursor` returns `null` for legacy v1 `{ p, id }` cursors, cleanly resetting callers to page 1):

```sql
SELECT *
FROM links
WHERE (
  sort_order > :cursor_s
  OR (sort_order = :cursor_s AND id < :cursor_id)
)
ORDER BY sort_order ASC, id DESC
LIMIT :limit_plus_one;
```

### 4.3. Atomic Click Increment Invariant

Primary link visits increment `clicks_count` atomically in SQLite so concurrent traffic bursts never suffer lost updates or exceed `max_clicks`:

```sql
UPDATE links
SET clicks_count = clicks_count + 1,
    updated_at = :now_ms
WHERE id = :link_id
  AND is_active = 1
  AND (starts_at IS NULL OR starts_at <= :now_ms)
  AND (expires_at IS NULL OR expires_at > :now_ms)
  AND (max_clicks IS NULL OR clicks_count < max_clicks);
```

Note: `POST /api/v1/slug/[slug]/hub-click` inserts a `click_events` row with `sub_link_id` for HUB block CTR analytics without double-counting the parent link's `clicks_count`.
