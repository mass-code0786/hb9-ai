import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { ensurePerformanceNotifications } from "@/lib/notifications";

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    await ensurePerformanceNotifications(organizationId);
    return responseFor(request, { ok: true }, "/dashboard/notifications?toast=Mock Telegram and Email notifications generated");
  } catch (error) {
    return errorResponse(error);
  }
}
