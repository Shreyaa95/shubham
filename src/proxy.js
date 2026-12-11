import { NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  verifySameOrigin,
} from "@/lib/auth";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/api/admin/login",
  "/api/admin/logout",
]);

const MUTATION_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

export async function proxy(request) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    if (pathname.startsWith("/api/") && MUTATION_METHODS.has(request.method)) {
      if (!verifySameOrigin(request)) {
        return NextResponse.json(
          { error: "Forbidden origin." },
          { status: 403 }
        );
      }
    }
    return NextResponse.next();
  }

  const session = await getAdminSessionFromRequest(request);

  if (pathname.startsWith("/api/admin")) {
    if (!session) {
      return NextResponse.json({ error: "ACCESS DENIED" }, { status: 401 });
    }
    if (MUTATION_METHODS.has(request.method) && !verifySameOrigin(request)) {
      return NextResponse.json(
        { error: "Forbidden origin." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
