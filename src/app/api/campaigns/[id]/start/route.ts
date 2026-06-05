import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { enqueueCampaign } from "@/lib/call-queue";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const campaign = await prisma.campaign.findFirst({ where: { id, organizationId } });
    if (!campaign) return Response.json({ error: "Campaign not found" }, { status: 404 });
    if (!campaign.complianceConfirmed) return Response.json({ error: "Compliance confirmation is required" }, { status: 400 });
    const summary = await enqueueCampaign(id);
    await auditLog(session, "start", "Campaign", id, summary);
    return responseFor(request, { summary }, `/dashboard/campaigns/${id}?toast=Campaign started`);
  } catch (error) {
    if (error instanceof Error && error.message === "Usage limit reached") {
      return Response.redirect(new URL("/dashboard?limit=reached", request.url), 303);
    }
    return errorResponse(error);
  }
}
