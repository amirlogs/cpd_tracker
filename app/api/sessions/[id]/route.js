import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { objectIdSchema, sessionUpdateSchema } from "@/lib/schemas";
import Session from "@/models/Session";
import Attendance from "@/models/Attendance";
import AuditLog from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const session = await Session.findById(id).lean();
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const records = await Attendance.find({ sessionId: id }).lean();
    return NextResponse.json({ session, records });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load session" },
      { status: 500 }
    );
  }
}

export async function PATCH(request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = sessionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const session = await Session.findByIdAndUpdate(
      id,
      { $set: { title: parsed.data.title } },
      { returnDocument: "after" }
    ).lean();

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    await AuditLog.create({
      action: "session.update",
      details: { sessionId: session._id, title: parsed.data.title },
    });

    return NextResponse.json({ session });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update session" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, { params }) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  if (!objectIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Invalid session ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const session = await Session.findByIdAndDelete(id).lean();
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    await Attendance.deleteMany({ sessionId: id });
    await AuditLog.create({
      action: "session.delete",
      details: { sessionId: id },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete session" },
      { status: 500 }
    );
  }
}
