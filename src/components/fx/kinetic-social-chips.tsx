"use client";

import React from "react";
import { LinkIcon } from "@/components/ui/icons";
import type { SocialLinkItem } from "@/lib/types/link-dto";
import { cn } from "@/lib/utils";

export interface KineticSocialChipsProps {
  socials: SocialLinkItem[];
  mode: "kinetic-static" | "kinetic-wave";
  compact?: boolean;
  className?: string;
}

export function KineticSocialChips({
  socials,
  mode,
  compact = false,
  className = "",
}: KineticSocialChipsProps) {
  if (socials.length === 0) return null;

  return (
    <div
      className={cn("flex flex-wrap items-center gap-2 pt-0.5", className)}
      aria-label="Verified social links"
    >
      {socials.map((social, idx) => {
        const isExternal = /^https?:\/\//i.test(social.url);
        return (
          <a
            key={social.id}
            href={social.url}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer me" : undefined}
            style={{
              transform: "skewX(-6deg)",
              animationDelay:
                mode === "kinetic-wave" ? `${idx * 110}ms` : undefined,
            }}
            className={cn(
              "il-themed-card il-text-primary inline-flex items-center border border-b-[3px] border-b-[var(--il-accent)] font-medium transition hover:-translate-y-0.5 hover:bg-[var(--il-accent)] hover:text-[var(--il-accent-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(var(--il-accent-rgb),0.55)]",
              compact
                ? "rounded-sm px-2 py-0.5 text-[10px]"
                : "rounded-sm px-3 py-1.5 text-xs",
              mode === "kinetic-wave" && "il-kinetic-wave-chip",
            )}
          >
            <span
              className="inline-flex items-center gap-1.5"
              style={{ transform: "skewX(6deg)" }}
            >
              <LinkIcon
                name={social.icon || social.platform}
                className={cn(
                  compact ? "h-2.5 w-2.5" : "h-3.5 w-3.5",
                  "text-current",
                )}
              />
              <span>{social.label}</span>
            </span>
          </a>
        );
      })}
    </div>
  );
}
