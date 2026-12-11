import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminGuard";
import { pingCloudinary } from "@/lib/cloudinary";
import { connectToDatabase } from "@/lib/db";
import {
  getMissingEnvKeys,
  hasEnvValue,
  isAuthConfigured,
  isCloudinaryConfigured,
  isMongoConfigured,
} from "@/lib/env";
import { Activity } from "@/models/Activity";
import { Mission } from "@/models/Mission";
import { Review } from "@/models/Review";
import { Skill } from "@/models/Skill";

const ENV_VAR_NAMES = [
  "MONGODB_URI",
  "MONGODB_DB",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "JWT_SECRET",
];

export async function GET(request) {
  const guard = await requireAdminApi(request);
  if (!guard.ok) return guard.response;

  const dbConfigured = isMongoConfigured();
  const cloudinaryConfigured = isCloudinaryConfigured();
  const authConfigured = isAuthConfigured();

  const [conn, cloudinaryConnected] = await Promise.all([
    connectToDatabase(),
    pingCloudinary(),
  ]);

  const dbConnected = Boolean(conn);
  let reviewsCounts = { pending: 0, approved: 0, rejected: 0, total: 0 };
  let missionsCount = 0;
  let skillsCount = 0;
  let activityCount = 0;
  let lastReviewAt = null;
  let recentActivity = [];

  if (dbConnected) {
    try {
      const [
        pending,
        approved,
        rejected,
        mCount,
        sCount,
        aCount,
        latestReview,
        activityDocs,
      ] = await Promise.all([
        Review.countDocuments({ status: "pending" }),
        Review.countDocuments({ status: "approved" }),
        Review.countDocuments({ status: "rejected" }),
        Mission.countDocuments({}),
        Skill.countDocuments({}),
        Activity.countDocuments({}),
        Review.findOne({}).sort({ createdAt: -1 }).select("createdAt").lean(),
        Activity.find({}).sort({ createdAt: -1 }).limit(5).lean(),
      ]);

      reviewsCounts = {
        pending,
        approved,
        rejected,
        total: pending + approved + rejected,
      };
      missionsCount = mCount;
      skillsCount = sCount;
      activityCount = aCount;
      lastReviewAt = latestReview?.createdAt
        ? new Date(latestReview.createdAt).toISOString()
        : null;
      recentActivity = activityDocs.map((doc) => ({
        id: String(doc._id),
        type: String(doc.type || ""),
        text: String(doc.text || ""),
        createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
      }));
    } catch {
      // Keep fallback stats on transient read failure
    }
  }

  const envStatus = ENV_VAR_NAMES.map((key) => ({
    key,
    present:
      key === "ADMIN_PASSWORD"
        ? hasEnvValue("ADMIN_PASSWORD") || hasEnvValue("ADMIN_PASSWORD_HASH")
        : hasEnvValue(key),
  }));

  return NextResponse.json(
    {
      dbConfigured,
      dbConnected,
      cloudinaryConfigured,
      cloudinaryConnected,
      authConfigured,
      missingEnvKeys: getMissingEnvKeys(),
      envStatus,
      reviewsCounts,
      missionsCount,
      skillsCount,
      activityCount,
      lastReviewAt,
      recentActivity,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
