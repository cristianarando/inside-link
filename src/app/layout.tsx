import {
  buildHomeSeoTitle,
  HOME_OG_PATH,
  SEARCH_FAVICON,
  SITE_BRAND_NAME,
} from "@/lib/seo-assets";
import type { Metadata } from "next";
import {
  Cinzel,
  DM_Sans,
  Geist,
  Inter,
  JetBrains_Mono,
  Outfit,
  Playfair_Display,
  Space_Grotesk,
} from "next/font/google";
import { env, getCanonicalUrl } from "@/lib/env";
import { resolveThemeTokens, themeTokensToCssVars } from "@/lib/themes";
import { getCachedSiteSettings } from "@/server/services/cached-site-settings";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
});

const cinzelFont = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  preload: false,
});

const interFont = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  preload: false,
});

const spaceGroteskFont = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  preload: false,
});

const playfairFont = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-playfair",
  preload: false,
});

const dmSansFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  preload: false,
});

const outfitFont = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  preload: false,
});

const canonicalUrl = getCanonicalUrl();
const portfolioUrl = env.NEXT_PUBLIC_PORTFOLIO_URL.replace(/\/+$/, "");

const FALLBACK_DESCRIPTION =
  "Curated directory of full-stack software projects, interactive micro-landings, open-source repositories, and verified profiles by Cristian Arando.";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getCachedSiteSettings();
  const title = buildHomeSeoTitle(settings.displayName);
  const description = settings.bio?.trim() || FALLBACK_DESCRIPTION;

  return {
    metadataBase: new URL(canonicalUrl),
    title: {
      default: title,
      template: "%s | InsideLink",
    },
    description,
    applicationName: "InsideLink",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icon.svg", type: "image/svg+xml" },
        SEARCH_FAVICON,
      ],
      apple: [
        {
          url: SEARCH_FAVICON.url,
          sizes: SEARCH_FAVICON.sizes,
          type: SEARCH_FAVICON.type,
        },
      ],
    },
    authors: [
      { name: settings.displayName || "Cristian Arando", url: portfolioUrl },
    ],
    creator: settings.displayName || "Cristian Arando",
    keywords: [
      settings.displayName || "Cristian Arando",
      "Software Engineer",
      "Full-Stack",
      "Open Source",
      "Projects",
      "Links",
      "InsideLink",
    ],
    openGraph: {
      type: "website",
      locale: "en_US",
      url: "/",
      siteName: SITE_BRAND_NAME,
      title,
      description,
      images: [
        {
          url: HOME_OG_PATH,
          width: 1200,
          height: 630,
          type: "image/png",
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: HOME_OG_PATH, alt: title }],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedSiteSettings();
  const tokens = settings.resolvedTheme ?? resolveThemeTokens(settings);
  const cssVars = themeTokensToCssVars(tokens);

  const htmlThemeStyle = {
    ...cssVars,
    "--accent-hex": tokens.accentHex,
    "--accent-rgb": tokens.accentRgb,
    "--surface-bg": tokens.canvasHex,
    "--surface-card": tokens.cardHex,
    "--surface-elevated": tokens.elevatedHex,
    "--glow-alpha": String(tokens.glowAlpha),
  } as React.CSSProperties;

  const fontVariableClasses = [
    geistSans.variable,
    jetbrainsMono.variable,
    cinzelFont.variable,
    interFont.variable,
    spaceGroteskFont.variable,
    playfairFont.variable,
    dmSansFont.variable,
    outfitFont.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      className={`${fontVariableClasses} dark`}
      style={htmlThemeStyle}
      data-card-style={tokens.cardStyle}
    >
      <body className="min-h-screen bg-[var(--il-canvas)] font-sans text-zinc-50 antialiased selection:bg-[rgba(var(--il-accent-rgb),0.25)] selection:text-white">
        {children}
      </body>
    </html>
  );
}
