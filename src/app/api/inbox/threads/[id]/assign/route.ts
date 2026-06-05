import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const assignedToUserId = asString(data.assignedToUserId) || null;
    const thread = await prisma.conversationThread.findFirst({ where: { id, organizationId } });
    if (!thread) return Response.json({ error: "Thread not found" }, { status: 404 });
    await prisma.conversationThread.update({ where: { id }, data: { assignedToUserId } });
    return responseFor(request, { ok: true }, `/dashboard/inbox?threadId=${id}`);
  } catch (error) {
    return errorResponse(error);
  }
}
