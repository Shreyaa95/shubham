import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { recordActivity } from "@/lib/activityLog";
import { requireAdminApi } from "@/lib/adminGuard";
import { connectToDatabase } from "@/lib/db";
import { BRANCH_META, serializeSkillDoc } from "@/lib/skillsData";
import {
  adminSkillReorderSchema,
  adminSkillSchema,
  isValidObjectId,
} from "@/lib/validators";
import { Skill } from "@/models/Skill";

function toSlug(name) {
  return String(name || "skill")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "skill";
}

export async function GET(request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const docs = await Skill.find({})
      .sort({ branchOrder: 1, order: 1, createdAt: 1 })
      .lean();
    return NextResponse.json(
      { skills: docs.map((doc, idx) => serializeSkillDoc(doc, idx)) },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch skills." }, { status: 500 });
  }
}

export async function POST(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = adminSkillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Validation failed." },
      { status: 400 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  const branchMeta = BRANCH_META[parsed.data.branchId] || BRANCH_META.code;

  try {
    const last = await Skill.findOne({}).sort({ order: -1 }).select("order").lean();
    const nextOrder =
      typeof parsed.data.order === "number"
        ? parsed.data.order
        : typeof last?.order === "number"
        ? last.order + 1
        : 0;

    const created = await Skill.create({
      slug: parsed.data.slug || toSlug(parsed.data.name),
      name: parsed.data.name,
      branchId: branchMeta.id,
      branchTitle: branchMeta.title,
      branchAccent: branchMeta.accent,
      branchOrder: branchMeta.order,
      icon: parsed.data.icon,
      status: parsed.data.status,
      tier: parsed.data.tier,
      progress: parsed.data.progress,
      levelLabel: parsed.data.levelLabel,
      focus: parsed.data.focus,
      description: parsed.data.description,
      summary: parsed.data.summary || parsed.data.description,
      items: parsed.data.items,
      subGroups: parsed.data.subGroups,
      order: nextOrder,
    });

    await recordActivity(
      parsed.data.isImport ? "skill_imported" : "skill_created",
      `${parsed.data.isImport ? "Imported" : "Added"} skill ${parsed.data.name}`
    );

    revalidatePath("/");

    return NextResponse.json(
      { ok: true, skill: serializeSkillDoc(created.toObject(), nextOrder) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to create skill." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  if (Array.isArray(body?.orderedIds)) {
    const parsedOrder = adminSkillReorderSchema.safeParse(body);
    if (!parsedOrder.success) {
      return NextResponse.json(
        { error: parsedOrder.error.issues[0]?.message || "Invalid order array." },
        { status: 400 }
      );
    }

    try {
      const ops = parsedOrder.data.orderedIds.map((id, idx) => ({
        updateOne: {
          filter: { _id: id },
          update: { $set: { order: idx } },
        },
      }));
      await Skill.bulkWrite(ops);
      await recordActivity("skill_reordered", "Reordered skills reactor nodes");
      revalidatePath("/");
      return NextResponse.json({ ok: true }, { status: 200 });
    } catch {
      return NextResponse.json({ error: "Failed to reorder skills." }, { status: 500 });
    }
  }

  const skillId = typeof body?.id === "string" ? body.id.trim() : "";
  if (!isValidObjectId(skillId)) {
    return NextResponse.json({ error: "Invalid skill id." }, { status: 400 });
  }

  const parsedSkill = adminSkillSchema.safeParse(body);
  if (!parsedSkill.success) {
    return NextResponse.json(
      { error: parsedSkill.error.issues[0]?.message || "Validation failed." },
      { status: 400 }
    );
  }

  const branchMeta = BRANCH_META[parsedSkill.data.branchId] || BRANCH_META.code;

  try {
    const updated = await Skill.findByIdAndUpdate(
      skillId,
      {
        $set: {
          name: parsedSkill.data.name,
          branchId: branchMeta.id,
          branchTitle: branchMeta.title,
          branchAccent: branchMeta.accent,
          branchOrder: branchMeta.order,
          icon: parsedSkill.data.icon,
          status: parsedSkill.data.status,
          tier: parsedSkill.data.tier,
          progress: parsedSkill.data.progress,
          levelLabel: parsedSkill.data.levelLabel,
          focus: parsedSkill.data.focus,
          description: parsedSkill.data.description,
          summary: parsedSkill.data.summary || parsedSkill.data.description,
          items: parsedSkill.data.items,
          subGroups: parsedSkill.data.subGroups,
        },
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }

    await recordActivity("skill_updated", `Updated skill ${updated.name}`);
    revalidatePath("/");

    return NextResponse.json(
      { ok: true, skill: serializeSkillDoc(updated) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to update skill." }, { status: 500 });
  }
}

export async function DELETE(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  let id = (searchParams.get("id") || "").trim();

  if (!id) {
    try {
      const body = await request.json();
      id = typeof body?.id === "string" ? body.id.trim() : "";
    } catch {
      id = "";
    }
  }

  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid skill id." }, { status: 400 });
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const deleted = await Skill.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    }

    await recordActivity("skill_deleted", `Deleted skill ${deleted.name}`);
    revalidatePath("/");
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to delete skill." }, { status: 500 });
  }
}
