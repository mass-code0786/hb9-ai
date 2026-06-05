import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    await prisma.campaign.update({ where: { id, organizationId }, data: { status: "paused" } });
    await auditLog(session, "pause", "Campaign", id);
    return responseFor(request, { ok: true }, `/dashboard/campaigns/${id}?toast=Campaign paused`);
  } catch (error) {
    return errorResponse(error);
  }
}
