import { z } from "zod";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { createSubscriptionPayment } from "@/lib/nowpayments";
import { normalizeProviderMode } from "@/lib/plans";

const schema = z.object({
  plan: z.string().min(2),
  providerMode: z.string().optional()
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({ plan: asString(data.plan), providerMode: asString(data.providerMode) });
    const providerMode = normalizeProviderMode(input.providerMode);
    const payment = await createSubscriptionPayment({
      organizationId,
      planType: input.plan,
      providerMode,
      requestUrl: request.url
    });
    await auditLog(session, "create_nowpayments_subscription_payment", "PaymentHistory", payment.id, {
      planType: payment.planType,
      providerMode,
      orderId: payment.orderId
    });
    return responseFor(request, { payment }, `/dashboard/payments?paymentId=${payment.id}&toast=USDT BEP20 payment created`, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
