"use client";

import React, { useMemo } from "react";
import type { LinkDTO } from "@/lib/types/link-dto";
import { resolveThemeTokens } from "@/lib/themes";
import { renderHubDocumentHtml } from "./hub-document-renderer";

/** React wrapper rendering the exact canonical HTML document for interactive HUB views. */
export function HubLandingView({ link }: { link: LinkDTO }) {
  const tokens = useMemo(
    () => resolveThemeTokens(null, link.theme),
    [link.theme],
  );
  const srcDoc = useMemo(
    () => renderHubDocumentHtml(link, { themeTokens: tokens }),
    [link, tokens],
  );

  return (
    <iframe
      title={link.title}
      srcDoc={srcDoc}
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
      className="min-h-screen w-full border-0 bg-[#09090b]"
    />
  );
}
