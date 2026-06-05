import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const campaigns = await prisma.campaign.findMany({ where: { organizationId }, include: { aiAgent: true, campaignLeads: true, callLogs: true }, orderBy: { createdAt: "desc" } });
    return csvResponse("hb9-ai-campaign-compliance-logs.csv", toCsv(campaigns.map((campaign) => ({
      name: campaign.name,
      aiAgent: campaign.aiAgent.name,
      status: campaign.status,
      complianceConfirmed: campaign.complianceConfirmed,
      totalLeads: campaign.campaignLeads.length,
      queuedCount: campaign.queuedCount,
      completedCount: campaign.completedCount,
      startedAt: campaign.startedAt?.toISOString(),
      createdAt: campaign.createdAt.toISOString()
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
