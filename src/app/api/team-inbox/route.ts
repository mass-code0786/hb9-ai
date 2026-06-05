import type { TeamInboxPriority, TeamInboxSource, TeamInboxStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const search = new URL(request.url).searchParams;
    const source = search.get("source") || undefined;
    const status = search.get("status") || undefined;
    const priority = search.get("priority") || undefined;
    const items = await prisma.teamInboxItem.findMany({
      where: {
        organizationId,
        ...(source ? { source: source as TeamInboxSource } : {}),
        ...(status ? { status: status as TeamInboxStatus } : {}),
        ...(priority ? { priority: priority as TeamInboxPriority } : {})
      },
      include: { lead: true, callLog: true, chatConversation: true, assignedToUser: true },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }]
    });
    return Response.json({ items });
  } catch (error) {
    return errorResponse(error);
  }
}
