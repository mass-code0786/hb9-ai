import { errorResponse } from "@/lib/api";
import { handleNowPaymentsWebhook, verifyNowPaymentsSignature } from "@/lib/nowpayments";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-nowpayments-sig");
    if (!(await verifyNowPaymentsSignature(rawBody, signature))) {
      return Response.json({ error: "Invalid NOWPayments signature" }, { status: 401 });
    }
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const payment = await handleNowPaymentsWebhook(payload);
    return Response.json({ ok: true, paymentId: payment?.id || null });
  } catch (error) {
    return errorResponse(error);
  }
}
