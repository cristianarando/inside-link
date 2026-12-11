import QRCode from "qrcode";

export interface QrGenerationOptions {
  slug: string;
  canonicalBaseUrl?: string;
  darkColor?: string;
  lightColor?: string;
  sizePx?: number;
  includeCenterBadge?: boolean;
}

export const BRAND_STROKES = [
  [
    [14, 5],
    [26, 5],
    [27, 6],
    [27, 26],
    [26, 27],
    [14, 27],
  ],
  [
    [10, 14],
    [14, 10],
    [17, 10],
    [19, 12],
    [19, 15],
    [16, 18],
  ],
  [
    [14, 18],
    [10, 22],
    [7, 22],
    [5, 20],
    [5, 17],
    [8, 14],
  ],
  [
    [9, 18],
    [15, 12],
  ],
] as const;

/**
 * Always builds the canonical short URL (`https://links.cristianarando.dev/[slug]`),
 * ignoring any technical `.vercel.app` host.
 */
export function buildCanonicalQrTargetUrl(
  slug: string,
  canonicalBaseUrl?: string,
): string {
  const base = (
    canonicalBaseUrl ||
    process.env.NEXT_PUBLIC_CANONICAL_URL ||
    "https://links.cristianarando.dev"
  ).replace(/\/+$/, "");
  const cleanSlug = slug.trim().replace(/^\/+/, "").toLowerCase();
  return `${base}/${cleanSlug}`;
}

/**
 * Generates a pure vector SVG QR code with ECC level `H` (30%)
 * and an optional centered InsideLink brand badge.
 */
export async function generateQrCodeSvg(
  options: QrGenerationOptions,
): Promise<string> {
  const targetUrl = buildCanonicalQrTargetUrl(
    options.slug,
    options.canonicalBaseUrl,
  );
  const darkColor = options.darkColor || "#09090b";
  const lightColor = options.lightColor || "#ffffff";
  const includeCenterBadge = options.includeCenterBadge ?? true;

  const rawSvg = await QRCode.toString(targetUrl, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 2,
    width: options.sizePx ?? 1024,
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });

  if (!includeCenterBadge) {
    return rawSvg;
  }

  // Embed centered vector badge occupying <18% of area (safe under ECC level H = 30%).
  const badgeOverlay = `<g id="insidelink-brand-badge">
    <rect x="39.5%" y="39.5%" width="21%" height="21%" rx="4.5%" fill="${lightColor}" />
    <svg x="41%" y="41%" width="18%" height="18%" viewBox="0 0 32 32" fill="none">
      <rect width="32" height="32" rx="7" fill="#101012"/>
      <g stroke="#fafafa" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">
      ${BRAND_STROKES.map((stroke) => `<polyline points="${stroke.map((point) => point.join(",")).join(" ")}"/>`).join("")}
      </g>
    </svg>
  </g></svg>`;

  return rawSvg.replace(/<\/svg>\s*$/i, badgeOverlay);
}
