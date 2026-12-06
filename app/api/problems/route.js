import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Problem from "@/models/Problem";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    const problems = await Problem.find({}).sort({ createdAt: -1 }).lean();
    return NextResponse.json({ problems });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load problems" },
      { status: 500 }
    );
  }
}
