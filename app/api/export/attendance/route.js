import { NextResponse } from "next/server";
import { format } from "date-fns";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getAttendanceGrid } from "@/services/attendance";

export const dynamic = "force-dynamic";

const STATUS_CODE = {
  present: "P",
  late: "L",
  absent: "A",
  excused: "E",
};

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const data = await getAttendanceGrid();

    const headers = [
      "Student",
      ...data.sessions.map((sess) =>
        format(new Date(sess.date), "yyyy-MM-dd")
      ),
      "Attendance %",
    ];

    const rows = data.students.map((s) => [
      s.name,
      ...data.sessions.map((sess) => {
        const status = data.matrix[s._id]?.[sess._id];
        return status ? STATUS_CODE[status] || status : "";
      }),
      s.attendancePct !== null ? `${s.attendancePct}%` : "",
    ]);

    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="attendance.csv"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 500 }
    );
  }
}
