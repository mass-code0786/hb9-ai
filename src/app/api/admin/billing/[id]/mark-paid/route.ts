import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { auditLog } from "@/lib/audit";
import { responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSuperAdmin();
    const { id } = await params;
    await prisma.billingInvoice.update({ where: { id }, data: { status: "paid", paidAt: new Date() } });
    await auditLog(session, "mark_paid", "BillingInvoice", id);
    return responseFor(request, { ok: true }, "/admin/billing?toast=Invoice marked paid");
  } catch (error) {
    return errorResponse(error);
  }
}
