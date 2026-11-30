"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { ICON_OPTIONS, LinkIcon } from "@/components/ui/icons";

export function IconPicker({
  value,
  onChange,
  label = "Link icon",
}: {
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const current = ICON_OPTIONS.find((i) => i.id === value)?.label ?? value;
  const options = ICON_OPTIONS.filter((i) =>
    (i.id + " " + i.label).toLowerCase().includes(query.toLowerCase()),
  );
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          e.preventDefault();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="icon-field"
        aria-label={label + " · " + current}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setQuery("");
        }}
      >
        <LinkIcon name={value} />
        {current}
        <ChevronDown size={13} />
      </button>
      {open && (
        <div className="icon-menu">
          <input
            autoFocus
            aria-label="Search icons"
            placeholder="Search icons"
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              if (options.length === 1) {
                onChange(options[0]!.id);
                close();
              }
            }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div>
            {options.map((i) => (
              <button
                type="button"
                key={i.id}
                aria-label={i.label}
                aria-pressed={i.id === value}
                onClick={() => {
                  onChange(i.id);
                  close();
                }}
              >
                <LinkIcon name={i.id} />
                {i.label}
                {i.id === value && <Check size={12} />}
              </button>
            ))}
          </div>
          {options.length === 0 && <p>No matching icons</p>}
        </div>
      )}
    </div>
  );
}
