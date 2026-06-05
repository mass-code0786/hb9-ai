import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { markPaid } from "@/lib/payments/paymentLinkService";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const paymentLink = await prisma.paymentLink.findUnique({ where: { id } });
    if (!paymentLink) return Response.json({ error: "Payment link not found" }, { status: 404 });

    const session = await getSession();
    if (session?.organizationId && session.organizationId !== paymentLink.organizationId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    await markPaid(paymentLink.id);
    return responseFor(request, { ok: true }, `/pay/mock/${paymentLink.id}?success=1`);
  } catch (error) {
    return errorResponse(error);
  }
}
