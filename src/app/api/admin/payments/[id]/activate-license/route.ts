import { requireSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse, httpError } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { activateSubscriptionFromPayment } from "@/lib/nowpayments";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSession();
    if (session.role !== "super_admin") throw httpError("Forbidden", 403);
    const { id } = await params;
    await activateSubscriptionFromPayment(id);
    await auditLog(session, "activate_license", "PaymentHistory", id);
    return responseFor(request, { ok: true }, "/admin/payments?toast=License activated");
  } catch (error) {
    return errorResponse(error);
  }
}
