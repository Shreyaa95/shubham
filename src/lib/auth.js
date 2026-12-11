import crypto from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { isAuthConfigured } from "@/lib/env";

export const ADMIN_COOKIE_NAME = "shubham_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getJwtSecretBytes() {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) return null;
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(email) {
  const key = getJwtSecretBytes();
  if (!key) throw new Error("JWT_SECRET missing");

  return new SignJWT({ sub: email, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ADMIN_SESSION_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAdminToken(token) {
  if (!token || typeof token !== "string") return null;
  const key = getJwtSecretBytes();
  if (!key) return null;

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    if (payload?.role !== "admin" || typeof payload?.sub !== "string") {
      return null;
    }
    return { email: payload.sub };
  } catch {
    return null;
  }
}

export function buildAdminCookieOptions(request) {
  const isHttps =
    request?.nextUrl?.protocol === "https:" ||
    request?.headers?.get("x-forwarded-proto") === "https";

  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    secure: Boolean(isHttps),
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

export async function getAdminSessionFromRequest(request) {
  if (!isAuthConfigured()) return null;
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

export async function getAdminSessionFromServerCookies() {
  if (!isAuthConfigured()) return null;
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminToken(token);
}

/**
 * Verifies the Origin (or Referer fallback) matches the current host
 * on state-changing admin requests to prevent CSRF.
 */
export function verifySameOrigin(request) {
  const expectedHost =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  if (!expectedHost) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      return originHost === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      const refHost = new URL(referer).host;
      return refHost === expectedHost;
    } catch {
      return false;
    }
  }

  return false;
}

export function hashVisitorIp(ip) {
  const salt =
    process.env.JWT_SECRET?.trim() || "portfolio-default-rate-limit-salt";
  return crypto
    .createHmac("sha256", salt)
    .update(String(ip || "unknown"))
    .digest("hex");
}
