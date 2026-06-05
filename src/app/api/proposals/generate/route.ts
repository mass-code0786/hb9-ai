import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { createAndSendProposal } from "@/lib/proposals/proposalService";

const schema = z.object({
  leadId: z.string().min(1),
  campaignId: z.string().min(1),
  callLogId: z.string().optional()
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      leadId: asString(data.leadId),
      campaignId: asString(data.campaignId),
      callLogId: asString(data.callLogId) || undefined
    });
    const [lead, campaign] = await Promise.all([
      prisma.lead.findFirst({ where: { id: input.leadId, organizationId } }),
      prisma.campaign.findFirst({ where: { id: input.campaignId, organizationId }, include: { aiAgent: true, organization: true } })
    ]);
    if (!lead) return Response.json({ error: "Lead not found" }, { status: 404 });
    if (!campaign) return Response.json({ error: "Campaign not found" }, { status: 404 });
    const proposal = await createAndSendProposal({ lead, campaign, aiAgent: campaign.aiAgent, callLogId: input.callLogId });
    return responseFor(request, { proposal }, "/dashboard/proposals?toast=Proposal generated and sent", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
