export const REQUIRED_ENV_GROUPS = {
  db: ["MONGODB_URI"],
  cloudinary: [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ],
  auth: ["ADMIN_EMAIL", "JWT_SECRET"],
};

export function hasEnvValue(key) {
  const val = process.env[key];
  return typeof val === "string" && val.trim().length > 0;
}

export function isMongoConfigured() {
  return REQUIRED_ENV_GROUPS.db.every(hasEnvValue);
}

export function isCloudinaryConfigured() {
  return REQUIRED_ENV_GROUPS.cloudinary.every(hasEnvValue);
}

export function isAuthConfigured() {
  const hasPassword =
    hasEnvValue("ADMIN_PASSWORD") || hasEnvValue("ADMIN_PASSWORD_HASH");
  return REQUIRED_ENV_GROUPS.auth.every(hasEnvValue) && hasPassword;
}

export function getMissingEnvKeys() {
  const missing = [
    ...REQUIRED_ENV_GROUPS.db,
    ...REQUIRED_ENV_GROUPS.cloudinary,
    ...REQUIRED_ENV_GROUPS.auth,
  ].filter((key) => !hasEnvValue(key));

  if (!hasEnvValue("ADMIN_PASSWORD") && !hasEnvValue("ADMIN_PASSWORD_HASH")) {
    missing.push("ADMIN_PASSWORD");
  }

  return missing;
}
