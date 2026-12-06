import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { assignmentCreateSchema } from "@/lib/schemas";
import Assignment from "@/models/Assignment";
import AuditLog from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const assignments = await Assignment.find({})
      .populate("problemIds")
      .sort({ createdAt: -1 })
      .lean();
    return NextResponse.json({ assignments });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load assignments" },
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

  const parsed = assignmentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const { title, problemIds, deadline } = parsed.data;
    const deadlineDate = deadline ? new Date(deadline) : null;

    const assignment = await Assignment.create({
      title,
      problemIds,
      deadline: deadlineDate,
    });

    await AuditLog.create({
      action: "assignment.create",
      details: { assignmentId: assignment._id, title, count: problemIds.length },
    });

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create assignment" },
      { status: 500 }
    );
  }
}
