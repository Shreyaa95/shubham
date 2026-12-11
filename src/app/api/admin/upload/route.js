import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminGuard";
import { uploadMissionImageBuffer } from "@/lib/cloudinary";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data payload." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  if (!file || typeof file === "string" || typeof file.arrayBuffer !== "function") {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are supported." },
      { status: 400 }
    );
  }

  if (file.size > MAX_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Image exceeds the 5 MB upload limit." },
      { status: 400 }
    );
  }

  const rawFolder = formData.get("folder");
  const folder =
    rawFolder === "portfolio/profile"
      ? "portfolio/profile"
      : "portfolio/missions";

  const buffer = Buffer.from(await file.arrayBuffer());
  const uploaded = await uploadMissionImageBuffer(buffer, file.type, folder);

  if (!uploaded.ok) {
    return NextResponse.json(
      { error: uploaded.error },
      { status: uploaded.status || 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      secure_url: uploaded.secure_url,
      public_id: uploaded.public_id,
    },
    { status: 201 }
  );
}
