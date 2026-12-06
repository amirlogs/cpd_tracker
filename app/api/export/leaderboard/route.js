import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { getLeaderboard } from "@/services/leaderboard";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  filter: z.enum(["all", "week", "assignment"]).default("all"),
  assignmentId: z.string().optional(),
});

export async function GET(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    filter: searchParams.get("filter") || "all",
    assignmentId: searchParams.get("assignmentId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  try {
    const data = await getLeaderboard(parsed.data);
    const headers = [
      "Rank",
      "Name",
      "Codeforces",
      "LeetCode",
      "Solved",
      "Total",
      "Progress %",
      "Last Solved",
      "Attendance %",
    ];
    const rows = data.rows.map((r) => [
      r.rank,
      r.name,
      r.cfHandle,
      r.lcUsername,
      r.solvedCount,
      r.totalProblems,
      `${r.progressPct}%`,
      r.lastSolvedAt || "",
      r.attendancePct !== null ? `${r.attendancePct}%` : "",
    ]);

    const csv = toCsv(headers, rows);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="leaderboard.csv"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Export failed" },
      { status: 500 }
    );
  }
}
