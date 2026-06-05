import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    if (!["client_admin", "agency_admin", "super_admin"].includes(session.role)) return Response.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await params;
    await prisma.user.update({ where: { id, organizationId }, data: { isActive: false } });
    await auditLog(session, "remove", "User", id);
    return responseFor(request, { ok: true }, "/dashboard/team?toast=Team member removed");
  } catch (error) {
    return errorResponse(error);
  }
}
