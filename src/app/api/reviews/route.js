import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { recordActivity } from "@/lib/activityLog";
import { Review } from "@/models/Review";
import { hashVisitorIp } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { normalizeReactions } from "@/lib/squadBoardConfig";
import { validatePublicReviewInput } from "@/lib/validators";

function serializePublicReview(doc) {
  return {
    id: String(doc._id),
    created_at: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    name: String(doc.name || ""),
    role: doc.role ? String(doc.role) : "",
    rating: Math.max(1, Math.min(5, Number(doc.rating) || 5)),
    message: String(doc.message || ""),
    avatar: String(doc.avatar || "cyber-visor"),
    reactions: normalizeReactions(doc.reactions),
  };
}

export async function GET(request) {
  try {
    await headers();
    const { searchParams } = new URL(request.url);
    const offset = Math.max(0, Number.parseInt(searchParams.get("offset") || "0", 10) || 0);
    const limit = Math.max(1, Math.min(24, Number.parseInt(searchParams.get("limit") || "9", 10) || 9));

    const conn = await connectToDatabase();
    if (!conn) {
      return NextResponse.json(
        { offline: true, reviews: [], total: 0, topQuotes: [] },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    const [docs, total, topDocs] = await Promise.all([
      Review.find({ status: "approved" })
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .select("_id createdAt name role rating message avatar reactions")
        .maxTimeMS(4500)
        .lean(),
      Review.countDocuments({ status: "approved" }).maxTimeMS(4500),
      offset === 0
        ? Review.find({ status: "approved" })
            .sort({ rating: -1, createdAt: -1 })
            .limit(5)
            .select("_id name rating message")
            .maxTimeMS(4500)
            .lean()
        : Promise.resolve([]),
    ]);

    return NextResponse.json(
      {
        offline: false,
        reviews: docs.map(serializePublicReview),
        total,
        topQuotes: topDocs.map((q) => ({
          id: String(q._id),
          name: String(q.name || ""),
          rating: Math.max(1, Math.min(5, Number(q.rating) || 5)),
          message: String(q.message || ""),
        })),
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { offline: true, error: "Squad Board unavailable.", reviews: [], total: 0, topQuotes: [] },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  // Honeypot trap for bots (silent success without persisting)
  if (typeof body?.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true, pending: true }, { status: 201 });
  }

  const ip = getClientIp(request);
  const limitCheck = checkRateLimit(`post:${ip}`, {
    max: 3,
    windowMs: 60 * 60 * 1000,
  });

  if (!limitCheck.allowed) {
    const mins = Math.max(1, Math.ceil(limitCheck.retryAfterSeconds / 60));
    return NextResponse.json(
      {
        error: `Rate limit reached (max 3 notes per hour). Try again in ~${mins} min.`,
        code: "RATE_LIMIT",
      },
      { status: 429 }
    );
  }

  const validated = validatePublicReviewInput(body);
  if (!validated.ok) {
    return NextResponse.json(
      { error: validated.error, code: "VALIDATION_ERROR" },
      { status: 400 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { error: "Squad Board is currently offline.", code: "BOARD_OFFLINE" },
      { status: 503 }
    );
  }

  try {
    // Force status = "pending" regardless of any client-provided fields
    await Review.create({
      name: validated.data.name,
      role: validated.data.role,
      rating: validated.data.rating,
      message: validated.data.message,
      avatar: validated.data.avatar,
      status: "pending",
      reactions: { fire: 0, clap: 0, heart: 0 },
      reviewedAt: null,
      ipHash: hashVisitorIp(ip),
    });

    await recordActivity(
      "review_submitted",
      `New note received from ${validated.data.name} (${validated.data.rating}★)`
    );

    return NextResponse.json(
      {
        ok: true,
        pending: true,
        message: "NOTE SENT // AWAITING APPROVAL",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not submit your note right now.", code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}
