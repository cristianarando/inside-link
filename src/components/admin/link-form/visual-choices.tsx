import type { ReactNode } from "react";
import { Check } from "lucide-react";

export function VisualChoices<T extends string>({
  label,
  value,
  options,
  onChange,
  compact = false,
}: {
  label: string;
  value: T;
  options: { id: T; label: string; sample: ReactNode }[];
  onChange: (value: T) => void;
  compact?: boolean;
}) {
  return (
    <fieldset className="visual-choices">
      <legend>{label}</legend>
      <div className={compact ? "palette-options" : "sample-options"}>
        {options.map((option) => (
          <label key={option.id} className="visual-option">
            <input
              type="radio"
              name={label}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
            />
            {option.sample}
            <span>{option.label}</span>
            {value === option.id && <Check aria-hidden="true" size={13} />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CompositionSample({ variant }: { variant: string }) {
  return (
    <span
      aria-hidden="true"
      data-variant={variant}
      className="composition-sample"
    >
      <i />
      <b />
      <b />
    </span>
  );
}
