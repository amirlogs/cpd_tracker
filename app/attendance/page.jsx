import { format } from "date-fns";
import { getAttendanceGrid } from "@/services/attendance";
import { getSelectedStudentId } from "@/lib/identity";
import { PageHeader } from "@/components/shell/PageHeader";
import { AttendanceMonthFilter } from "@/components/attendance/AttendanceMonthFilter";
import { AttendanceCell } from "@/components/data/AttendanceCell";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Attendance",
};

function formatMonthTitle(ym) {
  if (!ym || ym === "all") return "All sessions";
  const [y, m] = ym.split("-").map(Number);
  return format(new Date(Date.UTC(y, m - 1, 1)), "MMMM yyyy");
}

export default async function AttendancePage({ searchParams }) {
  const params = await searchParams;
  const month = params?.month || undefined;

  let data = null;
  let meStudentId = null;
  let error = null;

  try {
    [data, meStudentId] = await Promise.all([
      getAttendanceGrid({ month }),
      getSelectedStudentId(),
    ]);
  } catch (err) {
    error =
      err instanceof Error ? err.message : "Failed to load attendance data.";
  }

  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <PageHeader
        eyebrow={data ? formatMonthTitle(data.selectedMonth) : "Sessions"}
        title="Attendance"
        subtitle={
          <div className="flex flex-wrap items-center gap-4">
            <span>
              <strong className="font-medium text-solved">P</strong> Present
            </span>
            <span>
              <strong className="font-medium text-late">L</strong> Late
            </span>
            <span>
              <strong className="font-medium text-danger">A</strong> Absent
            </span>
            <span>
              <strong className="font-medium text-muted-text">E</strong> Excused
            </span>
          </div>
        }
        actions={
          data ? (
            <AttendanceMonthFilter
              months={data.months}
              selectedMonth={data.selectedMonth}
            />
          ) : null
        }
      />

      {error ? (
        <ErrorState message={error} />
      ) : data.students.length === 0 || data.sessions.length === 0 ? (
        <EmptyState
          title="No attendance sessions yet"
          description="Attendance sessions recorded by the admin will appear here."
        />
      ) : (
        <div className="rounded-[10px] border border-hairline bg-surface overflow-hidden">
          <div className="overflow-auto max-h-[72vh]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-[46px] border-b border-hairline bg-paper">
                  <th
                    scope="col"
                    className="sticky left-0 top-0 z-20 bg-paper border-r border-hairline px-4 text-[12px] font-medium text-muted-text whitespace-nowrap min-w-[170px]"
                  >
                    Student
                  </th>
                  {data.sessions.map((sess) => (
                    <th
                      key={sess._id}
                      scope="col"
                      title={sess.title || undefined}
                      className="sticky top-0 z-10 bg-paper px-3 min-w-[68px] text-[12px] font-medium text-muted-text whitespace-nowrap text-center tabular-nums"
                    >
                      {format(new Date(sess.date), "MMM d")}
                    </th>
                  ))}
                  <th
                    scope="col"
                    title="Attendance % = (Present + Late) / (Total sessions - Excused). Excused sessions are excluded."
                    className="sticky right-0 top-0 z-20 bg-paper border-l border-hairline px-4 text-[12px] font-medium text-muted-text whitespace-nowrap text-right cursor-help"
                  >
                    Attendance %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {data.students.map((student) => {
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
                          "sticky left-0 z-10 border-r border-hairline px-4 font-medium text-ink whitespace-nowrap",
                          rowBg
                        )}
                      >
                        {student.name}
                      </td>
                      {data.sessions.map((sess) => (
                        <td key={sess._id} className="px-3 text-center">
                          <AttendanceCell
                            status={data.matrix[student._id]?.[sess._id] || null}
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
      )}
    </main>
  );
}
