import { v2 as cloudinary } from "cloudinary";
import { isCloudinaryConfigured } from "@/lib/env";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function ensureConfigured() {
  if (!isCloudinaryConfigured()) {
    return false;
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
  return true;
}

function hasValidImageMagicBytes(buf, mime) {
  if (!buf || buf.length < 12) return false;
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mime === "image/webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function pingCloudinary() {
  if (!ensureConfigured()) return false;
  try {
    const res = await cloudinary.api.ping();
    return res?.status === "ok";
  } catch {
    return false;
  }
}

const ALLOWED_FOLDERS = new Set(["portfolio/missions", "portfolio/profile"]);

export async function uploadMissionImageBuffer(
  buffer,
  mimeType,
  folder = "portfolio/missions"
) {
  if (!ensureConfigured()) {
    return { ok: false, status: 503, error: "Cloudinary is not configured." };
  }

  const safeFolder = ALLOWED_FOLDERS.has(folder)
    ? folder
    : "portfolio/missions";

  if (!ALLOWED_MIME.has(mimeType)) {
    return {
      ok: false,
      status: 400,
      error: "Only JPEG, PNG, and WebP images are allowed.",
    };
  }

  if (!buffer || buffer.length === 0 || buffer.length > MAX_FILE_BYTES) {
    return {
      ok: false,
      status: 400,
      error: "Image file must be non-empty and under 5 MB.",
    };
  }

  if (!hasValidImageMagicBytes(buffer, mimeType)) {
    return {
      ok: false,
      status: 400,
      error: "Invalid or corrupted image file signature.",
    };
  }

  try {
    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: safeFolder,
          resource_type: "image",
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(buffer);
    });

    const secureUrl = cloudinary.url(uploaded.public_id, {
      secure: true,
      fetch_format: "auto",
      quality: "auto",
      version: uploaded.version,
    });

    return {
      ok: true,
      secure_url: secureUrl || uploaded.secure_url,
      public_id: uploaded.public_id,
    };
  } catch {
    return { ok: false, status: 502, error: "Cloud image upload failed." };
  }
}

export async function deleteCloudinaryAsset(publicId) {
  if (!publicId || typeof publicId !== "string" || !ensureConfigured()) {
    return false;
  }
  try {
    await cloudinary.uploader.destroy(publicId.trim(), {
      resource_type: "image",
      invalidate: true,
    });
    return true;
  } catch {
    return false;
  }
}
