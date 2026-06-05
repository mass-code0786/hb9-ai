import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { auditLog } from "@/lib/audit";
import { responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSuperAdmin();
    const { id } = await params;
    await prisma.organization.update({ where: { id }, data: { totalCallsUsed: 0 } });
    await auditLog(session, "reset_usage", "Organization", id);
    return responseFor(request, { ok: true }, `/admin/organizations/${id}?toast=Usage reset`);
  } catch (error) {
    return errorResponse(error);
  }
}
