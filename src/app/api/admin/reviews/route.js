import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { recordActivity } from "@/lib/activityLog";
import { requireAdminApi } from "@/lib/adminGuard";
import { connectToDatabase } from "@/lib/db";
import { normalizeReactions } from "@/lib/squadBoardConfig";
import {
  adminReviewActionSchema,
  adminReviewDeleteSchema,
  escapeRegex,
} from "@/lib/validators";
import { Review } from "@/models/Review";

function serializeAdminReview(doc) {
  return {
    id: String(doc._id),
    name: String(doc.name || ""),
    role: doc.role ? String(doc.role) : "",
    rating: Math.max(1, Math.min(5, Number(doc.rating) || 5)),
    message: String(doc.message || ""),
    avatar: String(doc.avatar || "cyber-visor"),
    status: doc.status || "pending",
    reactions: normalizeReactions(doc.reactions),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
    reviewedAt: doc.reviewedAt ? new Date(doc.reviewedAt).toISOString() : null,
  };
}

export async function GET(request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json(
      { error: "Database not connected.", code: "DB_OFFLINE" },
      { status: 503 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawStatus = searchParams.get("status") || "pending";
  const allowedStatuses = new Set(["pending", "approved", "rejected", "all"]);
  const statusFilter = allowedStatuses.has(rawStatus) ? rawStatus : "pending";
  const q = (searchParams.get("q") || "").trim().slice(0, 80);

  const query = {};
  if (statusFilter !== "all") {
    query.status = statusFilter;
  }
  if (q.length > 0) {
    const safePattern = new RegExp(escapeRegex(q), "i");
    query.$or = [{ name: safePattern }, { message: safePattern }];
  }

  try {
    const [docs, pendingCount, approvedCount, rejectedCount] = await Promise.all([
      Review.find(query)
        .sort({ createdAt: -1 })
        .limit(200)
        .select("-ipHash")
        .lean(),
      Review.countDocuments({ status: "pending" }),
      Review.countDocuments({ status: "approved" }),
      Review.countDocuments({ status: "rejected" }),
    ]);

    return NextResponse.json(
      {
        reviews: docs.map(serializeAdminReview),
        counts: {
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
          total: pendingCount + approvedCount + rejectedCount,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load reviews." },
      { status: 500 }
    );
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

  const parsed = adminReviewActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid action request." },
      { status: 400 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  const nextStatus =
    parsed.data.action === "approve"
      ? "approved"
      : parsed.data.action === "reject"
      ? "rejected"
      : "pending";

  const nextReviewedAt = nextStatus === "pending" ? null : new Date();

  try {
    const result = await Review.updateMany(
      { _id: { $in: parsed.data.ids } },
      { $set: { status: nextStatus, reviewedAt: nextReviewedAt } }
    );

    const count = parsed.data.ids.length;
    const actType =
      nextStatus === "approved"
        ? "review_approved"
        : nextStatus === "rejected"
        ? "review_rejected"
        : "review_pending";
    const actVerb =
      nextStatus === "approved"
        ? "Approved"
        : nextStatus === "rejected"
        ? "Rejected"
        : "Moved to pending";
    await recordActivity(
      actType,
      `${actVerb} ${count} review${count > 1 ? "s" : ""}`
    );

    revalidatePath("/");

    return NextResponse.json(
      {
        ok: true,
        modifiedCount: result.modifiedCount || 0,
        status: nextStatus,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to update reviews." },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const guard = await requireAdminApi(request, { checkOrigin: true });
  if (!guard.ok) return guard.response;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = adminReviewDeleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid delete request." },
      { status: 400 }
    );
  }

  const conn = await connectToDatabase();
  if (!conn) {
    return NextResponse.json({ error: "Database not connected." }, { status: 503 });
  }

  try {
    const result = await Review.deleteMany({ _id: { $in: parsed.data.ids } });
    const count = result.deletedCount || parsed.data.ids.length;
    await recordActivity(
      "review_deleted",
      `Deleted ${count} review${count > 1 ? "s" : ""}`
    );
    revalidatePath("/");

    return NextResponse.json(
      { ok: true, deletedCount: result.deletedCount || 0 },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to delete reviews." },
      { status: 500 }
    );
  }
}
