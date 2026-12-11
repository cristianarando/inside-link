"use client";

import { useEffect, useRef, useState } from "react";

export function useScrollCenterActivation<T extends HTMLElement = HTMLElement>(
  enabled: boolean,
) {
  const ref = useRef<T | null>(null);
  const [observedActive, setObservedActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setObservedActive(entry.isIntersecting);
      },
      {
        rootMargin: "-42% 0px -42% 0px",
        threshold: 0,
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [enabled]);

  return {
    ref,
    isCenterActive: enabled ? observedActive : false,
  };
}
