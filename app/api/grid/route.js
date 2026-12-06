import { NextResponse } from "next/server";
import { getProgressGrid } from "@/services/grid";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const assignmentId = searchParams.get("assignmentId") || undefined;
    const data = await getProgressGrid({ assignmentId });
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load grid" },
      { status: 500 }
    );
  }
}
