import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getProgressGrid } from "@/services/grid";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get("assignmentId") || undefined;
    const data = await getProgressGrid({ assignmentId });

    const headers = [
      "Student",
      "Codeforces",
      "LeetCode",
      ...data.problems.map((p) => `${p.title} (${p.platform === "codeforces" ? "CF" : "LC"})`),
    ];

    const rows = data.students.map((s) => [
      s.name,
      s.cfHandle,
      s.lcUsername,
      ...data.problems.map((p) => {
        const cell = data.cells[s._id]?.[p._id];
        if (!cell || cell.status === "unsolved") return "";
        return cell.status === "late" ? "Late" : "Solved";
      }),
    ]);

    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="progress-grid.csv"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 500 }
    );
  }
}
