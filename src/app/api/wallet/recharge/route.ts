import { z } from "zod";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { createWalletRechargePayment } from "@/lib/nowpayments";

const schema = z.object({ amount: z.number().min(10).max(10000) });

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const { amount } = schema.parse({ amount: Number(asString(data.amount)) });
    const payment = await createWalletRechargePayment({ organizationId, amountUsdCents: Math.round(amount * 100), requestUrl: request.url });
    await auditLog(session, "create_wallet_recharge", "PaymentHistory", payment.id, { amount });
    return responseFor(request, { payment }, `/dashboard/payments?paymentId=${payment.id}&toast=Wallet recharge created`, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
