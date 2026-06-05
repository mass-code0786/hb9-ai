import { requireSuperAdmin } from "@/lib/admin";
import { errorResponse } from "@/lib/api";
import { createRenewalReminders } from "@/lib/nowpayments";

export async function POST() {
  try {
    await requireSuperAdmin();
    await createRenewalReminders();
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
