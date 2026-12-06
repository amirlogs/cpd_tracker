import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { attendanceBulkSchema, objectIdSchema } from "@/lib/schemas";
import Attendance from "@/models/Attendance";
import Session from "@/models/Session";
import AuditLog from "@/models/AuditLog";
import { getAttendanceGrid } from "@/services/attendance";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (sessionId) {
      if (!objectIdSchema.safeParse(sessionId).success) {
        return NextResponse.json(
          { error: "Invalid session ID" },
          { status: 400 }
        );
      }
      await connectDB();
      const records = await Attendance.find({ sessionId }).lean();
      return NextResponse.json({ records });
    }

    const grid = await getAttendanceGrid();
    return NextResponse.json(grid);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load attendance",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = attendanceBulkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { sessionId, records } = parsed.data;

  try {
    await connectDB();
    const session = await Session.findById(sessionId).lean();
    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    const ops = records.map((r) => ({
      updateOne: {
        filter: { sessionId, studentId: r.studentId },
        update: { $set: { status: r.status } },
        upsert: true,
      },
    }));

    await Attendance.bulkWrite(ops);

    await AuditLog.create({
      action: "attendance.bulk_save",
      details: { sessionId, count: records.length },
    });

    return NextResponse.json({ ok: true, saved: records.length });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to save attendance",
      },
      { status: 500 }
    );
  }
}
