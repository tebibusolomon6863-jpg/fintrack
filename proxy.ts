
import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secretKey = process.env.SESSION_SECRET;

const encodedKey = secretKey
  ? new TextEncoder().encode(secretKey)
  : null;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow login and logout endpoints
  if (
    pathname === "/login" ||
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/logout"
  ) {
    return NextResponse.next();
  }

  // Allow Next.js internal files and public assets
  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt"
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get("fintrack_session")?.value;

  let authenticated = false;

  if (token && encodedKey) {
    try {
      await jwtVerify(token, encodedKey);
      authenticated = true;
    } catch {
      authenticated = false;
    }
  }

  // Reject requests without a valid session
  if (!authenticated) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Please log in first." },
        { status: 401 }
      );
    }

    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}
