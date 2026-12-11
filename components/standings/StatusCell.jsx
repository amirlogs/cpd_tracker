import { Check, Clock, LifeBuoy } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 28px status square for StandingsTable:
 * - solved: solid green cell + white check icon
 * - late: solid amber cell + dark clock icon (tooltip "Solved late")
 * - unsolved: tint cell with a faint dash
 * - manual: tiny corner dot (tooltip "Marked by admin")
 *
 * @param {{ status: "solved" | "late" | "unsolved", manual?: boolean, helpRequested?: boolean, size?: "md" | "sm" }} props
 */
export function StatusCell({ status, manual = false, helpRequested = false, size = "md" }) {
  const isSm = size === "sm";
  const boxSize = isSm ? "w-3.5 h-3.5 rounded-[3px]" : "w-7 h-7 rounded-[6px]";
  const showHelp = helpRequested && status === "unsolved";

  const tooltip = [
    status === "late"
      ? "Solved late"
      : status === "solved"
        ? "Solved"
        : "Not solved",
    showHelp ? "Needs help requested" : null,
    manual ? "Marked by admin" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  if (isSm) {
    return (
      <span
        title={tooltip}
        aria-label={tooltip}
        className={cn(
          "inline-block shrink-0",
          boxSize,
          status === "solved"
            ? "bg-solved"
            : status === "late"
              ? "bg-late"
              : showHelp
                ? "bg-late/40"
                : "bg-tint"
        )}
      />
    );
  }

  return (
    <span
      title={tooltip}
      aria-label={tooltip}
      className={cn(
        "relative inline-flex items-center justify-center select-none",
        boxSize,
        status === "solved"
          ? "bg-solved text-surface"
          : status === "late"
            ? "bg-late text-ink"
            : showHelp
              ? "bg-late/40 text-ink"
              : "bg-tint text-muted-text"
      )}
    >
      {status === "solved" ? (
        <Check size={14} strokeWidth={2.25} aria-hidden="true" />
      ) : status === "late" ? (
        <Clock size={14} strokeWidth={2} aria-hidden="true" />
      ) : showHelp ? (
        <LifeBuoy size={14} strokeWidth={2} aria-hidden="true" />
      ) : (
        <span className="text-[12px] leading-none" aria-hidden="true">
          –
        </span>
      )}

      {manual ? (
        <span
          title="Marked by admin"
          className={cn(
            "absolute top-1 right-1 w-1.5 h-1.5 rounded-full",
            status === "solved" ? "bg-surface" : "bg-ink"
          )}
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}
