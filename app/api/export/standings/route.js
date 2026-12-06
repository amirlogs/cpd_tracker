import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getStandings } from "@/services/standings";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  scope: z.enum(["assignment", "week", "all"]).default("assignment"),
  assignmentId: z.string().optional(),
});

export async function GET(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    scope: searchParams.get("scope") || "assignment",
    assignmentId: searchParams.get("assignmentId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  try {
    const data = await getStandings(parsed.data);

    const headers = [
      "Rank",
      "Name",
      "Codeforces",
      "LeetCode",
      ...data.problems.map((p) => `${p.letter}. ${p.title}`),
      "Solved",
      "Total",
      "Attendance %",
    ];

    const rows = data.rows.map((r) => [
      r.rank,
      r.name,
      r.cfHandle,
      r.lcUsername,
      ...data.problems.map((p) => {
        const cell = r.cells[p._id];
        if (!cell || cell.status === "unsolved") return "";
        return cell.status === "late" ? "Late" : "Solved";
      }),
      r.solvedCount,
      r.totalProblems,
      r.attendancePct !== null ? `${r.attendancePct}%` : "",
    ]);

    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="standings.csv"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 500 }
    );
  }
}
