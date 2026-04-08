import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "najm-session";

// Routes that don't require authentication
const publicRoutes = [
  "/",
  "/auth/signin",
  "/auth/signup",
];

// API routes that don't require auth (handled by route handlers themselves)
const publicApiRoutes = [
  "/api/auth/signup",
  "/api/auth/signin",
  "/api/auth/session",
];

// Routes only for unauthenticated users (redirect to dashboard if logged in)
const authOnlyRoutes = ["/auth/signin", "/auth/signup"];

function isPublicRoute(pathname: string): boolean {
  return (
    publicRoutes.some((route) => pathname === route) ||
    publicApiRoutes.some((route) => pathname.startsWith(route)) ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  );
}

function isAuthOnlyRoute(pathname: string): boolean {
  return authOnlyRoutes.some((route) => pathname === route);
}

async function verifySession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) return false;

    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = await verifySession(request);

  // Authenticated user trying to access auth pages -> redirect to dashboard
  if (isAuthenticated && isAuthOnlyRoute(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Unauthenticated user trying to access protected route -> redirect to signin
  if (!isAuthenticated && !isPublicRoute(pathname)) {
    const signinUrl = new URL("/auth/signin", request.url);
    signinUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signinUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
