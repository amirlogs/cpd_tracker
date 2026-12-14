import { NextResponse } from "next/server";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { verifyPasswordHash } from "@/lib/passwordHash";
import AdminCredential from "@/models/AdminCredential";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_COOKIE_OPTIONS,
  signAdminToken,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  password: z.string().min(1, "Password is required"),
});

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

/** @type {Map<string, { count: number, resetAt: number }>} */
const attemptsByIp = global.__loginAttempts || new Map();
global.__loginAttempts = attemptsByIp;

/**
 * Extracts client IP for rate limiting.
 * @param {Request} request
 * @returns {string}
 */
function getClientIp(request) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip") || "unknown";
}

export async function POST(request) {
  const ip = getClientIp(request);
  const now = Date.now();
  const record = attemptsByIp.get(ip);

  if (record && now < record.resetAt && record.count >= MAX_ATTEMPTS) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  let passwordOk = false;
  try {
    await connectDB();
    const credential = await AdminCredential.findOne(
      { key: "admin" },
      { passwordHash: 1 }
    ).lean();
    if (!credential?.passwordHash) {
      console.error(
        "Admin credential not configured in database; run scripts/set-admin-password.mjs"
      );
    } else {
      passwordOk = verifyPasswordHash(
        parsed.data.password,
        credential.passwordHash
      );
    }
  } catch (err) {
    console.error(
      "Failed to load admin credential:",
      err instanceof Error ? err.message : err
    );
  }

  if (!passwordOk) {
    const nextRecord =
      record && now < record.resetAt
        ? { count: record.count + 1, resetAt: record.resetAt }
        : { count: 1, resetAt: now + WINDOW_MS };
    attemptsByIp.set(ip, nextRecord);

    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  attemptsByIp.delete(ip);
  const token = await signAdminToken();

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, ADMIN_COOKIE_OPTIONS);
  return response;
}
