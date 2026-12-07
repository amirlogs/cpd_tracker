import { NextResponse } from "next/server";
import { z } from "zod";
import { checkLCSolved } from "@/services/leetcode";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  user: z.string().trim().min(1, "user query param is required"),
  slug: z.string().trim().min(1, "slug query param is required"),
});

/**
 * Checks whether a LeetCode user recently solved a problem slug (last ~20 ACs).
 * Returns HTTP 200 even when `matchedUser` is null (`exists: false, solved: false`).
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({
    user: searchParams.get("user") || "",
    slug: searchParams.get("slug") || "",
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await checkLCSolved(parsed.data.user, parsed.data.slug);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to check LeetCode solve",
      },
      { status: 502 }
    );
  }
}
