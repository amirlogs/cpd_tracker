import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { objectIdSchema, helpRequestUpdateSchema } from "@/lib/schemas";
import HelpRequest from "@/models/HelpRequest";
import AuditLog from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid help request ID" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = helpRequestUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { status } = parsed.data;

  try {
    await connectDB();

    const updated = await HelpRequest.findByIdAndUpdate(
      id,
      {
        $set: {
          status,
          resolvedAt: status === "resolved" ? new Date() : null,
        },
      },
      { returnDocument: "after" }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Help request not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: status === "resolved" ? "help.resolved" : "help.reopened",
      details: {
        helpRequestId: id,
        studentId: updated.studentId,
        problemId: updated.problemId,
        status,
      },
    });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update help request" },
      { status: 500 }
    );
  }
}
