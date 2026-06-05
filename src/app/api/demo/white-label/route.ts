import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readRequestData, asString } from "@/lib/request";
import { routeLeadToFunnel } from "@/lib/funnels";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  organizationSlug: z.string().min(1),
  name: z.string().min(2),
  phone: z.string().min(6),
  businessType: z.string().min(2),
  consentGiven: z.literal("true")
});

export async function POST(request: Request) {
  try {
    const { data } = await readRequestData(request);
    const input = schema.parse({
      organizationSlug: asString(data.organizationSlug),
      name: asString(data.name),
      phone: asString(data.phone),
      businessType: asString(data.businessType),
      consentGiven: asString(data.consentGiven)
    });
    const org = await prisma.organization.findFirst({ where: { slug: input.organizationSlug, isActive: true } });
    if (!org) return Response.json({ error: "Organization not found" }, { status: 404 });
    const lead = await prisma.lead.upsert({
      where: { organizationId_phone: { organizationId: org.id, phone: input.phone } },
      update: { name: input.name, funnelId: undefined },
      create: {
        organizationId: org.id,
        name: input.name,
        phone: input.phone,
        source: `White-label demo - ${input.businessType}`,
        consentGiven: true,
        consentText: "White-label demo page consent.",
        consentAt: new Date()
      }
    });
    await routeLeadToFunnel(lead.id, org.id, undefined, true);
    return Response.redirect(new URL(`/demo/${input.organizationSlug}?submitted=true`, request.url), 303);
  } catch (error) {
    return errorResponse(error);
  }
}
