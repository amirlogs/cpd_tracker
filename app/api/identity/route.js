import { NextResponse } from "next/server";
import { z } from "zod";
import {
  IDENTITY_COOKIE_MAX_AGE,
  IDENTITY_COOKIE_NAME,
} from "@/lib/identity";
import { objectIdSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  studentId: objectIdSchema.nullable(),
});

/**
 * Persists or clears the non-sensitive `"me"` student identity cookie.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid studentId", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ ok: true, studentId: parsed.data.studentId });
  if (parsed.data.studentId) {
    response.cookies.set(IDENTITY_COOKIE_NAME, parsed.data.studentId, {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: IDENTITY_COOKIE_MAX_AGE,
    });
  } else {
    response.cookies.set(IDENTITY_COOKIE_NAME, "", {
      httpOnly: false,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
