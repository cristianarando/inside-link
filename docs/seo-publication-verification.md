# InsideLink publication and SEO verification

## Expected behavior

| Link state | Existing visitor flow | Canonical / sitemap | Social preview |
| --- | --- | --- | --- |
| Active, public HUB in a visible category | HUB | Self-canonical, listed | Personalized if OG is not minimal |
| Active, public DIRECT in a visible category | Configured redirect | Not listed; preserve the public redirect | Personalized if OG is not minimal |
| Unlisted, noindex, or hidden/missing category | Existing direct access continues | No indexable HUB canonical or sitemap entry | Generic, no destination or private metadata in bot HTML |
| PIN protected | Existing PIN check remains authoritative | Excluded | Generic “Protected link”; no destination |
| Scheduled, paused, expired, or click cap reached | Existing countdown, Gone, or configured fallback | Excluded while restricted | No personalized card |
| Cloaked | Existing iframe flow | Excluded | Generic |

Noindex or unlisted is not authorization. For access control, use PIN protection.
Search crawlers still get the normal public page or redirect without consuming a
click. Social crawlers still get preview HTML; that HTML is marked
`noindex, nofollow`. User-Agent detection is best effort and never authorizes
access.

## Verify locally

1. Use a disposable database with migrated schema and dummy OAuth settings from
   the GitHub CI workflow. Run `pnpm verify:ci`, then `pnpm build` and `pnpm start`.
2. Create a synthetic public HUB and an unlisted/noindex one. Verify `/robots.txt`
   keeps `/api/` disallowed except for the generic PNGs (`/api/v1/og/home/image.png`,
   `/api/v1/og/default/image.png`, `/api/v1/og/protected/image.png`) and the hardened
   `/api/v1/og/published/…/image.png` URLs. Verify the home page advertises
   `/apple-icon.png` and that it responds as a 180×180 PNG. The legacy ICO remains
   available for browser compatibility.
3. Check that the sitemap lists the public canonical HUB only. The home entry
   has no invented timestamp. HUB entries use stored timestamps. If the site
   approaches 49,999 eligible HUBs, add sitemap shards and a sitemap index
   before reaching that ceiling.
4. Fetch the public image URL from the HUB HTML. Save its ETag. A conditional
   request can return 304 only while the origin still authorizes the image.
   Make the link unlisted, hide its category, mark it noindex, or set a PIN.
   The same URL now returns an empty 404 without an ETag, including with
   `If-None-Match`. A social request (e.g. `Twitterbot/1.0` on a synthetic
   fixture) should no longer show the personalized text, image, or destination.
5. With a synthetic one-click DIRECT link, a known search crawler, HEAD, and a
   browser prefetch must leave the counter untouched; a normal navigation
   should still claim the one available click.

## Preview, rollout and limits

- Use an isolated preview or staging database. Verify both **origin** and
  **public edge** responses. Warm the new published image URL, switch
  visibility, and verify both ordinary and conditional requests stop serving
  the PNG. Check `Age` and any available CDN cache result. Do not test by
  touching a real user's link or a valuable single-use redirect.
- New personalized images use a fresh URL namespace and `no-store` for the
  browser and supported CDNs. The old personalized namespace stays blocked in
  robots.txt and returns 404 at the origin. If the previous deployment or CDN
  served a now-restricted image, check the exact previously issued URLs and
  use your provider's hard purge if necessary. Stale-while-revalidate is not
  evidence of immediate revocation. Third-party copies and scraper caches
  already downloaded cannot be revoked by this deployment. Custom external
  images are no longer linked for restricted states, but their origin
  remains controlled by their host.
- After production deployment, test public-safe cards on the actual sharing
  platforms. Run Search Console URL Inspection for the home page, favicon, and
  a public HUB, and check the submitted sitemap after Google recrawls it.
  Do not infer indexing, leaks, or third-party cache state from unit tests.
- If share-card behavior needs to be paused, revert the robots allowlist change
  or remove only the affected allow entry while retaining the server-side
  publication check. Avoid rolling back to the old cacheable card handler.
