import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const assignedToId = asString(data.assignedToId) || null;
    if (assignedToId) {
      const user = await prisma.user.findFirst({ where: { id: assignedToId, organizationId }, select: { id: true } });
      if (!user) return Response.json({ error: "User not found" }, { status: 404 });
    }
    await prisma.followUpTask.update({ where: { id, organizationId }, data: { assignedToId } });
    await auditLog(session, "assign", "FollowUpTask", id, { assignedToId });
    return responseFor(request, { ok: true }, "/dashboard/hot-leads?toast=Task assigned");
  } catch (error) {
    return errorResponse(error);
  }
}
