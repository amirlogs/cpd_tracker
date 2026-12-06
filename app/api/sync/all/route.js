import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { syncAllStudents } from "@/services/sync";

export const dynamic = "force-dynamic";

/**
 * Admin endpoint: runs a full sync of all active students.
 */
export async function POST() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const result = await syncAllStudents();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
