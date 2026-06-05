import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const [leads, consentLeads, dndLeads, campaigns, runningCampaigns, completedCalls, interestedLeads, dnd] = await Promise.all([
      prisma.lead.count({ where: { organizationId } }),
      prisma.lead.count({ where: { organizationId, consentGiven: true } }),
      prisma.lead.count({ where: { organizationId, status: "dnd" } }),
      prisma.campaign.count({ where: { organizationId } }),
      prisma.campaign.count({ where: { organizationId, status: "running" } }),
      prisma.callLog.count({ where: { campaign: { organizationId }, status: "completed" } }),
      prisma.lead.count({ where: { organizationId, status: "interested" } }),
      prisma.dndNumber.count({ where: { organizationId } })
    ]);
    return Response.json({
      leads,
      consentLeads,
      dndLeads,
      campaigns,
      runningCampaigns,
      completedCalls,
      interestedLeads,
      dnd,
      conversionPercentage: leads ? Math.round((interestedLeads / leads) * 100) : 0
    });
  } catch (error) {
    return errorResponse(error);
  }
}
