import { Download } from "lucide-react";
import { StatusCell } from "@/components/standings/StatusCell";

/**
 * Legend footer inside StandingsCard: Solved / Solved late / Not solved + CSV link.
 */
export function Legend({ csvHref, showCellLegend = true }) {
  return (
    <div className="px-4 py-3 border-t border-hairline bg-paper/50 flex flex-wrap items-center justify-between gap-3 text-[12px] text-muted-text">
      {showCellLegend ? (
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <StatusCell status="solved" size="sm" />
            Solved
          </span>
          <span className="inline-flex items-center gap-1.5">
            <StatusCell status="late" size="sm" />
            Solved late
          </span>
          <span className="inline-flex items-center gap-1.5">
            <StatusCell status="unsolved" size="sm" />
            Not solved
          </span>
        </div>
      ) : (
        <span />
      )}

      <a
        href={csvHref}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink rounded-[4px]"
      >
        <Download size={13} strokeWidth={1.75} aria-hidden="true" />
        Download CSV
      </a>
    </div>
  );
}
