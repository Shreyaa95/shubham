import mongoose from "mongoose";

const SiteSettingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 60,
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
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const SiteSetting =
  mongoose.models.SiteSetting ||
  mongoose.model("SiteSetting", SiteSettingSchema);
