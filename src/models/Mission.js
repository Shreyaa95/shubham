import mongoose from "mongoose";

const MissionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    subtitle: {
      type: String,
      trim: true,
      default: "",
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    tags: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["live", "classified"],
      default: "live",
    },
    liveUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    repoUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 250,
    },
    xp: {
      type: Number,
      default: 500,
      min: 0,
      max: 100000,
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

MissionSchema.index({ order: 1 });

export const Mission =
  mongoose.models.Mission || mongoose.model("Mission", MissionSchema);
