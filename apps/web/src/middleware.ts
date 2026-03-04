import { auth } from "@/lib/auth";

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // SEC-005: protect /dashboard/* and /api/* (except public auth/stripe endpoints)

  // Public API paths — no auth required
  const isPublicApiPath =
    pathname.startsWith("/api/auth/") ||
    pathname === "/api/stripe/webhook";

  if (pathname.startsWith("/dashboard") && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    return Response.redirect(loginUrl);
  }

  if (pathname.startsWith("/api/") && !isPublicApiPath) {
    // Allow if session-authenticated
    if (req.auth) return;

    // Allow if API key (Bearer token) is present — handler validates the key
    const authHeader = req.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) return;

    return Response.json(
      { status: "fail", message: "Unauthorized" },
      { status: 401 }
    );
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/api/:path*"],
};
