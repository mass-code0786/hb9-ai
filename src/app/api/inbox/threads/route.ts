import type { ConversationChannel, ConversationThreadStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const search = new URL(request.url).searchParams;
    const channel = search.get("channel") || undefined;
    const status = search.get("status") || undefined;
    const threads = await prisma.conversationThread.findMany({
      where: {
        organizationId,
        ...(channel ? { channel: channel as ConversationChannel } : {}),
        ...(status ? { status: status as ConversationThreadStatus } : {})
      },
      include: {
        lead: true,
        assignedToUser: true,
        messages: { orderBy: { createdAt: "desc" }, take: 1 }
      },
      orderBy: { lastMessageAt: "desc" },
      take: 100
    });
    return Response.json({ threads });
  } catch (error) {
    return errorResponse(error);
  }
}
