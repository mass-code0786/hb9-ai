import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  name: z.string().min(1),
  phone: z.string().min(6),
  email: z.string().optional(),
  source: z.string().min(1),
  consentGiven: z.boolean(),
  consentText: z.string().min(4),
  notes: z.string().optional()
});

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const leads = await prisma.lead.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return Response.json({ leads });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const [org, leadCount] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId }, include: { subscriptionPlan: true } }),
      prisma.lead.count({ where: { organizationId } })
    ]);
    if (org?.subscriptionPlan && leadCount >= org.subscriptionPlan.maxLeads) {
      return Response.json({ error: "Lead limit reached for current plan" }, { status: 402 });
    }
    const { data } = await readRequestData(request);
    const input = schema.parse({
      name: asString(data.name),
      phone: asString(data.phone),
      email: asString(data.email) || undefined,
      source: asString(data.source),
      consentGiven: asString(data.consentGiven) === "true",
      consentText: asString(data.consentText),
      notes: asString(data.notes) || undefined
    });
    const lead = await prisma.lead.create({
      data: {
        ...input,
        organizationId,
        consentAt: input.consentGiven ? new Date() : null
      }
    });
    await auditLog(session, "create", "Lead", lead.id);
    return responseFor(request, { lead }, "/dashboard/leads?toast=Lead added", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
