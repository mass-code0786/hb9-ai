import { prisma } from "@/lib/prisma";
import { logError } from "@/lib/logger";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return Response.json({ ok: true, service: "zenith-ai", time: new Date().toISOString() });
  } catch (error) {
    logError("health_check", error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
