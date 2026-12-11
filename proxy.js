import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";

const PUBLIC_ADMIN_PATHS = new Set(["/admin/login"]);
const PUBLIC_MUTATION_API_PATHS = new Set([
  "/api/auth/login",
  "/api/auth/logout",
  "/api/sync/run",
  "/api/identity",
  "/api/help-requests",
]);

/**
 * Next.js 16 proxy: forwards `x-pathname` to Server Components and guards
 * `/admin/*` pages and non-GET `/api/*` routes.
 * @param {import("next/server").NextRequest} request
 */
export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const isProtectedAdminPage =
    pathname.startsWith("/admin") && !PUBLIC_ADMIN_PATHS.has(pathname);

  const isProtectedApiMutation =
    pathname.startsWith("/api/") &&
    method !== "GET" &&
    method !== "HEAD" &&
    method !== "OPTIONS" &&
    !PUBLIC_MUTATION_API_PATHS.has(pathname);

  if (!isProtectedAdminPage && !isProtectedApiMutation) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const valid = await verifyAdminToken(token);

  if (valid) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  if (isProtectedApiMutation) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/admin/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon|favicon.ico).*)"],
};
