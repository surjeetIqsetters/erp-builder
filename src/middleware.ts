/**
 * ============================================
 * SECURITY PROXY (EDGE SAFE)
 * ============================================
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// ============================================
// Constants
// ============================================

const CSRF_TOKEN_HEADER = "x-csrf-token";
const CSRF_TOKEN_COOKIE = "csrf-token";
const CSRF_METHODS = ["POST", "PUT", "DELETE", "PATCH"];

// In-memory rate limit (dev only)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// ============================================
// CSRF (EDGE SAFE)
// ============================================

function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function verifyCSRFToken(token: string, cookieToken: string): boolean {
  if (!token || !cookieToken) return false;
  if (token.length !== cookieToken.length) return false;

  let result = 0;
  for (let i = 0; i < token.length; i++) {
    result |= token.charCodeAt(i) ^ cookieToken.charCodeAt(i);
  }

  return result === 0;
}

function shouldSkipCSRF(request: NextRequest): boolean {
  const { pathname } = request.nextUrl;

  const skipPaths = [
    "/api/auth/",
    "/api/webhooks/",
    "/api/health",
    "/api/docs",
    "/_next/static",
    "/_next/image",
    "/favicon.ico",
    "/robots.txt",
    "/sitemap.xml",
  ];

  return skipPaths.some((path) => pathname.startsWith(path));
}

function isAllowedOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const allowedOrigins = process.env.CORS_ORIGIN?.split(",") || [];

  if (!origin) return true;

  try {
    const url = new URL(origin);

    if (url.host === host) return true;
    if (allowedOrigins.includes(origin)) return true;

    if (process.env.NODE_ENV !== "production") {
      if (origin.includes("localhost") || origin.includes("127.0.0.1")) {
        return true;
      }
    }
  } catch {
    return false;
  }

  return false;
}

// ============================================
// RATE LIMIT
// ============================================

const RATE_LIMITS = {
  api: { windowMs: 60 * 1000, maxRequests: 100 },
  auth: { windowMs: 60 * 1000, maxRequests: 10 },
  upload: { windowMs: 60 * 1000, maxRequests: 20 },
};

function checkRateLimit(ip: string, type: keyof typeof RATE_LIMITS = "api") {
  const config = RATE_LIMITS[type];
  const key = `${ip}:${type}`;
  const now = Date.now();

  let entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetTime) {
    entry = { count: 0, resetTime: now + config.windowMs };
    rateLimitMap.set(key, entry);
  }

  entry.count++;

  return {
    allowed: entry.count <= config.maxRequests,
    remaining: Math.max(0, config.maxRequests - entry.count),
    resetTime: entry.resetTime,
  };
}

// ============================================
// BOT DETECTION
// ============================================

const BOT_PATTERNS = [
  /bot/i,
  /crawler/i,
  /spider/i,
  /scraper/i,
  /curl/i,
  /wget/i,
  /python/i,
  /java/i,
  /go-http-client/i,
  /axios/i,
  /node-fetch/i,
  /headless/i,
];

function isSuspiciousUserAgent(ua: string): boolean {
  return BOT_PATTERNS.some((p) => p.test(ua));
}

// ============================================
// MIDDLEWARE (PROXY)
// ============================================

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const ip =
    request.ip ||
    request.headers.get("x-forwarded-for") ||
    "unknown";

  const userAgent = request.headers.get("user-agent") || "";

  let response = NextResponse.next();

  // ========================================
  // 1. Bot Detection
  // ========================================
  if (isSuspiciousUserAgent(userAgent) && pathname.startsWith("/api/")) {
    console.warn(`🤖 Suspicious UA: ${userAgent} | IP: ${ip}`);
  }

  // ========================================
  // 2. CSRF + Origin
  // ========================================
  if (CSRF_METHODS.includes(request.method) && !shouldSkipCSRF(request)) {
    if (!isAllowedOrigin(request)) {
      return NextResponse.json(
        { error: "Forbidden: Invalid origin" },
        { status: 403 }
      );
    }

    const csrfToken = request.headers.get(CSRF_TOKEN_HEADER);
    const csrfCookie = request.cookies.get(CSRF_TOKEN_COOKIE)?.value;

    if (csrfToken && csrfCookie) {
      if (!verifyCSRFToken(csrfToken, csrfCookie)) {
        return NextResponse.json(
          { error: "Forbidden: Invalid CSRF token" },
          { status: 403 }
        );
      }
    }
  }

  // ========================================
  // 3. Rate Limit
  // ========================================
  if (pathname.startsWith("/api/")) {
    let type: keyof typeof RATE_LIMITS = "api";

    if (pathname.includes("/auth/")) type = "auth";
    if (pathname.includes("/upload")) type = "upload";

    const rl = checkRateLimit(ip, type);

    response.headers.set(
      "X-RateLimit-Limit",
      RATE_LIMITS[type].maxRequests.toString()
    );
    response.headers.set(
      "X-RateLimit-Remaining",
      rl.remaining.toString()
    );
    response.headers.set(
      "X-RateLimit-Reset",
      Math.ceil(rl.resetTime / 1000).toString()
    );

    if (!rl.allowed) {
      return NextResponse.json(
        {
          error: "Too Many Requests",
          retryAfter: Math.ceil((rl.resetTime - Date.now()) / 1000),
        },
        {
          status: 429,
          headers: {
            "Retry-After": Math.ceil(
              (rl.resetTime - Date.now()) / 1000
            ).toString(),
          },
        }
      );
    }
  }

  // ========================================
  // 4. CSRF Cookie Generation
  // ========================================
  if (request.method === "GET" && !pathname.startsWith("/api/")) {
    const existing = request.cookies.get(CSRF_TOKEN_COOKIE)?.value;

    if (!existing) {
      const token = generateCSRFToken();

      response.cookies.set(CSRF_TOKEN_COOKIE, token, {
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
        maxAge: 86400,
      });
    }
  }

  // ========================================
  // 5. Security Headers
  // ========================================
  response.headers.delete("X-Powered-By");
  response.headers.delete("Server");

  const requestId = crypto.randomUUID();
  response.headers.set("X-Request-ID", requestId);

  // ========================================
  // 6. Input Validation
  // ========================================
  const params = request.nextUrl.searchParams;

  for (const [key, value] of params.entries()) {
    const sqlPattern =
      /('|"|;|--|\/\*|\*\/|union|select|insert|delete|drop|alter|exec)/i;

    const xssPattern =
      /(<script|javascript:|on\w+=|<iframe|<object)/i;

    if (sqlPattern.test(value) || xssPattern.test(value)) {
      return NextResponse.json(
        { error: "Bad Request: Invalid input" },
        { status: 400 }
      );
    }
  }

  return response;
}

// ============================================
// CONFIG
// ============================================

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|public/).*)"],
};