import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Health check endpoint returning bootcamp name and MongoDB connection status.
 */
export async function GET() {
  try {
    await connectDB();
    const isConnected = mongoose.connection.readyState === 1;

    return NextResponse.json(
      {
        ok: isConnected,
        bootcampName: env.BOOTCAMP_NAME,
        db: isConnected ? "connected" : "disconnected",
      },
      { status: isConnected ? 200 : 503 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        bootcampName: env.BOOTCAMP_NAME,
        db: "disconnected",
        error: err instanceof Error ? err.message : "Database connection failed",
      },
      { status: 503 }
    );
  }
}
