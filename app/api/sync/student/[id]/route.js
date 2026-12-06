import { NextResponse } from "next/server";
import { syncStudentById } from "@/services/sync";

export const dynamic = "force-dynamic";

/**
 * Admin endpoint: syncs a single student by ID.
 */
export async function POST(_request, { params }) {
  try {
    const { id } = await params;
    const result = await syncStudentById(id);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    const status = message === "Student not found" ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
