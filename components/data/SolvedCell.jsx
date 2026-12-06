import { Check } from "lucide-react";

/**
 * Progress grid cell:
 * - solved: green check icon, no cell fill
 * - late: amber check icon, no cell fill
 * - unsolved: empty cell
 * - manual: tiny dot in the cell corner
 *
 * @param {{ status: "solved" | "late" | "unsolved", manual?: boolean }} props
 */
export function SolvedCell({ status, manual = false }) {
  const label =
    status === "solved"
      ? manual
        ? "Solved (manual)"
        : "Solved"
      : status === "late"
        ? manual
          ? "Solved late (manual)"
          : "Solved late"
        : manual
          ? "Marked unsolved (manual)"
          : "Unsolved";

  return (
    <div
      className="relative flex items-center justify-center w-full h-11"
      aria-label={label}
      title={label}
    >
      {status === "solved" ? (
        <Check
          size={16}
          strokeWidth={1.75}
          className="text-solved"
          aria-hidden="true"
        />
      ) : null}
      {status === "late" ? (
        <Check
          size={16}
          strokeWidth={1.75}
          className="text-late"
          aria-hidden="true"
        />
      ) : null}
      {manual ? (
        <span
          className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-muted-foreground"
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
