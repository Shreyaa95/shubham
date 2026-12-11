import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Review } from "@/models/Review";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { normalizeReactions } from "@/lib/squadBoardConfig";
import { isValidObjectId, reactionSchema } from "@/lib/validators";

const REACTED_COOKIE = "sb_reacted";

function parseReactedCookie(raw) {
  if (!raw || typeof raw !== "string") return [];
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => isValidObjectId(s))
    .slice(0, 80);
}

export async function POST(request, { params }) {
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json(
      { error: "Invalid note identifier.", code: "BAD_ID" },
      { status: 400 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const parsed = reactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reaction key.", code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const alreadyReacted = parseReactedCookie(
    request.cookies.get(REACTED_COOKIE)?.value
  );
  if (alreadyReacted.includes(id)) {
    return NextResponse.json(
      { error: "You have already reacted to this note.", code: "ALREADY_REACTED" },
      { status: 409 }
    );
  }

  const ip = getClientIp(request);
  const limitCheck = checkRateLimit(`react:${ip}:${id}`, {
    max: 1,
    windowMs: 24 * 60 * 60 * 1000,
  });
  const burstCheck = checkRateLimit(`react-burst:${ip}`, {
    max: 25,
    windowMs: 60 * 1000,
  });

  if (!limitCheck.allowed || !burstCheck.allowed) {
    return NextResponse.json(
      { error: "Reaction limit reached for this note.", code: "RATE_LIMIT" },
      { status: 429 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { error: "Board service unavailable.", code: "BOARD_OFFLINE" },
      { status: 503 }
    );
  }

  try {
    const incPath = `reactions.${parsed.data.reaction}`;
    const updated = await Review.findOneAndUpdate(
      { _id: id, status: "approved" },
      { $inc: { [incPath]: 1 } },
      { new: true, select: "reactions" }
    ).lean();

    if (!updated) {
      return NextResponse.json(
        { error: "Approved note not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    const response = NextResponse.json(
      { ok: true, reactions: normalizeReactions(updated.reactions) },
      { status: 200 }
    );

    const nextReacted = [id, ...alreadyReacted.filter((item) => item !== id)].slice(0, 80);
    response.cookies.set({
      name: REACTED_COOKIE,
      value: nextReacted.join(","),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Could not save reaction.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
