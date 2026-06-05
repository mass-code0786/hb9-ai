import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSuperAdmin();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const action = asString(data.action);
    const org = await prisma.organization.update({ where: { id }, data: { isActive: action !== "suspend" } });
    await auditLog(session, action === "suspend" ? "suspend" : "activate", "Organization", id);
    return responseFor(request, { organization: org }, `/admin/organizations/${id}?toast=Organization ${action === "suspend" ? "suspended" : "activated"}`);
  } catch (error) {
    return errorResponse(error);
  }
}
