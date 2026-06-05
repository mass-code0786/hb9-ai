import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const campaign = await prisma.campaign.findFirst({ where: { id, organizationId }, include: { campaignLeads: true, callLogs: true } });
    return Response.json({ campaign });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    await prisma.campaign.delete({ where: { id, organizationId } });
    await auditLog(session, "delete", "Campaign", id);
    return responseFor(request, { ok: true }, "/dashboard/campaigns");
  } catch (error) {
    return errorResponse(error);
  }
}
