import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  aiAgentId: z.string().min(1),
  campaignId: z.string().optional(),
  name: z.string().min(1),
  trafficWeight: z.coerce.number().int().min(1).max(100),
  introScript: z.string().min(1),
  objectionHandlingScript: z.string().min(1),
  closingScript: z.string().min(1),
  followUpTemplate: z.string().min(1)
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      aiAgentId: asString(data.aiAgentId),
      campaignId: asString(data.campaignId) || undefined,
      name: asString(data.name),
      trafficWeight: asString(data.trafficWeight),
      introScript: asString(data.introScript),
      objectionHandlingScript: asString(data.objectionHandlingScript),
      closingScript: asString(data.closingScript),
      followUpTemplate: asString(data.followUpTemplate)
    });

    const agent = await prisma.aiAgent.findFirst({ where: { id: input.aiAgentId, organizationId } });
    if (!agent) return Response.json({ error: "AI agent not found" }, { status: 404 });
    if (input.campaignId) {
      const campaign = await prisma.campaign.findFirst({ where: { id: input.campaignId, organizationId } });
      if (!campaign) return Response.json({ error: "Campaign not found" }, { status: 404 });
    }

    const variant = await prisma.aiScriptVariant.create({ data: { ...input, organizationId } });
    await auditLog(session, "create", "AiScriptVariant", variant.id);
    return responseFor(request, { variant }, "/dashboard/scripts?toast=Script variant saved", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
