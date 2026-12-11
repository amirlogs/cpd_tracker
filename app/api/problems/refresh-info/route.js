import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import Problem from "@/models/Problem";
import AuditLog from "@/models/AuditLog";
import { enrichProblems } from "@/services/problemInfo";

export const dynamic = "force-dynamic";

/**
 * POST: re-fetch real titles/metadata for all problems (fixes titles stored
 * before enrichment existed). Admin only. Returns counts; fetched=0 when
 * upstream APIs are unreachable, in which case stored data is untouched.
 */
export async function POST() {
  const authError = await requireAdmin();
  if (authError) return authError;

  try {
    await connectDB();
    const docs = await Problem.find({}).lean();
    const enriched = await enrichProblems(docs);

    const fetched = enriched.filter((p) => p.infoFetched);
    if (fetched.length > 0) {
      await Problem.bulkWrite(
        fetched.map((p) => ({
          updateOne: {
            filter: { _id: p._id },
            update: {
              $set: {
                title: p.title,
                rating: p.rating ?? null,
                difficulty: p.difficulty ?? null,
                tags: p.tags || [],
              },
            },
          },
        })),
        { ordered: false }
      );
      await AuditLog.create({
        action: "problem.refresh_info",
        details: { total: docs.length, updated: fetched.length },
      });
    }

    return NextResponse.json({
      total: docs.length,
      updated: fetched.length,
      failed: docs.length - fetched.length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Refresh failed" },
      { status: 500 }
    );
  }
}
