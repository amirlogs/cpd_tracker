import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { bulkProblemsSchema } from "@/lib/schemas";
import Problem from "@/models/Problem";
import AuditLog from "@/models/AuditLog";
import { parseProblemUrls } from "@/services/urlParser";
import { enrichProblems } from "@/services/problemInfo";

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

    const enrichedItems = await enrichProblems(items);

    const previewItems = enrichedItems.map((item) => {
      const key = `${item.platform}:${item.problemId}`;
      const existing = existingMap.get(key);
      return {
        ...item,
        title:
          titles?.[key] ||
          (item.infoFetched ? item.title : existing?.title || item.title),
        rating: item.infoFetched ? item.rating : existing?.rating ?? item.rating,
        difficulty: item.infoFetched
          ? item.difficulty
          : existing?.difficulty ?? item.difficulty,
        tags: item.infoFetched && item.tags?.length ? item.tags : existing?.tags || item.tags,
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
        rating: item.rating ?? null,
        difficulty: item.difficulty ?? null,
        tags: item.tags || [],
      }));

    // Refresh stored metadata for already-existing problems when live info fetched.
    const toUpdate = previewItems.filter(
      (item) => item.alreadyExists && item.infoFetched
    );
    if (toUpdate.length > 0) {
      await Problem.bulkWrite(
        toUpdate.map((item) => ({
          updateOne: {
            filter: { _id: item.existingId },
            update: {
              $set: {
                title: item.title,
                rating: item.rating ?? null,
                difficulty: item.difficulty ?? null,
                tags: item.tags || [],
              },
            },
          },
        })),
        { ordered: false }
      );
    }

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
