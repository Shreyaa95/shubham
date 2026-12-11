import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import {
  buildAdminCookieOptions,
  signAdminToken,
  verifySameOrigin,
} from "@/lib/auth";
import { hasEnvValue, isAuthConfigured } from "@/lib/env";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { adminLoginSchema } from "@/lib/validators";

function timingSafeTextMatch(a, b) {
  const digestA = crypto.createHash("sha256").update(String(a)).digest();
  const digestB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export async function POST(request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limitCheck = checkRateLimit(`admin-login:${ip}`, {
    max: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!limitCheck.allowed) {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 429 });
  }

  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Admin environment variables are not configured." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 401 });
  }

  const expectedEmail = process.env.ADMIN_EMAIL.trim().toLowerCase();
  const submittedEmail = parsed.data.email.trim().toLowerCase();
  const emailMatches = timingSafeTextMatch(submittedEmail, expectedEmail);

  let passwordMatches = false;
  if (hasEnvValue("ADMIN_PASSWORD")) {
    passwordMatches = timingSafeTextMatch(
      parsed.data.password,
      process.env.ADMIN_PASSWORD.trim()
    );
  } else if (hasEnvValue("ADMIN_PASSWORD_HASH")) {
    try {
      passwordMatches = await bcrypt.compare(
        parsed.data.password,
        process.env.ADMIN_PASSWORD_HASH.trim()
      );
    } catch {
      passwordMatches = false;
    }
  }

  if (!emailMatches || !passwordMatches) {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 401 });
  }

  try {
    const token = await signAdminToken(expectedEmail);
    const response = NextResponse.json({ ok: true }, { status: 200 });
    response.cookies.set({
      ...buildAdminCookieOptions(request),
      value: token,
    });
    return response;
  } catch {
    return NextResponse.json({ error: "ACCESS DENIED" }, { status: 500 });
  }
}
