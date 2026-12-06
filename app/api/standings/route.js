import { NextResponse } from "next/server";
import { z } from "zod";
import { getSelectedStudentId } from "@/lib/identity";
import { getStandings } from "@/services/standings";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  scope: z.enum(["assignment", "week", "all"]).default("assignment"),
  assignmentId: z.string().optional(),
});

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    scope: searchParams.get("scope") || "assignment",
    assignmentId: searchParams.get("assignmentId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const meStudentId = await getSelectedStudentId();
    const data = await getStandings({ ...parsed.data, meStudentId });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to load standings",
      },
      { status: 500 }
    );
  }
}
