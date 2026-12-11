import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { recordActivity } from "@/lib/activityLog";
import { requireAdminApi } from "@/lib/adminGuard";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/db";
import { SiteSetting } from "@/models/SiteSetting";

const DEFAULT_ABOUT_AVATAR = "/avatar.png";
const SETTING_KEY = "about_profile_image";

const profilePhotoSchema = z.object({
  imageUrl: z
    .string()
    .trim()
    .min(1, "Image URL is required.")
    .max(500)
    .refine((val) => {
      if (val.startsWith("/")) return true;
      try {
        const u = new URL(val);
        return u.protocol === "https:" || u.protocol === "http:";
      } catch {
        return false;
      }
    }, "Invalid image URL"),
  imagePublicId: z.string().trim().max(250).optional().default(""),
});

export async function GET(request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const doc = await SiteSetting.findOne({ key: SETTING_KEY }).lean();
    return NextResponse.json(
      {
        imageUrl: doc?.imageUrl || DEFAULT_ABOUT_AVATAR,
        imagePublicId: doc?.imagePublicId || "",
        isCustom: Boolean(doc?.imageUrl),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "Failed to load profile photo." }, { status: 500 });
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

  const parsed = profilePhotoSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid photo payload." },
      { status: 400 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const existing = await SiteSetting.findOne({ key: SETTING_KEY }).lean();
    const oldPublicId = String(existing?.imagePublicId || "");
    const nextPublicId = String(parsed.data.imagePublicId || "");

    const updated = await SiteSetting.findOneAndUpdate(
      { key: SETTING_KEY },
      {
        $set: {
          key: SETTING_KEY,
          imageUrl: parsed.data.imageUrl,
          imagePublicId: nextPublicId,
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    ).lean();

    if (oldPublicId && oldPublicId !== nextPublicId) {
      await deleteCloudinaryAsset(oldPublicId);
    }

    await recordActivity("profile_updated", "Updated About section profile photo");
    revalidatePath("/");

    return NextResponse.json(
      {
        ok: true,
        imageUrl: updated.imageUrl,
        imagePublicId: updated.imagePublicId || "",
        isCustom: true,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to update profile photo." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const deleted = await SiteSetting.findOneAndDelete({
      key: SETTING_KEY,
    }).lean();

    if (deleted?.imagePublicId) {
      await deleteCloudinaryAsset(deleted.imagePublicId);
    }

    await recordActivity(
      "profile_reset",
      "Reset About section profile photo to default 3D avatar"
    );
    revalidatePath("/");

    return NextResponse.json(
      { ok: true, imageUrl: DEFAULT_ABOUT_AVATAR, imagePublicId: "", isCustom: false },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to reset profile photo." },
      { status: 500 }
    );
  }
}
