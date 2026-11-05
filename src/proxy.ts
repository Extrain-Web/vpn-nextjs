import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "nexvpn_session";

/**
 * Fast, optimistic gate for the private areas: visitors without a session cookie are sent
 * to the login page. Real authorization (valid session, admin role) is enforced by every
 * API route on the server and by the dashboard/admin layouts.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(request.nextUrl.pathname)}`;
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*"],
};
