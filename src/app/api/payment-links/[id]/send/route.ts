import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { sendPaymentLink } from "@/lib/payments/paymentLinkService";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const paymentLink = await prisma.paymentLink.findFirst({ where: { id, organizationId } });
    if (!paymentLink) return Response.json({ error: "Payment link not found" }, { status: 404 });
    await sendPaymentLink(paymentLink.id);
    return responseFor(request, { ok: true }, "/dashboard/payment-links?toast=Payment link sent");
  } catch (error) {
    return errorResponse(error);
  }
}
