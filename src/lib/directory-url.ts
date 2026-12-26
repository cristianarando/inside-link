// Keep attribution on the directory URL only, separate from API and outbound URLs.
const campaignKeys = [
  "ref",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "utm_source_platform",
  "utm_creative_format",
  "utm_marketing_tactic",
];

export function directoryUrl(current: URL, filters: URLSearchParams): string {
  const params = new URLSearchParams(filters);
  for (const key of campaignKeys) {
    const value = current.searchParams.get(key);
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return current.pathname + (query ? "?" + query : "") + current.hash;
}
