import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { buildSkillsConfigFromDocs } from "@/lib/skillsData";
import { Skill } from "@/models/Skill";
import { SKILLS_DATA } from "../../../../data/skills";

export async function GET() {
  await headers();
  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { source: "fallback", skills: SKILLS_DATA },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const docs = await Skill.find({})
      .sort({ branchOrder: 1, order: 1, createdAt: 1 })
      .lean();
    if (!docs || docs.length === 0) {
      return NextResponse.json(
        { source: "fallback", skills: SKILLS_DATA },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { source: "database", skills: buildSkillsConfigFromDocs(docs) },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { source: "fallback", skills: SKILLS_DATA },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
