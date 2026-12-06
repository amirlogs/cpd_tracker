import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { sessionCreateSchema } from "@/lib/schemas";
import AuditLog from "@/models/AuditLog";
import { findOrCreateSession, listSessions } from "@/services/attendance";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessions = await listSessions();
    return NextResponse.json({ sessions });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load sessions" },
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

  const parsed = sessionCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await connectDB();
    const session = await findOrCreateSession(
      parsed.data.date,
      parsed.data.title
    );

    await AuditLog.create({
      action: "session.open_or_create",
      details: { sessionId: session._id, date: parsed.data.date },
    });

    return NextResponse.json({ session }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to open session" },
      { status: 500 }
    );
  }
}
