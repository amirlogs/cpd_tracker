import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { assignmentUpdateSchema, objectIdSchema } from "@/lib/schemas";
import Assignment from "@/models/Assignment";
import AuditLog from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid assignment ID" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = assignmentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const updates = { ...parsed.data };
    if (updates.deadline !== undefined) {
      updates.deadline = updates.deadline ? new Date(updates.deadline) : null;
    }

    const assignment = await Assignment.findByIdAndUpdate(
      id,
      { $set: updates },
      { returnDocument: "after" }
    ).lean();

    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "assignment.update",
      details: { assignmentId: assignment._id, updates },
    });

    return NextResponse.json({ assignment });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update assignment" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid assignment ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const assignment = await Assignment.findByIdAndDelete(id).lean();
    if (!assignment) {
      return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "assignment.delete",
      details: { assignmentId: assignment._id, title: assignment.title },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete assignment" },
      { status: 500 }
    );
  }
}
