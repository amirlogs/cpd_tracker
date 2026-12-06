import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

export const ADMIN_COOKIE_NAME = "bt_admin_session";
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

/**
 * Returns the encoded HS256 secret key for `jose`.
 * @returns {Uint8Array}
 */
function getSecretKey() {
  return new TextEncoder().encode(env.JWT_SECRET);
}

/**
 * Signs a 7-day admin JWT.
 * @returns {Promise<string>}
 */
export async function signAdminToken() {
  return new SignJWT({ role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Verifies an admin JWT string.
 * @param {string | undefined} token
 * @returns {Promise<boolean>}
 */
export async function verifyAdminToken(token) {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload?.role === "admin";
  } catch {
    return false;
  }
}

/**
 * Checks whether the current request has a valid admin session cookie.
 * @returns {Promise<boolean>}
 */
export async function isAdmin() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

/**
 * Defense-in-depth guard for admin API route handlers.
 * Returns `null` if authorized, or a 401 `NextResponse` if unauthorized.
 * @returns {Promise<NextResponse | null>}
 */
export async function requireAdmin() {
  const ok = await isAdmin();
  if (!ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export const ADMIN_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: TOKEN_TTL_SECONDS,
};
