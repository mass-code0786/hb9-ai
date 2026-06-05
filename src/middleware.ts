import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { rateLimit } from "@/lib/security/rate-limit";
import type { Permission } from "@/lib/permissions";
import { hasPermission } from "@/lib/permissions";

const cookieName = "zenith_session";

const apiPermissions: Array<{ pattern: RegExp; methods?: string[]; permission: Permission }> = [
  { pattern: /^\/api\/leads(?:\/.*)?$/, methods: ["GET"], permission: "leads.view" },
  { pattern: /^\/api\/leads(?:\/.*)?$/, methods: ["POST"], permission: "leads.create" },
  { pattern: /^\/api\/leads\/[^/]+$/, methods: ["DELETE"], permission: "leads.delete" },
  { pattern: /^\/api\/leads\/[^/]+\/timeline$/, methods: ["GET"], permission: "leads.view" },
  { pattern: /^\/api\/campaigns(?:\/.*)?$/, methods: ["GET"], permission: "campaigns.view" },
  { pattern: /^\/api\/campaigns$/, methods: ["POST"], permission: "campaigns.create" },
  { pattern: /^\/api\/campaigns\/[^/]+\/start$/, methods: ["POST"], permission: "campaigns.start" },
  { pattern: /^\/api\/campaigns\/[^/]+\/pause$/, methods: ["POST"], permission: "campaigns.pause" },
  { pattern: /^\/api\/call-logs(?:\/.*)?$/, methods: ["GET"], permission: "calls.view" },
  { pattern: /^\/api\/inbox\/threads(?:\/.*)?$/, methods: ["GET"], permission: "inbox.view" },
  { pattern: /^\/api\/inbox\/threads\/[^/]+\/reply$/, methods: ["POST"], permission: "inbox.reply" },
  { pattern: /^\/api\/inbox\/threads\/[^/]+\/assign$/, methods: ["POST"], permission: "inbox.assign" },
  { pattern: /^\/api\/payment-links(?:\/.*)?$/, methods: ["GET"], permission: "payments.view" },
  { pattern: /^\/api\/payment-links(?:\/.*)?$/, methods: ["POST"], permission: "payments.create" },
  { pattern: /^\/api\/proposals(?:\/.*)?$/, methods: ["GET"], permission: "proposals.view" },
  { pattern: /^\/api\/proposals(?:\/.*)?$/, methods: ["POST"], permission: "proposals.create" },
  { pattern: /^\/api\/settings\/providers$/, methods: ["GET"], permission: "settings.view" },
  { pattern: /^\/api\/settings\/providers$/, methods: ["POST"], permission: "settings.edit" },
  { pattern: /^\/api\/billing(?:\/.*)?$/, methods: ["GET", "POST"], permission: "billing.view" },
  { pattern: /^\/api\/team(?:\/.*)?$/, methods: ["POST", "DELETE"], permission: "team.manage" }
];

const publicApi = /^\/api\/(auth|health|chat-widget|public-booking|voice\/twiml|nowpayments\/webhook)/;

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/dashboard")) {
    const session = await getMiddlewareSession(request);
    if (session?.role === "super_admin" && !session.organizationId) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      url.searchParams.set("error", "Select an organization to view this dashboard.");
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  if (!request.nextUrl.pathname.startsWith("/api/")) return NextResponse.next();
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const result = rateLimit(`${ip}:${request.nextUrl.pathname}`, 120, 60_000);
  if (!result.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(result.retryAfter || 60) } });
  }
  if (!publicApi.test(request.nextUrl.pathname)) {
    const required = apiPermissions.find((rule) => rule.pattern.test(request.nextUrl.pathname) && (!rule.methods || rule.methods.includes(request.method)))?.permission;
    if (required) {
      const session = await getMiddlewareSession(request);
      if (!hasPermission(session, required)) {
        return NextResponse.json({ error: "You don't have permission", permission: required }, { status: 403 });
      }
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*", "/dashboard/:path*"]
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "development-only-zenith-ai-secret";
  return new TextEncoder().encode(secret);
}

async function getMiddlewareSession(request: NextRequest) {
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return null;
  try {
    const verified = await jwtVerify(token, getJwtSecret());
    return verified.payload as { role: string; organizationId?: string | null };
  } catch {
    return null;
  }
}
