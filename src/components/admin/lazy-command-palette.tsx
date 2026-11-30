"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const DynamicCommandPalette = dynamic(
  () => import("./command-palette").then((mod) => mod.CommandPalette),
  { ssr: false },
);

/**
 * Defers downloading & hydrating the CommandPalette bundle until the owner
 * actually presses Cmd/Ctrl+K or clicks the Command trigger in AdminNav.
 */
export function LazyCommandPalette() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (mounted) return;

    const triggerMount = () => setMounted(true);

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        triggerMount();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("insidelink:open-command-palette", triggerMount);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(
        "insidelink:open-command-palette",
        triggerMount,
      );
    };
  }, [mounted]);

  if (!mounted) return null;
  return <DynamicCommandPalette defaultOpen />;
}
