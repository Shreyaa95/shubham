import mongoose from "mongoose";

const SkillSubItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    status: {
      type: String,
      enum: ["active", "learning", "locked"],
      default: "active",
    },
  },
  { _id: false }
);

const LoadoutGroupSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 40 },
    items: [
      {
        name: { type: String, required: true, trim: true, maxlength: 50 },
        rarity: {
          type: String,
          enum: ["legendary", "epic", "rare", "common"],
          default: "rare",
        },
      },
    ],
  },
  { _id: false }
);

const SkillSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, trim: true, maxlength: 80 },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    branchId: {
      type: String,
      enum: ["code", "data-ai", "creative"],
      default: "code",
    },
    branchTitle: { type: String, trim: true, default: "CODE", maxlength: 40 },
    branchAccent: {
      type: String,
      enum: ["cyan", "blue", "violet"],
      default: "cyan",
    },
    branchOrder: { type: Number, default: 1 },
    icon: { type: String, trim: true, default: "code", maxlength: 30 },
    status: {
      type: String,
      enum: ["active", "learning", "locked"],
      default: "active",
    },
    tier: {
      type: String,
      enum: ["legendary", "epic", "rare", "common"],
      default: "rare",
    },
    progress: { type: Number, default: 60, min: 0, max: 100 },
    levelLabel: { type: String, trim: true, default: "", maxlength: 60 },
    focus: { type: String, trim: true, default: "", maxlength: 60 },
    description: { type: String, trim: true, default: "", maxlength: 220 },
    summary: { type: String, trim: true, default: "", maxlength: 400 },
    items: { type: [SkillSubItemSchema], default: [] },
    subGroups: { type: [LoadoutGroupSchema], default: [] },
    order: { type: Number, default: 0, index: true },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

SkillSchema.index({ branchOrder: 1, order: 1 });

export const Skill =
  mongoose.models.Skill || mongoose.model("Skill", SkillSchema);
