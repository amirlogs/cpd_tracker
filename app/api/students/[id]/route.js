import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { objectIdSchema, studentUpdateSchema } from "@/lib/schemas";
import Student from "@/models/Student";
import AuditLog from "@/models/AuditLog";
import { validateCFHandle } from "@/services/codeforces";
import { validateLC } from "@/services/leetcode";
import { syncStudentById } from "@/services/sync";

export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = studentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const existing = await Student.findById(id);
    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updates = parsed.data;
    const cfChanged =
      updates.cfHandle !== undefined && updates.cfHandle !== existing.cfHandle;
    const lcChanged =
      updates.lcUsername !== undefined &&
      updates.lcUsername !== existing.lcUsername;

    if (cfChanged && updates.cfHandle) {
      const cfCheck = await validateCFHandle(updates.cfHandle);
      if (!cfCheck.valid) {
        return NextResponse.json(
          { error: `Invalid Codeforces handle: ${cfCheck.error}` },
          { status: 400 }
        );
      }
    }

    if (lcChanged && updates.lcUsername) {
      const lcCheck = await validateLC(updates.lcUsername);
      if (!lcCheck.valid) {
        return NextResponse.json(
          { error: `Invalid LeetCode username: ${lcCheck.error}` },
          { status: 400 }
        );
      }
    }

    Object.assign(existing, updates);
    await existing.save();

    await AuditLog.create({
      action: "student.update",
      details: { studentId: existing._id, updates },
    });

    if (cfChanged || lcChanged) {
      await syncStudentById(String(existing._id)).catch(() => {});
    }

    const fresh = await Student.findById(existing._id).lean();
    return NextResponse.json({ student: fresh });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update student" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid student ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const student = await Student.findByIdAndUpdate(
      id,
      { $set: { active: false } },
      { returnDocument: "after" }
    ).lean();

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "student.archive",
      details: { studentId: student._id, name: student.name },
    });

    return NextResponse.json({ student });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to archive student" },
      { status: 500 }
    );
  }
}
