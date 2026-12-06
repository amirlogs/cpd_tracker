"use client";

import { useEffect, useRef } from "react";
import { format } from "date-fns";
import { AttendanceCell } from "@/components/data/AttendanceCell";
import { cn } from "@/lib/utils";

/**
 * Scrollable attendance matrix with sticky #, Student, and Attendance % columns.
 * On mount, scrolls horizontally to the latest (rightmost) sessions.
 */
export function AttendanceTable({ students, sessions, matrix, meStudentId }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [sessions.length]);

  return (
    <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
      <div ref={scrollRef} className="overflow-auto max-h-[72vh]">
        <table className="w-max min-w-full text-left border-collapse">
          <thead>
            <tr className="h-[46px] border-b border-hairline bg-paper">
              <th
                scope="col"
                className="sticky left-0 top-0 z-20 bg-paper px-3 w-12 text-right text-[12px] font-medium text-muted-text whitespace-nowrap"
              >
                #
              </th>
              <th
                scope="col"
                className="sticky left-12 top-0 z-20 bg-paper border-r border-hairline px-4 text-[12px] font-medium text-muted-text whitespace-nowrap min-w-[180px]"
              >
                Student
              </th>
              {sessions.map((sess) => (
                <th
                  key={sess._id}
                  scope="col"
                  title={sess.title || undefined}
                  className="sticky top-0 z-10 bg-paper px-2 w-[84px] min-w-[84px] text-[12px] font-medium text-muted-text whitespace-nowrap text-center tabular-nums"
                >
                  {format(new Date(sess.date), "MMM d")}
                </th>
              ))}
              <th
                scope="col"
                title="Attendance % = (Present + Late) / (Total sessions - Excused). Excused sessions are excluded."
                className="sticky right-0 top-0 z-20 bg-paper border-l border-hairline px-4 text-[12px] font-medium text-muted-text whitespace-nowrap text-right cursor-help min-w-[110px]"
              >
                Attendance %
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline">
            {students.map((student, idx) => {
              const isYou = student._id === meStudentId;
              const rowBg = isYou ? "bg-you-highlight" : "bg-surface";
              const pctColor =
                student.attendancePct === null
                  ? "text-muted-text"
                  : student.attendancePct >= 90
                    ? "text-solved"
                    : student.attendancePct < 80
                      ? "text-danger"
                      : "text-ink";

              return (
                <tr
                  key={student._id}
                  className={cn(
                    "h-[52px] transition-colors duration-120",
                    isYou ? "bg-you-highlight" : "hover:bg-paper/60"
                  )}
                >
                  <td
                    className={cn(
                      "sticky left-0 z-10 px-3 w-12 text-right font-mono text-[12px] text-muted-text tabular-nums whitespace-nowrap",
                      rowBg
                    )}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className={cn(
                      "sticky left-12 z-10 border-r border-hairline px-4 font-medium text-ink whitespace-nowrap",
                      rowBg
                    )}
                  >
                    {student.name}
                  </td>
                  {sessions.map((sess) => (
                    <td
                      key={sess._id}
                      className="px-2 w-[84px] min-w-[84px] text-center"
                    >
                      <AttendanceCell
                        status={matrix[student._id]?.[sess._id] || null}
                      />
                    </td>
                  ))}
                  <td
                    className={cn(
                      "sticky right-0 z-10 border-l border-hairline px-4 font-mono text-[13px] font-medium tabular-nums text-right whitespace-nowrap",
                      rowBg,
                      pctColor
                    )}
                  >
                    {student.attendancePct !== null
                      ? `${student.attendancePct}%`
                      : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
