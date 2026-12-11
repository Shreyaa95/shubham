import mongoose from "mongoose";

const ReviewSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    role: {
      type: String,
      trim: true,
      default: "",
      maxlength: 50,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 280,
    },
    avatar: {
      type: String,
      required: true,
      trim: true,
      default: "cyber-visor",
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    reactions: {
      fire: { type: Number, default: 0, min: 0 },
      clap: { type: Number, default: 0, min: 0 },
      heart: { type: Number, default: 0, min: 0 },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    ipHash: {
      type: String,
      default: "",
      select: false,
    },
  },
  { versionKey: false }
);

ReviewSchema.index({ status: 1, createdAt: -1 });

export const Review =
  mongoose.models.Review || mongoose.model("Review", ReviewSchema);
