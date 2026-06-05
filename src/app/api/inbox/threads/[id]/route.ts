import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { getAiReplySuggestion } from "@/lib/inbox/omnichannelInbox";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const thread = await prisma.conversationThread.findFirst({
      where: { id, organizationId },
      include: {
        lead: true,
        assignedToUser: true,
        messages: { orderBy: { createdAt: "asc" } }
      }
    });
    if (!thread) return Response.json({ error: "Thread not found" }, { status: 404 });
    const suggestion = thread.status === "open" ? await getAiReplySuggestion(thread.id, organizationId) : "";
    return Response.json({ thread, suggestion });
  } catch (error) {
    return errorResponse(error);
  }
}
