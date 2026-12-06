import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bulkProblemsSchema } from "@/lib/schemas";
import Problem from "@/models/Problem";
import AuditLog from "@/models/AuditLog";
import { parseProblemUrls } from "@/services/urlParser";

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

  const parsed = bulkProblemsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { text, mode, titles } = parsed.data;
  const { items, errors, duplicateCount } = parseProblemUrls(text);

  try {
    await connectDB();

    const existingDocs = items.length
      ? await Problem.find({
          $or: items.map((item) => ({
            platform: item.platform,
            problemId: item.problemId,
          })),
        }).lean()
      : [];

    const existingMap = new Map(
      existingDocs.map((doc) => [`${doc.platform}:${doc.problemId}`, doc])
    );

    const previewItems = items.map((item) => {
      const key = `${item.platform}:${item.problemId}`;
      const existing = existingMap.get(key);
      return {
        ...item,
        title: titles?.[key] || existing?.title || item.title,
        alreadyExists: Boolean(existing),
        existingId: existing ? String(existing._id) : null,
      };
    });

    if (mode === "preview") {
      return NextResponse.json({
        items: previewItems,
        errors,
        duplicateCount,
      });
    }

    const toInsert = previewItems
      .filter((item) => !item.alreadyExists)
      .map((item) => ({
        platform: item.platform,
        problemId: item.problemId,
        title: item.title,
        url: item.url,
      }));

    let insertedDocs = [];
    if (toInsert.length > 0) {
      insertedDocs = await Problem.insertMany(toInsert, { ordered: false });
      await AuditLog.create({
        action: "problem.bulk_create",
        details: {
          createdCount: insertedDocs.length,
          problemIds: insertedDocs.map((p) => p._id),
        },
      });
    }

    const allSaved = [...existingDocs, ...insertedDocs];
    return NextResponse.json(
      {
        createdCount: insertedDocs.length,
        existingCount: existingDocs.length,
        duplicateCount,
        errors,
        problems: allSaved,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Bulk problem import failed" },
      { status: 500 }
    );
  }
}
