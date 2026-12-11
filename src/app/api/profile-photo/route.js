import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { SiteSetting } from "@/models/SiteSetting";

export const DEFAULT_ABOUT_AVATAR = "/avatar.png";
const SETTING_KEY = "about_profile_image";

export async function GET() {
  await headers();
  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { imageUrl: DEFAULT_ABOUT_AVATAR, isCustom: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const doc = await SiteSetting.findOne({ key: SETTING_KEY }).lean();
    if (!doc || !doc.imageUrl) {
      return NextResponse.json(
        { imageUrl: DEFAULT_ABOUT_AVATAR, isCustom: false },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { imageUrl: String(doc.imageUrl), isCustom: true },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { imageUrl: DEFAULT_ABOUT_AVATAR, isCustom: false },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
