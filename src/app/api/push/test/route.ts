import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { createNotification } from "@/lib/notifications";
import { responseFor } from "@/lib/request";

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const notification = await createNotification(
      organizationId,
      "push_test",
      "HB9 AI Platform push test",
      "Mobile alerts are connected for this device.",
      ["in_app", "push"]
    );
    return responseFor(request, { ok: true, notificationId: notification.id }, "/dashboard/notifications?toast=Push test sent");
  } catch (error) {
    return errorResponse(error);
  }
}
