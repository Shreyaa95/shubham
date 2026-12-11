import { NextResponse } from "next/server";
import { getAdminSessionFromRequest, verifySameOrigin } from "@/lib/auth";

export async function requireAdminApi(request, { checkOrigin = false } = {}) {
  if (checkOrigin && !verifySameOrigin(request)) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Forbidden origin." }, { status: 403 }),
    };
  }

  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "ACCESS DENIED" }, { status: 401 }),
    };
  }

  return { ok: true, session };
}
