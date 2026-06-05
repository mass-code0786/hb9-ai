import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const leads = await prisma.lead.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return csvResponse(
      "hb9-ai-leads.csv",
      toCsv(leads.map((lead) => ({
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        source: lead.source,
        consentGiven: lead.consentGiven,
        consentText: lead.consentText,
        status: lead.status,
        notes: lead.notes
      })))
    );
  } catch (error) {
    return errorResponse(error);
  }
}
