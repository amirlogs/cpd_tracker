import { format } from "date-fns";
import { Download } from "lucide-react";
import { getAttendanceGrid } from "@/services/attendance";
import { DataTable } from "@/components/data/DataTable";
import { AttendanceCell } from "@/components/data/AttendanceCell";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Attendance",
};

export default async function AttendancePage() {
  let data = null;
  let error = null;

  try {
    data = await getAttendanceGrid();
  } catch (err) {
    error =
      err instanceof Error ? err.message : "Failed to load attendance data.";
  }

  return (
    <main
      className="flex-1 w-full mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-5"
      style={{ maxWidth: "1100px" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] leading-[28px] font-semibold tracking-tight text-foreground">
          Attendance
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-[12px] text-muted-foreground">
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
            <strong className="font-medium text-foreground">E</strong> Excused
          </span>

          <a
            href="/api/export/attendance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-border bg-background text-[12px] font-medium text-foreground hover:bg-surface-low transition-colors duration-150"
          >
            <Download size={14} strokeWidth={1.5} className="text-muted-foreground" />
            Download CSV
          </a>
        </div>
      </div>

      {error ? (
        <ErrorState message={error} />
      ) : data.students.length === 0 || data.sessions.length === 0 ? (
        <EmptyState
          title="No attendance sessions yet"
          description="Attendance sessions recorded by the admin will appear here."
        />
      ) : (
        <DataTable>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-surface-low h-11">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface-low border-r border-border px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap min-w-[180px]"
                >
                  Student
                </th>
                {data.sessions.map((sess) => (
                  <th
                    key={sess._id}
                    scope="col"
                    title={sess.title || undefined}
                    className="px-4 text-[12px] font-medium text-muted-foreground whitespace-nowrap text-center tabular-nums"
                  >
                    {format(new Date(sess.date), "MMM d")}
                  </th>
                ))}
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
              {data.students.map((student) => {
                const pctColor =
                  student.attendancePct === null
                    ? "text-muted-foreground"
                    : student.attendancePct >= 90
                      ? "text-solved"
                      : student.attendancePct < 80
                        ? "text-late"
                        : "text-foreground";

                return (
                  <tr
                    key={student._id}
                    className="h-11 hover:bg-surface-low transition-colors duration-150"
                  >
                    <td className="sticky left-0 z-10 bg-background border-r border-border px-4 font-medium text-foreground whitespace-nowrap">
                      {student.name}
                    </td>
                    {data.sessions.map((sess) => (
                      <td key={sess._id} className="px-4 text-center">
                        <AttendanceCell
                          status={data.matrix[student._id]?.[sess._id] || null}
                        />
                      </td>
                    ))}
                    <td
                      className={cn(
                        "px-4 tabular-nums text-right whitespace-nowrap",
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
        </DataTable>
      )}
    </main>
  );
}
