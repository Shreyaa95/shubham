export const BOARD_AVATARS = [
  { id: "cyber-visor", label: "Neon Visor", accent: "#00f0ff" },
  { id: "stealth-hood", label: "Shadow Hood", accent: "#8b5cf6" },
  { id: "arcade-crown", label: "Ace Crown", accent: "#ffd54a" },
  { id: "cyber-lynx", label: "Cyber Lynx", accent: "#ff2e93" },
  { id: "mecha-unit", label: "Mecha Unit", accent: "#19f5b0" },
  { id: "recon-optic", label: "Recon Optic", accent: "#38bdf8" },
  { id: "phantom-mask", label: "Phantom", accent: "#a78bfa" },
  { id: "apex-crest", label: "Apex Crest", accent: "#00f0ff" },
];

export const RATING_RANKS = {
  1: "BRONZE",
  2: "SILVER",
  3: "GOLD",
  4: "PLATINUM",
  5: "LEGEND",
};

export const REACTION_KEYS = ["fire", "clap", "heart"];

export const REVIEW_LIMITS = {
  nameMin: 2,
  nameMax: 40,
  roleMax: 50,
  messageMin: 3,
  messageMax: 280,
};

const URL_PATTERN =
  /(https?:\/\/|www\.|[a-z0-9-]+\.(com|net|org|io|dev|app|ai|gg|co|in|xyz|me|tk|ly|info|biz)(\/|\b))/i;

const PROFANITY_PATTERN =
  /\b(fuck|shit|bitch|asshole|cunt|dick|slut|whore|bastard|nigger|faggot|retard)\b/i;

export function containsDisallowedUrl(value) {
  if (typeof value !== "string") return false;
  return URL_PATTERN.test(value);
}

export function containsProfanity(value) {
  if (typeof value !== "string") return false;
  return PROFANITY_PATTERN.test(value);
}

export function normalizeReactions(raw) {
  const safe = raw && typeof raw === "object" ? raw : {};
  return {
    fire: Math.max(0, Number(safe.fire) || 0),
    clap: Math.max(0, Number(safe.clap) || 0),
    heart: Math.max(0, Number(safe.heart) || 0),
  };
}

export function validateReviewPayload(body) {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const role = typeof body.role === "string" ? body.role.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const avatar = typeof body.avatar === "string" ? body.avatar.trim() : "";
  const rating = Number(body.rating);

  if (name.length < REVIEW_LIMITS.nameMin || name.length > REVIEW_LIMITS.nameMax) {
    return {
      ok: false,
      error: `Name must be between ${REVIEW_LIMITS.nameMin} and ${REVIEW_LIMITS.nameMax} characters.`,
    };
  }

  if (role.length > REVIEW_LIMITS.roleMax) {
    return {
      ok: false,
      error: `Role or company cannot exceed ${REVIEW_LIMITS.roleMax} characters.`,
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Rating must be a whole number from 1 to 5." };
  }

  if (
    message.length < REVIEW_LIMITS.messageMin ||
    message.length > REVIEW_LIMITS.messageMax
  ) {
    return {
      ok: false,
      error: `Message must be between ${REVIEW_LIMITS.messageMin} and ${REVIEW_LIMITS.messageMax} characters.`,
    };
  }

  const validAvatars = new Set(BOARD_AVATARS.map((item) => item.id));
  if (!validAvatars.has(avatar)) {
    return { ok: false, error: "Please select one of the 8 gamer avatar presets." };
  }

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
    data: {
      name,
      role: role || null,
      rating,
      message,
      avatar,
    },
  };
}
