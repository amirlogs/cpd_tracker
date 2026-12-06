import { cn } from "@/lib/utils";

/**
 * 4px progress bar with right-aligned tabular percentage.
 * @param {{ value: number }} props
 */
export function ProgressBar({ value }) {
  const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));

  const barColor =
    clamped >= 85
      ? "bg-solved"
      : clamped >= 60
        ? "bg-primary"
        : clamped >= 45
          ? "bg-late"
          : "bg-danger";

  return (
    <div className="flex items-center gap-2.5 min-w-[140px]">
      <div className="flex-1 h-1 rounded-full bg-surface-container overflow-hidden">
        <div
          className={cn("h-full transition-all duration-150", barColor)}
          style={{ width: `${clamped}%` }}
        />
      </div>
      <span className="text-[12px] text-muted-foreground tabular-nums w-9 text-right">
        {clamped}%
      </span>
    </div>
  );
}
