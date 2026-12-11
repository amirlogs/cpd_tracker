import { StatusCell } from "@/components/standings/StatusCell";

/**
 * Legend footer inside StandingsCard: Solved / Solved late / Not solved.
 */
export function Legend({ showCellLegend = true }) {
  if (!showCellLegend) {
    return null;
  }

  return (
    <div className="px-4 py-3 border-t border-hairline bg-paper/50 flex flex-wrap items-center gap-4 text-[12px] text-muted-text">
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
      <span className="inline-flex items-center gap-1.5">
        <StatusCell status="unsolved" helpRequested size="sm" />
        Needs help
      </span>
    </div>
  );
}
