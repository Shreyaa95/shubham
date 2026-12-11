import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Mission } from "@/models/Mission";
import { mapFallbackMissions, serializeMissionDoc } from "@/lib/missionsData";

export async function GET() {
  await headers();
  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { source: "fallback", missions: mapFallbackMissions() },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const docs = await Mission.find({}).sort({ order: 1, createdAt: 1 }).lean();
    if (!docs || docs.length === 0) {
      return NextResponse.json(
        { source: "fallback", missions: mapFallbackMissions() },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      {
        source: "database",
        missions: docs.map((doc, idx) => serializeMissionDoc(doc, idx)),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { source: "fallback", missions: mapFallbackMissions() },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
