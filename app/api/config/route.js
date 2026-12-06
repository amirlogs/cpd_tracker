import { NextResponse } from "next/server";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Returns public bootcamp configuration for client components.
 */
export async function GET() {
  return NextResponse.json({
    bootcampName: env.NEXT_PUBLIC_BOOTCAMP_NAME,
    accent: env.NEXT_PUBLIC_ACCENT,
    timezone: env.BOOTCAMP_TIMEZONE,
  });
}
