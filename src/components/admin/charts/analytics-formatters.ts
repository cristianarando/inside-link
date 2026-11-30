import type {
  AnalyticsSummaryDTO,
  BreakdownItem,
} from "@/server/services/analytics.service";

const regionDisplayNames: Intl.DisplayNames | null = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

export function formatRegionFlag(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper) || upper === "XX") {
    return "🌐";
  }
  return String.fromCodePoint(
    127397 + upper.charCodeAt(0),
    127397 + upper.charCodeAt(1),
  );
}

export function formatRegionLabel(code: string): string {
  const upper = code.trim().toUpperCase();
  if (!upper || upper === "XX") {
    return "Unknown";
  }
  if (/^[A-Z]{2}$/.test(upper)) {
    try {
      const name = regionDisplayNames?.of(upper);
      if (name && name !== upper) {
        return `${formatRegionFlag(upper)} ${name}`;
      }
    } catch {
      // Fallback to code
    }
    return `${formatRegionFlag(upper)} ${upper}`;
  }
  return upper;
}

export function formatUtcShortDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatUtcFullDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatRelativeClickTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  const diffSec = Math.max(
    0,
    Math.floor((Date.now() - parsed.getTime()) / 1000),
  );
  if (diffSec < 60) return diffSec < 10 ? "Just now" : `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

export function formatUtcTimestamp(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return `${new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(parsed)} UTC`;
}

const CSV_FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection by prefixing `'` when the unescaped
 * or trimmed cell value starts with `=`, `+`, `-`, `@`, `\t`, or `\r`.
 */
export function neutralizeCsvCell(
  value: string | number | null | undefined,
): string {
  const str = value === null || value === undefined ? "" : String(value);
  const trimmed = str.trim();
  if (
    CSV_FORMULA_TRIGGER_REGEX.test(str) ||
    CSV_FORMULA_TRIGGER_REGEX.test(trimmed)
  ) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(
  value: string | number | null | undefined,
): string {
  const safe = neutralizeCsvCell(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function csvRow(cells: Array<string | number | null | undefined>): string {
  return cells.map(escapeCsvCell).join(",");
}

/**
 * Generates and downloads a UTF-8 CSV report for an AnalyticsSummaryDTO.
 */
export function exportAnalyticsSummaryCsv(
  summary: AnalyticsSummaryDTO,
  filenamePrefix?: string,
): void {
  const lines: string[] = [];

  lines.push(csvRow(["Section", "Metric", "Value"]));
  lines.push(csvRow(["Summary", "Scope", summary.scope]));
  lines.push(csvRow(["Summary", "Link ID", summary.linkId]));
  lines.push(csvRow(["Summary", "Range", summary.range]));
  lines.push(
    csvRow(["Summary", "Total Clicks in Range", summary.totalClicksInRange]),
  );
  lines.push(
    csvRow(["Summary", "Previous Period Clicks", summary.previousPeriodClicks]),
  );
  lines.push(
    csvRow([
      "Summary",
      "Delta Percentage (%)",
      summary.deltaPercentage !== null ? summary.deltaPercentage : "N/A",
    ]),
  );
  lines.push(
    csvRow(["Summary", "HUB Button Clicks", summary.hubSubLinkClicks]),
  );
  lines.push(csvRow(["Summary", "All-Time Clicks", summary.allTimeClicks]));
  lines.push("");

  lines.push(csvRow(["Daily Series (UTC)", "Date", "Clicks"]));
  for (const point of summary.dailySeries) {
    lines.push(csvRow(["Daily", point.date, point.clicks]));
  }
  lines.push("");

  if (summary.hourlyDistribution.length > 0) {
    lines.push(csvRow(["24h Distribution (UTC)", "Hour (UTC)", "Clicks"]));
    for (const point of summary.hourlyDistribution) {
      lines.push(
        csvRow([
          "Hourly UTC",
          `${String(point.hour).padStart(2, "0")}:00`,
          point.clicks,
        ]),
      );
    }
    lines.push("");
  }

  const breakdownSections: Array<{ name: string; items: BreakdownItem[] }> = [
    { name: "Countries", items: summary.countries },
    { name: "Cities", items: summary.cities },
    { name: "Categories", items: summary.categories ?? [] },
    { name: "Referrers", items: summary.referrers },
    { name: "Campaigns (?ref=)", items: summary.queryRefs },
    { name: "Devices", items: summary.devices },
    { name: "Operating Systems", items: summary.os },
    { name: "Browsers", items: summary.browsers },
  ];

  lines.push(csvRow(["Dimension", "Key", "Clicks", "Percentage (%)"]));
  for (const section of breakdownSections) {
    for (const item of section.items) {
      lines.push(
        csvRow([section.name, item.key, item.count, `${item.percentage}%`]),
      );
    }
  }

  if (summary.subLinks.length > 0) {
    lines.push("");
    lines.push(
      csvRow([
        "HUB Button Breakdown",
        "Sub-Link ID",
        "Label",
        "Clicks",
        "Share (%)",
      ]),
    );
    for (const sub of summary.subLinks) {
      lines.push(
        csvRow([
          "HUB Button",
          sub.subLinkId,
          sub.label,
          sub.count,
          `${sub.percentage}%`,
        ]),
      );
    }
  }

  if (summary.topLinks && summary.topLinks.length > 0) {
    lines.push("");
    lines.push(
      csvRow([
        "Top Links",
        "Slug",
        "Title",
        "Clicks in Range",
        "All-Time Clicks",
      ]),
    );
    for (const top of summary.topLinks) {
      lines.push(
        csvRow([
          "Top Link",
          `/${top.slug}`,
          top.title,
          top.clicksInRange,
          top.allTimeClicks,
        ]),
      );
    }
  }

  if (summary.recentEvents.length > 0) {
    lines.push("");
    lines.push(
      csvRow([
        "Recent Events",
        "Clicked At (UTC)",
        "Slug",
        "Country",
        "City",
        "Device",
        "OS",
        "Browser",
        "Referrer",
        "Ref",
      ]),
    );
    for (const ev of summary.recentEvents) {
      lines.push(
        csvRow([
          "Recent Event",
          ev.clickedAt,
          `/${ev.slug}`,
          ev.country,
          ev.city ?? "",
          ev.device,
          ev.os,
          ev.browser,
          ev.referrer,
          ev.queryParamRef ?? "",
        ]),
      );
    }
  }

  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safePrefix = (filenamePrefix || `analytics-${summary.linkId}`)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-");
  a.href = url;
  a.download = `${safePrefix}-${summary.range}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
