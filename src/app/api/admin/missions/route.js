import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { recordActivity } from "@/lib/activityLog";
import { requireAdminApi } from "@/lib/adminGuard";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/db";
import { serializeMissionDoc } from "@/lib/missionsData";
import {
  adminMissionReorderSchema,
  adminMissionSchema,
  isValidObjectId,
} from "@/lib/validators";
import { Mission } from "@/models/Mission";

export async function GET(request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const docs = await Mission.find({}).sort({ order: 1, createdAt: 1 }).lean();
    return NextResponse.json(
      { missions: docs.map((doc, idx) => serializeMissionDoc(doc, idx)) },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to fetch missions." }, { status: 500 });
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

  const parsed = adminMissionSchema.safeParse(body);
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

  try {
    const last = await Mission.findOne({}).sort({ order: -1 }).select("order").lean();
    const nextOrder =
      typeof parsed.data.order === "number"
        ? parsed.data.order
        : typeof last?.order === "number"
        ? last.order + 1
        : 0;

    const created = await Mission.create({
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      description: parsed.data.description,
      tags: parsed.data.tags,
      status: parsed.data.status,
      liveUrl: parsed.data.liveUrl,
      repoUrl: parsed.data.repoUrl === "#" ? "" : parsed.data.repoUrl,
      imageUrl: parsed.data.imageUrl,
      imagePublicId: parsed.data.imagePublicId,
      xp: parsed.data.xp,
      order: nextOrder,
    });

    await recordActivity(
      parsed.data.isImport ? "mission_imported" : "mission_created",
      `${parsed.data.isImport ? "Imported" : "Added"} mission ${parsed.data.title}`
    );

    revalidatePath("/");

    return NextResponse.json(
      { ok: true, mission: serializeMissionDoc(created.toObject(), nextOrder) },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to create mission." }, { status: 500 });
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

  // Case 1: Drag-to-reorder batch update
  if (Array.isArray(body?.orderedIds)) {
    const parsedOrder = adminMissionReorderSchema.safeParse(body);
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
      await Mission.bulkWrite(ops);
      await recordActivity("mission_reordered", "Reordered missions priority queue");
      revalidatePath("/");
      return NextResponse.json({ ok: true }, { status: 200 });
    } catch {
      return NextResponse.json(
        { error: "Failed to reorder missions." },
        { status: 500 }
      );
    }
  }

  // Case 2: Update an individual mission
  const missionId = typeof body?.id === "string" ? body.id.trim() : "";
  if (!isValidObjectId(missionId)) {
    return NextResponse.json({ error: "Invalid mission id." }, { status: 400 });
  }

  const parsedMission = adminMissionSchema.safeParse(body);
  if (!parsedMission.success) {
    return NextResponse.json(
      { error: parsedMission.error.issues[0]?.message || "Validation failed." },
      { status: 400 }
    );
  }

  try {
    const existing = await Mission.findById(missionId).lean();
    if (!existing) {
      return NextResponse.json({ error: "Mission not found." }, { status: 404 });
    }

    const oldPublicId = String(existing.imagePublicId || "");
    const nextPublicId = String(parsedMission.data.imagePublicId || "");

    const updated = await Mission.findByIdAndUpdate(
      missionId,
      {
        $set: {
          title: parsedMission.data.title,
          subtitle: parsedMission.data.subtitle,
          description: parsedMission.data.description,
          tags: parsedMission.data.tags,
          status: parsedMission.data.status,
          liveUrl: parsedMission.data.liveUrl,
          repoUrl: parsedMission.data.repoUrl,
          imageUrl: parsedMission.data.imageUrl,
          imagePublicId: nextPublicId,
          xp: parsedMission.data.xp,
        },
      },
      { new: true }
    ).lean();

    // Clean up replaced Cloudinary asset after DB update succeeds
    if (oldPublicId && oldPublicId !== nextPublicId) {
      await deleteCloudinaryAsset(oldPublicId);
    }

    await recordActivity("mission_updated", `Updated mission ${updated.title}`);

    revalidatePath("/");

    return NextResponse.json(
      { ok: true, mission: serializeMissionDoc(updated) },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to update mission." }, { status: 500 });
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
    return NextResponse.json({ error: "Invalid mission id." }, { status: 400 });
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const deleted = await Mission.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Mission not found." }, { status: 404 });
    }

    if (deleted.imagePublicId) {
      await deleteCloudinaryAsset(deleted.imagePublicId);
    }

    await recordActivity("mission_deleted", `Deleted mission ${deleted.title}`);

    revalidatePath("/");
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Failed to delete mission." }, { status: 500 });
  }
}
