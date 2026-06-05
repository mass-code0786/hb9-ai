import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { getLeadTimeline } from "@/lib/leads/timeline";
import { normalizedRole } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    if (normalizedRole(session.role) === "sales_agent") {
      const assigned = await prisma.conversationThread.findFirst({ where: { organizationId, leadId: id, assignedToUserId: session.id } })
        || await prisma.followUpTask.findFirst({ where: { organizationId, leadId: id, assignedToId: session.id } });
      if (!assigned) return Response.json({ error: "You don't have permission" }, { status: 403 });
    }
    const timeline = await getLeadTimeline(organizationId, id);
    if (!timeline) return Response.json({ error: "Lead not found" }, { status: 404 });
    return Response.json(timeline);
  } catch (error) {
    return errorResponse(error);
  }
}
