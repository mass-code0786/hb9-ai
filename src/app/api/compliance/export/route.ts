import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const logs = await prisma.auditLog.findMany({ where: { organizationId }, include: { user: true }, orderBy: { createdAt: "desc" } });
    return csvResponse("hb9-ai-compliance-report.csv", toCsv(logs.map((log) => ({
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      user: log.user?.email,
      createdAt: log.createdAt.toISOString(),
      metadata: JSON.stringify(log.metadata || {})
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
