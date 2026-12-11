import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        "review_submitted",
        "review_approved",
        "review_rejected",
        "review_pending",
        "review_deleted",
        "mission_created",
        "mission_imported",
        "mission_updated",
        "mission_reordered",
        "mission_deleted",
        "skill_created",
        "skill_imported",
        "skill_updated",
        "skill_reordered",
        "skill_deleted",
        "profile_updated",
        "profile_reset",
      ],
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: -1,
    },
  },
  { versionKey: false }
);

ActivitySchema.index({ createdAt: -1 });

export const Activity =
  mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
