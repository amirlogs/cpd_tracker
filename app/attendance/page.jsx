import { format } from "date-fns";
import { getAttendanceGrid } from "@/services/attendance";
import { getSelectedStudentId } from "@/lib/identity";
import { PageHeader } from "@/components/shell/PageHeader";
import { AttendanceMonthFilter } from "@/components/attendance/AttendanceMonthFilter";
import { AttendanceTable } from "@/components/attendance/AttendanceTable";
import { EmptyState } from "@/components/data/EmptyState";
import { ErrorState } from "@/components/data/ErrorState";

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
        <AttendanceTable
          students={data.students}
          sessions={data.sessions}
          matrix={data.matrix}
          meStudentId={meStudentId}
        />
      )}
    </main>
  );
}
