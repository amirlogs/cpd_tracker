"use client";

import { useEffect, useRef, useState } from "react";
import { formatDistanceToNowStrict } from "date-fns";
import { StudentCell } from "@/components/data/StudentCell";
import { ColumnHeader } from "@/components/standings/ColumnHeader";
import { StatusCell } from "@/components/standings/StatusCell";
import { CellMenu } from "@/components/admin/CellMenu";
import { cn } from "@/lib/utils";

/**
 * Desktop scoreboard table with sticky header (offset by --bars-h),
 * sticky Rank + Student columns, You highlight, and pinned You row when scrolled out of view.
 */
export function StandingsTable({
  scope,
  problems,
  rows,
  meStudentId,
  isAdmin,
  onOverride,
}) {
  const youRowRef = useRef(null);
  const [youVisible, setYouVisible] = useState(true);

  const youRow = meStudentId
    ? rows.find((r) => r.studentId === meStudentId) || null
    : null;

  useEffect(() => {
    const el = youRowRef.current;
    if (!el) {
      setYouVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setYouVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [youRow?.studentId, rows.length, scope]);

  const isAssignment = scope === "assignment";

  function renderRow(row, isPinned = false) {
    const isYou = row.studentId === meStudentId;
    const stickyBg = isYou ? "bg-you-highlight" : "bg-surface";

    return (
      <tr
        key={isPinned ? `pinned-${row.studentId}` : row.studentId}
        ref={!isPinned && isYou ? youRowRef : undefined}
        className={cn(
          "h-[52px] transition-colors duration-120",
          isYou ? "bg-you-highlight" : "hover:bg-paper/70",
          isPinned && "sticky bottom-0 z-20 border-t-2 border-hairline"
        )}
      >
        <td
          className={cn(
            "sticky left-0 z-10 px-4 w-14 text-right font-mono text-[13px] tabular-nums whitespace-nowrap",
            stickyBg,
            row.rank <= 3 ? "text-ink font-medium" : "text-muted-text"
          )}
        >
          {row.rank}
        </td>
        <td
          className={cn(
            "sticky left-14 z-10 px-4 min-w-[210px] border-r border-hairline",
            stickyBg
          )}
        >
          <StudentCell
            name={row.name}
            cfHandle={row.cfHandle}
            lcUsername={row.lcUsername}
          />
        </td>

        {isAssignment ? (
          problems.map((prob) => {
            const cell = row.cells?.[prob._id] || {
              status: "unsolved",
              manual: false,
            };
            return (
              <td key={prob._id} className="px-1.5 text-center">
                {isAdmin && !isPinned ? (
                  <CellMenu
                    studentId={row.studentId}
                    problemId={prob._id}
                    cell={cell}
                    onOverride={onOverride}
                  />
                ) : (
                  <StatusCell status={cell.status} manual={cell.manual} />
                )}
              </td>
            );
          })
        ) : (
          <>
            <td className="px-4 text-[13px] text-muted-text tabular-nums whitespace-nowrap">
              {row.lastSolvedAt
                ? formatDistanceToNowStrict(new Date(row.lastSolvedAt), {
                    addSuffix: true,
                  })
                : "—"}
            </td>
            <td className="px-4 text-right font-mono text-[13px] tabular-nums text-ink whitespace-nowrap">
              {row.attendancePct !== null ? `${row.attendancePct}%` : "—"}
            </td>
          </>
        )}

        <td className="px-4 text-right font-mono text-[13px] font-medium text-ink tabular-nums whitespace-nowrap">
          {row.solvedCount}/{row.totalProblems}
        </td>
      </tr>
    );
  }

  return (
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="h-[46px] border-b border-hairline bg-paper">
            <th
              scope="col"
              className="sticky left-0 top-[var(--bars-h)] z-20 bg-paper px-4 w-14 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
            >
              Rank
            </th>
            <th
              scope="col"
              className="sticky left-14 top-[var(--bars-h)] z-20 bg-paper px-4 min-w-[210px] border-r border-hairline text-[12px] font-medium text-muted-text whitespace-nowrap"
            >
              Student
            </th>

            {isAssignment ? (
              problems.map((prob) => (
                <th
                  key={prob._id}
                  scope="col"
                  className="sticky top-[var(--bars-h)] z-10 bg-paper px-1.5 text-center whitespace-nowrap"
                >
                  <ColumnHeader problem={prob} />
                </th>
              ))
            ) : (
              <>
                <th
                  scope="col"
                  className="sticky top-[var(--bars-h)] z-10 bg-paper px-4 text-[12px] font-medium text-muted-text whitespace-nowrap"
                >
                  Last solved
                </th>
                <th
                  scope="col"
                  title="Attendance % = (Present + Late) / (Total sessions - Excused)"
                  className="sticky top-[var(--bars-h)] z-10 bg-paper px-4 text-right text-[12px] font-medium text-muted-text whitespace-nowrap cursor-help"
                >
                  Attendance
                </th>
              </>
            )}

            <th
              scope="col"
              className="sticky top-[var(--bars-h)] z-10 bg-paper px-4 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
            >
              Solved
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline">
          {rows.map((row) => renderRow(row, false))}
          {youRow && !youVisible ? renderRow(youRow, true) : null}
        </tbody>
      </table>
    </div>
  );
}
