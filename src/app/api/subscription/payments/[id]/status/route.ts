import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { syncNowPaymentsStatus } from "@/lib/nowpayments";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const payment = await prisma.paymentHistory.findFirst({ where: { id, organizationId } });
    if (!payment) return Response.json({ error: "Payment not found" }, { status: 404 });
    const updated = await syncNowPaymentsStatus(payment.id);
    return responseFor(request, { payment: updated }, `/dashboard/payments?paymentId=${id}&toast=Payment status refreshed`);
  } catch (error) {
    return errorResponse(error);
  }
}
