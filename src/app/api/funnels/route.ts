import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { defaultSequenceSteps } from "@/lib/funnels";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  name: z.string().min(2),
  adCreativeId: z.string().optional(),
  landingPage: z.string().min(1),
  aiAgentId: z.string().optional(),
  campaignId: z.string().optional(),
  followUpTemplate: z.string().min(2)
});

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const funnels = await prisma.funnel.findMany({
      where: { organizationId },
      include: { adCreative: true, aiAgent: true, campaign: true, leads: true },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ funnels });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      name: asString(data.name),
      adCreativeId: asString(data.adCreativeId) || undefined,
      landingPage: asString(data.landingPage, "/demo"),
      aiAgentId: asString(data.aiAgentId) || undefined,
      campaignId: asString(data.campaignId) || undefined,
      followUpTemplate: asString(data.followUpTemplate)
    });
    const funnel = await prisma.funnel.create({
      data: {
        organizationId,
        name: input.name,
        adCreativeId: input.adCreativeId,
        landingPage: input.landingPage,
        aiAgentId: input.aiAgentId,
        campaignId: input.campaignId,
        followUpTemplate: input.followUpTemplate,
        sequences: {
          create: {
            organizationId,
            name: "Default WhatsApp sequence",
            steps: defaultSequenceSteps
          }
        }
      }
    });
    await auditLog(session, "create", "Funnel", funnel.id, { safeMode: "ad_publishing_requires_manual_approval" });
    return responseFor(request, { funnel }, "/dashboard/funnels?toast=Funnel created", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
