import { z } from "zod";
import mongoose from "mongoose";
import {
  BOARD_AVATARS,
  REACTION_KEYS,
  REVIEW_LIMITS,
  containsDisallowedUrl,
  containsProfanity,
} from "@/lib/squadBoardConfig";

const VALID_AVATAR_IDS = new Set(BOARD_AVATARS.map((a) => a.id));

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.isValidObjectId(id);
}

export function escapeRegex(text) {
  return String(text || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isSafeHttpOrRelativeUrl(val) {
  if (!val || val === "#") return true;
  if (val.startsWith("/")) return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export const publicReviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(
      REVIEW_LIMITS.nameMin,
      `Name must be at least ${REVIEW_LIMITS.nameMin} characters.`
    )
    .max(
      REVIEW_LIMITS.nameMax,
      `Name cannot exceed ${REVIEW_LIMITS.nameMax} characters.`
    ),
  role: z
    .string()
    .trim()
    .max(
      REVIEW_LIMITS.roleMax,
      `Role or company cannot exceed ${REVIEW_LIMITS.roleMax} characters.`
    )
    .optional()
    .default(""),
  rating: z.coerce
    .number()
    .int("Rating must be a whole number from 1 to 5.")
    .min(1, "Rating must be at least 1.")
    .max(5, "Rating cannot exceed 5."),
  message: z
    .string()
    .trim()
    .min(
      REVIEW_LIMITS.messageMin,
      `Message must be at least ${REVIEW_LIMITS.messageMin} characters.`
    )
    .max(
      REVIEW_LIMITS.messageMax,
      `Message cannot exceed ${REVIEW_LIMITS.messageMax} characters.`
    ),
  avatar: z
    .string()
    .trim()
    .refine((v) => VALID_AVATAR_IDS.has(v), {
      message: "Please select one of the 8 gamer avatar presets.",
    }),
});

export function validatePublicReviewInput(rawBody) {
  const parsed = publicReviewSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message || "Invalid submission data.",
    };
  }

  const { name, role, rating, message, avatar } = parsed.data;
  if (
    containsDisallowedUrl(name) ||
    containsDisallowedUrl(role) ||
    containsDisallowedUrl(message)
  ) {
    return {
      ok: false,
      error: "Links and URLs are not allowed on the Squad Board.",
    };
  }

  if (
    containsProfanity(name) ||
    containsProfanity(role) ||
    containsProfanity(message)
  ) {
    return {
      ok: false,
      error: "Keep the Squad Board respectful — remove offensive language.",
    };
  }

  return {
    ok: true,
    data: { name, role: role || "", rating, message, avatar },
  };
}

export const reactionSchema = z.object({
  reaction: z.enum(REACTION_KEYS),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required.").max(200),
});

export const adminReviewActionSchema = z.object({
  ids: z
    .array(z.string().trim().refine(isValidObjectId, "Invalid review id"))
    .min(1)
    .max(100),
  action: z.enum(["approve", "reject", "pending"]),
});

export const adminReviewDeleteSchema = z.object({
  ids: z
    .array(z.string().trim().refine(isValidObjectId, "Invalid review id"))
    .min(1)
    .max(100),
});

export const adminMissionSchema = z.object({
  title: z.string().trim().min(2, "Title is required.").max(80),
  subtitle: z.string().trim().max(120).optional().default(""),
  description: z.string().trim().min(5, "Description is required.").max(500),
  tags: z.array(z.string().trim().min(1).max(30)).max(8).optional().default([]),
  status: z.enum(["live", "classified"]).default("live"),
  liveUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpOrRelativeUrl, "Live URL must start with http://, https://, or /")
    .optional()
    .default(""),
  repoUrl: z
    .string()
    .trim()
    .max(300)
    .refine(isSafeHttpOrRelativeUrl, "Repo URL must start with http://, https://, or /")
    .optional()
    .default(""),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpOrRelativeUrl, "Image URL must be valid")
    .optional()
    .default(""),
  imagePublicId: z.string().trim().max(250).optional().default(""),
  xp: z.coerce.number().int().min(0).max(100000).optional().default(500),
  order: z.coerce.number().int().min(0).max(1000).optional(),
  isImport: z.boolean().optional(),
});

export const adminMissionReorderSchema = z.object({
  orderedIds: z
    .array(z.string().trim().refine(isValidObjectId, "Invalid mission id"))
    .min(1)
    .max(50),
});

export const adminSkillSchema = z.object({
  slug: z.string().trim().max(80).optional(),
  name: z.string().trim().min(1, "Skill name is required.").max(60),
  branchId: z.enum(["code", "data-ai", "creative"]).default("code"),
  icon: z.string().trim().max(30).optional().default("code"),
  status: z.enum(["active", "learning", "locked"]).default("active"),
  tier: z.enum(["legendary", "epic", "rare", "common"]).default("rare"),
  progress: z.coerce.number().int().min(0).max(100).optional().default(60),
  levelLabel: z.string().trim().max(60).optional().default(""),
  focus: z.string().trim().max(60).optional().default(""),
  description: z.string().trim().max(220).optional().default(""),
  summary: z.string().trim().max(400).optional().default(""),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(50),
        status: z.enum(["active", "learning", "locked"]).optional().default("active"),
      })
    )
    .max(24)
    .optional()
    .default([]),
  subGroups: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(40),
        items: z
          .array(
            z.object({
              name: z.string().trim().min(1).max(50),
              rarity: z
                .enum(["legendary", "epic", "rare", "common"])
                .optional()
                .default("rare"),
            })
          )
          .max(20),
      })
    )
    .max(8)
    .optional()
    .default([]),
  order: z.coerce.number().int().min(0).max(1000).optional(),
  isImport: z.boolean().optional(),
});

export const adminSkillReorderSchema = z.object({
  orderedIds: z
    .array(z.string().trim().refine(isValidObjectId, "Invalid skill id"))
    .min(1)
    .max(100),
});
