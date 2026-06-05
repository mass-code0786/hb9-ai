import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const audienceId = new URL(request.url).searchParams.get("audienceId") || "";
    const audience = await prisma.retargetAudience.findFirst({
      where: { id: audienceId, organizationId },
      include: { leads: { include: { lead: true } } }
    });
    if (!audience) return Response.json({ error: "Audience not found" }, { status: 404 });

    await prisma.retargetAudience.update({ where: { id: audience.id }, data: { exportedAt: new Date() } });
    await prisma.retargetAudienceLead.updateMany({ where: { audienceId: audience.id }, data: { exported: true, exportedAt: new Date() } });

    return csvResponse(
      "hb9-ai-retarget-audience.csv",
      toCsv(audience.leads.map(({ lead }) => ({ name: lead.name, phone: lead.phone, email: lead.email, source: lead.source, status: lead.status })))
    );
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const leads = await prisma.lead.findMany({
      where: { organizationId, leadTemperature: "cold", status: { in: ["new", "not_interested", "no_answer", "failed"] } },
      take: 500,
      orderBy: { updatedAt: "desc" }
    });
    const audience = await prisma.retargetAudience.create({
      data: {
        organizationId,
        name: `Cold leads retargeting ${new Date().toLocaleDateString("en-US")}`,
        leads: { create: leads.map((lead) => ({ leadId: lead.id })) }
      }
    });
    return responseFor(request, { audience }, "/dashboard/retargeting?toast=Retarget audience created", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
