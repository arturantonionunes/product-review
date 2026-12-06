import { cn } from "cn";
import { StarIcon } from "lucide-react";

const STARS = [1, 2, 3, 4, 5];

function Row({ starClassName }: { starClassName?: string }) {
  return STARS.map((star) => (
    <StarIcon
      key={star}
      aria-hidden="true"
      strokeWidth={1.5}
      className={cn("size-4 shrink-0 fill-current", starClassName)}
    />
  ));
}

// Read-only stars. Fractional values (the average) fill the last star
// partially by clipping a filled row over an empty one.
export function Stars({
  value,
  label,
  className,
  starClassName,
}: {
  value: number;
  label: string;
  className?: string;
  starClassName?: string;
}) {
  const filled = (Math.min(5, Math.max(0, value)) / 5) * 100;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("relative inline-flex w-fit shrink-0", className)}
    >
      <span className="flex gap-0.5 text-foreground/12">
        <Row starClassName={starClassName} />
      </span>
      <span
        className="absolute inset-y-0 left-0 flex gap-0.5 overflow-hidden text-primary transition-[width] duration-500 ease-soft"
        style={{ width: `${filled}%` }}
      >
        <Row starClassName={starClassName} />
      </span>
    </span>
  );
}
