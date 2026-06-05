import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const leads = await prisma.lead.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return csvResponse("hb9-ai-consent-proof.csv", toCsv(leads.map((lead) => ({
      name: lead.name,
      phone: lead.phone,
      consentGiven: lead.consentGiven,
      consentText: lead.consentText,
      consentAt: lead.consentAt?.toISOString(),
      source: lead.source
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
