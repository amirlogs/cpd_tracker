import { NextResponse } from "next/server";
import { z } from "zod";
import { getLeaderboard } from "@/services/leaderboard";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  filter: z.enum(["all", "week", "assignment"]).default("all"),
  assignmentId: z.string().optional(),
});

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    filter: searchParams.get("filter") || "all",
    assignmentId: searchParams.get("assignmentId") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const data = await getLeaderboard(parsed.data);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load leaderboard",
      },
      { status: 500 }
    );
  }
}
