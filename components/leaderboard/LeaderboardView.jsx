"use client";

import { useRouter } from "next/navigation";
import { formatDistanceToNowStrict } from "date-fns";
import { Download } from "lucide-react";
import { DataTable } from "@/components/data/DataTable";
import { ProgressBar } from "@/components/data/ProgressBar";
import { EmptyState } from "@/components/data/EmptyState";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "All time" },
  { key: "week", label: "This week" },
  { key: "assignment", label: "By assignment" },
];

/**
 * Interactive leaderboard toolbar + rankings table.
 */
export function LeaderboardView({ data }) {
  const router = useRouter();
  const { filter, assignments, selectedAssignmentId, lastSyncedAt, rows } =
    data;

  function navigate(nextFilter, nextAssignmentId) {
    const params = new URLSearchParams();
    if (nextFilter && nextFilter !== "all") {
      params.set("filter", nextFilter);
    }
    if (nextFilter === "assignment" && nextAssignmentId) {
      params.set("assignmentId", nextAssignmentId);
    }
    const qs = params.toString();
    router.push(qs ? `/?${qs}` : "/");
  }

  const csvParams = new URLSearchParams({ filter });
  if (filter === "assignment" && selectedAssignmentId) {
    csvParams.set("assignmentId", selectedAssignmentId);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center border border-border rounded-md p-0.5 bg-surface-low"
            role="group"
            aria-label="Leaderboard timeframe"
          >
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => navigate(f.key, selectedAssignmentId)}
                  className={cn(
                    "px-3 py-1 rounded-sm text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-background text-foreground border border-border"
                      : "text-muted-foreground hover:text-foreground border border-transparent"
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {filter === "assignment" && assignments.length > 0 ? (
            <select
              aria-label="Select assignment"
              value={selectedAssignmentId || ""}
              onChange={(e) => navigate("assignment", e.target.value)}
              className="h-8 px-2.5 rounded-md border border-border bg-background text-[14px] text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {assignments.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.title}
                </option>
              ))}
            </select>
          ) : null}
        </div>

        <div className="flex items-center gap-4">
          <span className="text-[12px] text-muted-foreground">
            {lastSyncedAt
              ? `Last synced ${formatDistanceToNowStrict(new Date(lastSyncedAt), {
                  addSuffix: true,
                })}`
              : "Not synced yet"}
          </span>

          <a
            href={`/api/export/leaderboard?${csvParams.toString()}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background text-[12px] font-medium text-foreground hover:bg-surface-low transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Download size={14} strokeWidth={1.5} className="text-muted-foreground" />
            Download CSV
          </a>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No students yet"
          description="Add active students in the Admin panel to populate the leaderboard."
        />
      ) : (
        <DataTable>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-low h-11">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface-low px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap w-16 text-right"
                >
                  Rank
                </th>
                <th
                  scope="col"
                  className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap"
                >
                  Name
                </th>
                <th
                  scope="col"
                  className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-right"
                >
                  Solved
                </th>
                <th
                  scope="col"
                  className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap min-w-[180px]"
                >
                  Progress
                </th>
                <th
                  scope="col"
                  className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap"
                >
                  Last solved
                </th>
                <th
                  scope="col"
                  title="Attendance % = (Present + Late) / (Present + Late + Absent). Excused sessions are excluded."
                  className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-right cursor-help"
                >
                  Attendance %
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const handle = row.cfHandle || row.lcUsername;
                const attColor =
                  row.attendancePct === null
                    ? "text-muted-foreground"
                    : row.attendancePct >= 90
                      ? "text-solved"
                      : row.attendancePct < 80
                        ? "text-late"
                        : "text-foreground";

                return (
                  <tr
                    key={row.studentId}
                    className="h-11 hover:bg-surface-low transition-colors duration-150"
                  >
                    <td
                      className={cn(
                        "sticky left-0 z-10 bg-background px-4 tabular-nums text-right whitespace-nowrap",
                        row.rank <= 3
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground"
                      )}
                    >
                      {row.rank}
                    </td>
                    <td className="px-4 font-medium text-foreground whitespace-nowrap">
                      {row.name}
                      {handle ? (
                        <span className="font-mono text-[12px] font-normal text-muted-foreground ml-2">
                          {handle}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 tabular-nums text-right text-foreground whitespace-nowrap">
                      {row.solvedCount} / {row.totalProblems}
                    </td>
                    <td className="px-4 whitespace-nowrap">
                      <ProgressBar value={row.progressPct} />
                    </td>
                    <td className="px-4 text-[12px] text-muted-foreground tabular-nums whitespace-nowrap">
                      {row.lastSolvedAt
                        ? formatDistanceToNowStrict(
                            new Date(row.lastSolvedAt),
                            { addSuffix: true }
                          )
                        : "—"}
                    </td>
                    <td
                      className={cn(
                        "px-4 tabular-nums text-right whitespace-nowrap",
                        attColor
                      )}
                    >
                      {row.attendancePct !== null
                        ? `${row.attendancePct}%`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTable>
      )}
    </div>
  );
}
