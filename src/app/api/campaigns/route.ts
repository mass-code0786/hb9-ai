import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, asStringArray, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  name: z.string().min(1),
  aiAgentId: z.string().min(1),
  dailyCallLimit: z.coerce.number().int().positive(),
  callWindowStart: z.string().min(1),
  callWindowEnd: z.string().min(1),
  timezone: z.string().min(1),
  complianceConfirmed: z.boolean(),
  leadIds: z.array(z.string()).default([])
});

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const campaigns = await prisma.campaign.findMany({ where: { organizationId }, include: { aiAgent: true, campaignLeads: true } });
    return Response.json({ campaigns });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const [org, campaignCount] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId }, include: { subscriptionPlan: true } }),
      prisma.campaign.count({ where: { organizationId } })
    ]);
    if (org?.subscriptionPlan && campaignCount >= org.subscriptionPlan.maxCampaigns) {
      return Response.json({ error: "Campaign limit reached for current plan" }, { status: 402 });
    }
    const { data } = await readRequestData(request);
    const input = schema.parse({
      name: asString(data.name),
      aiAgentId: asString(data.aiAgentId),
      dailyCallLimit: asString(data.dailyCallLimit, "25"),
      callWindowStart: asString(data.callWindowStart, "09:00"),
      callWindowEnd: asString(data.callWindowEnd, "18:00"),
      timezone: asString(data.timezone, "Asia/Kolkata"),
      complianceConfirmed: asString(data.complianceConfirmed) === "true",
      leadIds: asStringArray(data.leadIds)
    });
    if (!input.complianceConfirmed) {
      return Response.json({ error: "Compliance confirmation is required" }, { status: 400 });
    }
    const uniqueLeadIds = [...new Set(input.leadIds)];
    const allowedLeads = await prisma.lead.findMany({
      where: { organizationId, id: { in: uniqueLeadIds }, consentGiven: true, status: { notIn: ["dnd", "converted"] } },
      select: { id: true }
    });
    const campaign = await prisma.campaign.create({
      data: {
        organizationId,
        name: input.name,
        aiAgentId: input.aiAgentId,
        dailyCallLimit: input.dailyCallLimit,
        callWindowStart: input.callWindowStart,
        callWindowEnd: input.callWindowEnd,
        timezone: input.timezone,
        complianceConfirmed: input.complianceConfirmed,
        totalLeads: uniqueLeadIds.length,
        campaignLeads: { create: allowedLeads.map((lead) => ({ leadId: lead.id })) }
      }
    });
    await auditLog(session, "create", "Campaign", campaign.id, { leadCount: allowedLeads.length, duplicateSkipped: input.leadIds.length - uniqueLeadIds.length });
    return responseFor(request, { campaign }, `/dashboard/campaigns/${campaign.id}?toast=Campaign created`, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
