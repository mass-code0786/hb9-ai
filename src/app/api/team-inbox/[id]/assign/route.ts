import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { createNotification } from "@/lib/notifications";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const assignedToUserId = asString(data.assignedToUserId) || null;
    const item = await prisma.teamInboxItem.update({
      where: { id, organizationId },
      data: { assignedToUserId, status: assignedToUserId ? "assigned" : "open" },
      include: { assignedToUser: true }
    });
    if (item.assignedToUser) {
      await createNotification(organizationId, "team_inbox_assigned", "Inbox item assigned", `${item.title} assigned to ${item.assignedToUser.name}.`, ["in_app", "email"]);
    }
    return responseFor(request, { item }, "/dashboard/team-inbox?toast=Inbox item assigned");
  } catch (error) {
    return errorResponse(error);
  }
}
