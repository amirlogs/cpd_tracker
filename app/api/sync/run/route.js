import crypto from "crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { syncAllStudents } from "@/services/sync";

export const dynamic = "force-dynamic";

/**
 * Timing-safe string comparison for tokens.
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ""), "utf8");
  const bufB = Buffer.from(String(b || ""), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Cron endpoint (cron-job.org): validates `x-sync-token` and triggers a
 * background global sync, responding immediately.
 */
export async function POST(request) {
  const token = request.headers.get("x-sync-token") || "";
  if (!safeEqual(token, env.SYNC_TOKEN)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  void syncAllStudents().catch(() => {});
  return NextResponse.json({ ok: true, started: true }, { status: 202 });
}
