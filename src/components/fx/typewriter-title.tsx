"use client";

import React, { useEffect, useState } from "react";
import type { TitleEffect } from "@/lib/themes";
import { cn } from "@/lib/utils";

export interface TypewriterTitleProps {
  text: string;
  effect: TitleEffect;
  as?: "h1" | "h2" | "p" | "span";
  className?: string;
}

export function TypewriterTitle({
  text,
  effect,
  as = "h1",
  className = "",
}: TypewriterTitleProps) {
  const [typedState, setTypedState] = useState<{
    source: string;
    count: number;
  }>(() => ({ source: text, count: text.length }));

  useEffect(() => {
    if (effect !== "typewriter") return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion || text.length === 0) {
      const doneTimer = window.setTimeout(() => {
        setTypedState({ source: text, count: text.length });
      }, 0);
      return () => window.clearTimeout(doneTimer);
    }

    let step = 0;
    let intervalId: number | null = null;
    const startTimer = window.setTimeout(() => {
      setTypedState({ source: text, count: 0 });
      intervalId = window.setInterval(() => {
        step += 1;
        setTypedState({ source: text, count: step });
        if (step >= text.length && intervalId !== null) {
          window.clearInterval(intervalId);
        }
      }, 48);
    }, 30);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [text, effect]);

  const Tag = as;
  const visibleSlice =
    effect === "typewriter" && typedState.source === text
      ? text.slice(0, typedState.count)
      : text;

  const fxClass =
    effect === "glow"
      ? "il-title-glow"
      : effect === "shimmer"
        ? "il-title-shimmer"
        : "";

  if (effect === "typewriter") {
    return (
      <Tag aria-label={text} className={cn(className)}>
        <span className="sr-only">{text}</span>
        <span aria-hidden="true" className="inline-flex items-baseline">
          <span>{visibleSlice}</span>
          <span
            className="il-cursor-blink ml-0.5 inline-block h-[0.9em] w-[2px] translate-y-[0.08em] bg-[var(--il-accent)]"
            aria-hidden="true"
          />
        </span>
      </Tag>
    );
  }

  return <Tag className={cn(fxClass, className)}>{text}</Tag>;
}
