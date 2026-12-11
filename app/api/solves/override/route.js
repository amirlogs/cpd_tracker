import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { solveOverrideSchema } from "@/lib/schemas";
import Solve from "@/models/Solve";
import AuditLog from "@/models/AuditLog";

export const dynamic = "force-dynamic";

export async function PUT(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = solveOverrideSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { studentId, problemId, state } = parsed.data;

  try {
    await connectDB();

    if (state === "clear") {
      await Solve.deleteOne({ studentId, problemId });
    } else if (state === "solved") {
      await Solve.findOneAndUpdate(
        { studentId, problemId },
        {
          $set: {
            source: "manual",
            manualState: "solved",
            solvedAt: new Date(),
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    } else {
      await Solve.findOneAndUpdate(
        { studentId, problemId },
        {
          $set: {
            source: "manual",
            manualState: "unsolved",
            solvedAt: null,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    }

    await AuditLog.create({
      action: "solve.override",
      details: { studentId, problemId, state },
    });

    return NextResponse.json({ ok: true, state });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update solve" },
      { status: 500 }
    );
  }
}
