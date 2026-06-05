import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "super_admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const [organizations, users, calls, campaigns, auditLogs] = await Promise.all([
      prisma.organization.count(),
      prisma.user.count(),
      prisma.callLog.count(),
      prisma.campaign.count(),
      prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 })
    ]);
    return Response.json({ organizations, users, calls, campaigns, auditLogs });
  } catch (error) {
    return errorResponse(error);
  }
}
