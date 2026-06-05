import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { sendMockEmail } from "@/lib/email";
import { addInboxMessageToThread } from "@/lib/inbox/omnichannelInbox";
import { normalizedRole } from "@/lib/permissions";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const messageText = asString(data.messageText).trim();
    if (!messageText) return Response.json({ error: "Message required" }, { status: 400 });
    const thread = await prisma.conversationThread.findFirst({ where: { id, organizationId }, include: { lead: true } });
    if (!thread) return Response.json({ error: "Thread not found" }, { status: 404 });
    if (normalizedRole(session.role) === "sales_agent" && thread.assignedToUserId !== session.id) {
      return Response.json({ error: "You don't have permission" }, { status: 403 });
    }

    if ((thread.channel === "whatsapp" || thread.channel === "sms") && thread.lead?.phone) {
      await (await getMessagingProvider(organizationId)).sendMessage(thread.lead.phone, messageText);
    }
    if (thread.channel === "email" && thread.lead?.email) {
      await sendMockEmail(thread.lead.email, "Reply from HB9 AI Platform team", messageText);
    }
    await addInboxMessageToThread({
      threadId: thread.id,
      senderType: "team",
      messageText,
      status: "pending",
      metadata: { source: "team_reply" }
    });
    return responseFor(request, { ok: true }, `/dashboard/inbox?threadId=${thread.id}`);
  } catch (error) {
    return errorResponse(error);
  }
}
