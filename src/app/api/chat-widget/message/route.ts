import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { corsJson, generateChatReply, getActiveWidgetBySlug, optionsResponse, type ChatMessage } from "@/lib/chat-widget";
import { errorResponse } from "@/lib/api";
import { createHandoff, isMissingKnowledgeReply, shouldHandoffFromMessage } from "@/lib/team-inbox/handoffService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

const schema = z.object({
  organizationSlug: z.string().min(1),
  conversationId: z.string().optional(),
  message: z.string().min(1).max(1000)
});

export function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json().catch(() => ({})));
    const result = await getActiveWidgetBySlug(input.organizationSlug);
    if (!result) return corsJson({ error: "Widget not found" }, { status: 404 });
    const { organization, widget } = result;
    const existing = input.conversationId
      ? await prisma.chatConversation.findFirst({ where: { id: input.conversationId, chatWidgetId: widget.id } })
      : null;
    const now = new Date().toISOString();
    const previous = (existing?.messages as ChatMessage[] | null) || [];
    const visitorMessage: ChatMessage = { role: "visitor", text: input.message, at: now };
    const replyText = await generateChatReply({
      organizationId: organization.id,
      organizationName: organization.companyName || organization.name,
      visitorMessage: input.message,
      messages: previous
    });
    const assistantMessage: ChatMessage = { role: "assistant", text: replyText, at: new Date().toISOString() };
    const messages = [...previous, visitorMessage, assistantMessage];
    const conversation = existing
      ? await prisma.chatConversation.update({
          where: { id: existing.id },
          data: { messages: messages as unknown as Prisma.InputJsonValue }
        })
      : await prisma.chatConversation.create({
          data: {
            organizationId: organization.id,
            chatWidgetId: widget.id,
            messages: messages as unknown as Prisma.InputJsonValue
          }
        });
    await addInboxMessage({
      organizationId: organization.id,
      leadId: conversation.leadId,
      channel: "chat",
      senderType: "lead",
      messageText: input.message,
      metadata: { chatConversationId: conversation.id }
    });
    await addInboxMessage({
      organizationId: organization.id,
      leadId: conversation.leadId,
      channel: "chat",
      senderType: "ai",
      messageText: replyText,
      metadata: { chatConversationId: conversation.id }
    });
    if (shouldHandoffFromMessage(input.message) || isMissingKnowledgeReply(replyText)) {
      await createHandoff({
        organizationId: organization.id,
        chatConversationId: conversation.id,
        leadId: conversation.leadId,
        source: "chat",
        priority: shouldHandoffFromMessage(input.message) ? "high" : "medium",
        title: "Website chat handoff",
        summary: input.message,
        nextAction: "Review chat and respond to visitor."
      });
      return corsJson({ conversationId: conversation.id, reply: "I’m connecting you with our team.", messages: [...messages, { role: "system", text: "Human handoff created.", at: new Date().toISOString() }] });
    }
    return corsJson({ conversationId: conversation.id, reply: replyText, messages });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Access-Control-Allow-Origin", "*");
    return response;
  }
}
