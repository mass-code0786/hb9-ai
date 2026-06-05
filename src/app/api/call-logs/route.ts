import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const callLogs = await prisma.callLog.findMany({
      where: { campaign: { organizationId } },
      include: { lead: true, campaign: true },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ callLogs });
  } catch (error) {
    return errorResponse(error);
  }
}
