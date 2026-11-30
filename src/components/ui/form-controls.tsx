"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

/** Dark Obsidian select input matching `Input` tokens and focus ring styles. */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "w-full rounded-xl border border-zinc-800 bg-[#111114]/90 px-3 py-2 text-sm text-zinc-100 transition focus:border-emerald-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

/** Dark Obsidian multiline textarea matching `Input` tokens and focus ring styles. */
export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-zinc-800 bg-[#111114]/90 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 transition focus:border-emerald-500/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export interface FormFieldProps {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: string | null;
  className?: string;
  children: React.ReactNode;
}

/** Accessible labeled form field wrapper with optional hint and validation error. */
export function FormField({
  label,
  htmlFor,
  hint,
  error,
  className,
  children,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-zinc-300"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-red-400" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] leading-relaxed text-zinc-500">{hint}</p>
      ) : null}
    </div>
  );
}

export interface CollapsibleSectionProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  badge?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  className?: string;
}

/** Accessible collapsible disclosure panel for advanced admin configuration sections. */
export function CollapsibleSection({
  title,
  subtitle,
  icon,
  badge,
  open,
  onToggle,
  children,
  className,
}: CollapsibleSectionProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-zinc-800/90 bg-zinc-950/60",
        className,
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-zinc-900/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500/50"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && <span className="shrink-0 text-zinc-400">{icon}</span>}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-zinc-100">{title}</span>
              {badge}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-[11px] text-zinc-500">{subtitle}</p>
            )}
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <div className="border-t border-zinc-800/80 px-4 py-4">{children}</div>
      )}
    </div>
  );
}
