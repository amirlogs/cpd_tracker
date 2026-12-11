import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bulkStudentsSchema } from "@/lib/schemas";
import Student from "@/models/Student";
import AuditLog from "@/models/AuditLog";
import {
  MAX_BULK_STUDENT_ROWS,
  classifyStudentRows,
  parseStudentLines,
} from "@/services/studentParser";
import { validateCFHandles } from "@/services/codeforces";
import { validateLC } from "@/services/leetcode";

export const dynamic = "force-dynamic";

export async function POST(request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bulkStudentsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { text, mode, checkHandles } = parsed.data;
  const { rows: parsedRows } = parseStudentLines(text);

  if (parsedRows.length === 0) {
    return NextResponse.json(
      { error: "No student lines found in the pasted text" },
      { status: 400 }
    );
  }
  if (parsedRows.length > MAX_BULK_STUDENT_ROWS) {
    return NextResponse.json(
      {
        error: `Too many students (${parsedRows.length}) — paste at most ${MAX_BULK_STUDENT_ROWS} lines at once`,
      },
      { status: 400 }
    );
  }

  try {
    await connectDB();

    const existing = await Student.find(
      { active: true },
      { cfHandle: 1, lcUsername: 1 }
    ).lean();
    const existingCf = new Set(
      existing.map((s) => String(s.cfHandle || "").trim().toLowerCase()).filter(Boolean)
    );
    const existingLc = new Set(
      existing.map((s) => String(s.lcUsername || "").trim().toLowerCase()).filter(Boolean)
    );

    // First pass (format + duplicates only) determines which handles are worth
    // the external existence checks.
    const firstPass = classifyStudentRows(parsedRows, {
      existingCf,
      existingLc,
      checkHandles: false,
    });

    let classified = firstPass;
    if (checkHandles) {
      const cfHandles = [
        ...new Set(
          firstPass
            .filter((r) => r.status === "valid" && r.cfHandle)
            .map((r) => r.cfHandle)
        ),
      ];
      const lcUsernames = [
        ...new Set(
          firstPass
            .filter((r) => r.status === "valid" && r.lcUsername)
            .map((r) => r.lcUsername)
        ),
      ];

      const cfResults =
        cfHandles.length > 0 ? await validateCFHandles(cfHandles) : new Map();
      const lcResults = new Map();
      for (const username of lcUsernames) {
        lcResults.set(username.trim().toLowerCase(), await validateLC(username));
      }

      classified = classifyStudentRows(parsedRows, {
        existingCf,
        existingLc,
        cfResults,
        lcResults,
        checkHandles: true,
      });
    }

    const counts = {
      valid: classified.filter((r) => r.status === "valid").length,
      duplicate: classified.filter((r) => r.status === "duplicate").length,
      invalid: classified.filter((r) => r.status === "invalid").length,
    };

    if (mode === "preview") {
      return NextResponse.json({ rows: classified, counts, checkHandles });
    }

    const toInsert = classified
      .filter((r) => r.status === "valid")
      .map((r) => ({
        name: r.name.trim(),
        cfHandle: r.cfHandle.trim(),
        lcUsername: r.lcUsername.trim(),
      }));

    let insertedDocs = [];
    if (toInsert.length > 0) {
      insertedDocs = await Student.insertMany(toInsert, { ordered: false });
      await AuditLog.create({
        action: "student.bulk_create",
        details: {
          createdCount: insertedDocs.length,
          skippedCount: classified.length - insertedDocs.length,
          checkHandles,
          studentIds: insertedDocs.map((s) => s._id),
        },
      });
    }

    return NextResponse.json(
      {
        createdCount: insertedDocs.length,
        skippedCount: classified.length - insertedDocs.length,
        skippedRows: classified.filter((r) => r.status !== "valid"),
        counts,
        checkHandles,
        students: insertedDocs,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk student import failed" },
      { status: 500 }
    );
  }
}
