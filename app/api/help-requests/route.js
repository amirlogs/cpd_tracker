import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { getSelectedStudentId } from "@/lib/identity";
import { objectIdSchema, helpRequestCreateSchema } from "@/lib/schemas";
import Student from "@/models/Student";
import Problem from "@/models/Problem";
import HelpRequest from "@/models/HelpRequest";
import AuditLog from "@/models/AuditLog";
import { getHelpRequestsForAdmin } from "@/services/helpRequests";

export const dynamic = "force-dynamic";

export async function GET() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    const data = await getHelpRequestsForAdmin();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load help requests" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const studentId = await getSelectedStudentId();
  if (!studentId) {
    return NextResponse.json(
      { error: "Select your name first" },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = helpRequestCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { problemId } = parsed.data;

  try {
    await connectDB();

    const student = await Student.findOne({ _id: studentId, active: true }).lean();
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const problem = await Problem.findById(problemId).lean();
    if (!problem) {
      return NextResponse.json({ error: "Problem not found" }, { status: 404 });
    }

    await HelpRequest.findOneAndUpdate(
      { studentId, problemId },
      {
        $set: {
          status: "open",
          requestedAt: new Date(),
          resolvedAt: null,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    await AuditLog.create({
      action: "help.requested",
      details: { studentId, problemId },
    });

    return NextResponse.json({ ok: true, status: "open" });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to request help" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const problemId = request.nextUrl.searchParams.get("problemId");
  if (!problemId || !objectIdSchema.safeParse(problemId).success) {
    return NextResponse.json({ error: "Invalid problemId" }, { status: 400 });
  }

  const studentIdParam = request.nextUrl.searchParams.get("studentId");
  if (studentIdParam && !objectIdSchema.safeParse(studentIdParam).success) {
    return NextResponse.json({ error: "Invalid studentId" }, { status: 400 });
  }

  const studentId = studentIdParam || (await getSelectedStudentId());
  if (!studentId) {
    return NextResponse.json(
      { error: "Select your name first" },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    if (!studentIdParam) {
      const student = await Student.findOne({ _id: studentId, active: true }).lean();
      if (!student) {
        return NextResponse.json({ error: "Student not found" }, { status: 404 });
      }
    }

    await HelpRequest.deleteOne({ studentId, problemId });

    await AuditLog.create({
      action: "help.withdrawn",
      details: {
        studentId,
        problemId,
        via: studentIdParam ? "matrix" : "cookie",
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to withdraw help request" },
      { status: 500 }
    );
  }
}
