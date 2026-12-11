import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { isAdmin, requireAdmin } from "@/lib/auth";
import { studentCreateSchema } from "@/lib/schemas";
import Student from "@/models/Student";
import AuditLog from "@/models/AuditLog";
import { validateCFHandle } from "@/services/codeforces";
import { validateLC } from "@/services/leetcode";
import { syncStudentById } from "@/services/sync";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const includeArchived = searchParams.get("includeArchived") === "true";

    const filter = includeArchived && (await isAdmin()) ? {} : { active: true };
    const students = await Student.find(filter).sort({ name: 1 }).lean();

    return NextResponse.json({ students });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load students" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = studentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, cfHandle, lcUsername, checkHandles } = parsed.data;

  if (checkHandles && cfHandle) {
    const cfCheck = await validateCFHandle(cfHandle);
    if (!cfCheck.valid) {
      return NextResponse.json(
        { error: `Invalid Codeforces handle: ${cfCheck.error}` },
        { status: 400 }
      );
    }
  }

  if (checkHandles && lcUsername) {
    const lcCheck = await validateLC(lcUsername);
    if (!lcCheck.valid) {
      return NextResponse.json(
        { error: `Invalid LeetCode username: ${lcCheck.error}` },
        { status: 400 }
      );
    }
  }

  try {
    await connectDB();
    const student = await Student.create({ name, cfHandle, lcUsername });

    await AuditLog.create({
      action: "student.create",
      details: { studentId: student._id, name, cfHandle, lcUsername, checkHandles },
    });

    if (cfHandle || lcUsername) {
      await syncStudentById(String(student._id)).catch(() => {});
    }

    const fresh = await Student.findById(student._id).lean();
    return NextResponse.json({ student: fresh }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create student" },
      { status: 500 }
    );
  }
}
