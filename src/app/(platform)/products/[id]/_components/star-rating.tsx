"use client";

import { cn } from "cn";
import { StarIcon } from "lucide-react";
import { useState } from "react";
import { formatStars, SCORE_LABELS } from "../_lib/format";

const SCORES = [1, 2, 3, 4, 5];

type StarRatingProps = {
  name: string;
  value: number | undefined;
  onChange: (score: number) => void;
  onBlur?: () => void;
  inputRef?: React.Ref<HTMLInputElement>;
  labelledBy: string;
  describedBy?: string;
  invalid?: boolean;
  disabled?: boolean;
};

// A native radio group styled as stars: the browser provides arrow-key
// navigation, Space to select and the "radio, 3 of 5" announcement. Hover
// previews the score with a mouse only, so a tap never leaves a stuck preview.
export function StarRating({
  name,
  value,
  onChange,
  onBlur,
  inputRef,
  labelledBy,
  describedBy,
  invalid,
  disabled,
}: StarRatingProps) {
  const [preview, setPreview] = useState<number | null>(null);
  const shown = preview ?? value ?? 0;
  // The ref goes to the radio that receives focus first, so focusing the
  // field on a validation error lands on a sensible star.
  const focusTarget = value ?? 1;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <div
        role="radiogroup"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        aria-required="true"
        aria-disabled={disabled || undefined}
        onPointerLeave={() => setPreview(null)}
        className="-ml-2 flex items-center"
      >
        {SCORES.map((score) => {
          const active = score <= shown;
          return (
            <label
              key={score}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse" && !disabled) {
                  setPreview(score);
                }
              }}
              className={cn(
                "group/star relative flex size-11 cursor-pointer items-center justify-center rounded-xl transition-[background-color,box-shadow] duration-200 ease-soft",
                "has-focus-visible:bg-accent has-focus-visible:ring-4 has-focus-visible:ring-ring/25",
                "has-disabled:cursor-not-allowed has-disabled:opacity-50",
              )}
            >
              <input
                ref={score === focusTarget ? inputRef : undefined}
                type="radio"
                name={name}
                value={score}
                checked={value === score}
                onChange={() => onChange(score)}
                onBlur={onBlur}
                disabled={disabled}
                className="sr-only"
              />
              <StarIcon
                aria-hidden="true"
                strokeWidth={1.5}
                className={cn(
                  "size-8 transition-[color,fill,scale] duration-200 ease-soft group-active/star:scale-90",
                  active
                    ? "fill-primary text-primary"
                    : "fill-transparent text-foreground/25",
                  invalid && !active && "text-destructive/50",
                  preview === score && "scale-110",
                )}
              />
              <span className="sr-only">{formatStars(score)}</span>
            </label>
          );
        })}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "min-w-16 text-sm font-medium transition-colors duration-200 ease-soft",
          shown ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {shown ? SCORE_LABELS[shown] : "Escolha de 1 a 5 estrelas"}
      </span>
    </div>
  );
}
