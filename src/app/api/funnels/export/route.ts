import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const funnels = await prisma.funnel.findMany({
      where: { organizationId },
      include: { adCreative: true, aiAgent: true, campaign: true, leads: true },
      orderBy: { createdAt: "desc" }
    });
    return csvResponse("hb9-ai-funnels.csv", toCsv(funnels.map((funnel) => ({
      name: funnel.name,
      adCreative: funnel.adCreative?.headline,
      landingPage: funnel.landingPage,
      aiAgent: funnel.aiAgent?.name,
      campaign: funnel.campaign?.name,
      visits: funnel.visits,
      leads: funnel.leads.length,
      requiresAdApproval: funnel.requiresAdApproval,
      createdAt: funnel.createdAt.toISOString()
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
