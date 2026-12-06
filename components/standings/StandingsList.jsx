import { formatDistanceToNowStrict } from "date-fns";
import { StatusCell } from "@/components/standings/StatusCell";
import { cn } from "@/lib/utils";

/**
 * Compact mobile-only Standings list (< 768px) with zero horizontal scrolling.
 */
export function StandingsList({ scope, problems, rows, meStudentId }) {
  const isAssignment = scope === "assignment";

  return (
    <ul className="md:hidden divide-y divide-hairline">
      {rows.map((row) => {
        const isYou = row.studentId === meStudentId;
        const firstName = row.name.split(/\s+/)[0];

        return (
          <li
            key={row.studentId}
            className={cn(
              "min-h-[50px] px-3.5 py-2.5 flex items-center justify-between gap-3",
              isYou ? "bg-you-highlight" : "bg-surface"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  "w-6 font-mono text-[13px] tabular-nums text-right shrink-0",
                  row.rank <= 3 ? "text-ink font-medium" : "text-muted-text"
                )}
              >
                {row.rank}
              </span>

              <div className="flex flex-col min-w-0">
                <span className="text-[14px] font-medium text-ink truncate">
                  {isAssignment ? firstName : row.name}
                </span>

                {isAssignment && problems.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1 mt-1">
                    {problems.map((prob) => {
                      const cell = row.cells?.[prob._id] || {
                        status: "unsolved",
                        manual: false,
                      };
                      return (
                        <StatusCell
                          key={prob._id}
                          status={cell.status}
                          manual={cell.manual}
                          size="sm"
                        />
                      );
                    })}
                  </div>
                ) : !isAssignment ? (
                  <span className="text-[11px] text-muted-text">
                    {row.lastSolvedAt
                      ? formatDistanceToNowStrict(new Date(row.lastSolvedAt), {
                          addSuffix: true,
                        })
                      : "No solves yet"}
                  </span>
                ) : null}
              </div>
            </div>

            <span className="font-mono text-[13px] font-medium text-ink tabular-nums shrink-0">
              {row.solvedCount}/{row.totalProblems}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
