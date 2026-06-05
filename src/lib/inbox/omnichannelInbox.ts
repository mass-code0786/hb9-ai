import type { ConversationChannel, ConversationSenderType, ConversationThreadStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";

export async function addInboxMessage(input: {
  organizationId: string;
  leadId?: string | null;
  channel: ConversationChannel;
  senderType: ConversationSenderType;
  messageText: string;
  status?: ConversationThreadStatus;
  metadata?: Prisma.InputJsonValue;
}) {
  const thread = await findOrCreateThread({
    organizationId: input.organizationId,
    leadId: input.leadId,
    channel: input.channel,
    status: input.status || "open"
  });
  const message = await prisma.conversationMessage.create({
    data: {
      threadId: thread.id,
      senderType: input.senderType,
      messageText: input.messageText,
      metadata: input.metadata
    }
  });
  await prisma.conversationThread.update({
    where: { id: thread.id },
    data: {
      lastMessageAt: message.createdAt,
      status: input.status || thread.status,
      ...(input.leadId && !thread.leadId ? { leadId: input.leadId } : {})
    }
  });
  return { thread, message };
}

export async function addInboxMessageToThread(input: {
  threadId: string;
  senderType: ConversationSenderType;
  messageText: string;
  status?: ConversationThreadStatus;
  metadata?: Prisma.InputJsonValue;
}) {
  const thread = await prisma.conversationThread.findUnique({ where: { id: input.threadId } });
  if (!thread) throw new Error("Thread not found");
  const message = await prisma.conversationMessage.create({
    data: {
      threadId: thread.id,
      senderType: input.senderType,
      messageText: input.messageText,
      metadata: input.metadata
    }
  });
  await prisma.conversationThread.update({
    where: { id: thread.id },
    data: { lastMessageAt: message.createdAt, status: input.status || thread.status }
  });
  return { thread, message };
}

export async function getAiReplySuggestion(threadId: string, organizationId: string) {
  const thread = await prisma.conversationThread.findFirst({
    where: { id: threadId, organizationId },
    include: { lead: true, messages: { orderBy: { createdAt: "desc" }, take: 8 } }
  });
  if (!thread) return "";
  const latest = [...thread.messages].reverse();
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(organizationId);
    if (apiKey) {
      const suggestion = await openAiSuggestion(thread, latest, apiKey).catch(() => "");
      if (suggestion) return suggestion;
    }
  }
  const lastLeadMessage = [...thread.messages].find((message) => message.senderType === "lead")?.messageText;
  if (/price|cost|expensive|budget/i.test(lastLeadMessage || "")) {
    return "Thanks for sharing. I understand pricing matters. The best next step is a quick call so we can suggest the right plan and avoid overquoting.";
  }
  if (/callback|call|time|busy/i.test(lastLeadMessage || "")) {
    return "Sure, what time works best for a callback today? I can also share the key details on WhatsApp first.";
  }
  return `Hi${thread.lead?.name ? ` ${thread.lead.name}` : ""}, thanks for your message. I can help with details, pricing, or booking the next step. What would you prefer?`;
}

async function findOrCreateThread(input: {
  organizationId: string;
  leadId?: string | null;
  channel: ConversationChannel;
  status: ConversationThreadStatus;
}) {
  const existing = input.leadId
    ? await prisma.conversationThread.findFirst({
        where: {
          organizationId: input.organizationId,
          leadId: input.leadId,
          channel: input.channel,
          status: { not: "closed" }
        },
        orderBy: { lastMessageAt: "desc" }
      })
    : null;
  if (existing) return existing;
  return prisma.conversationThread.create({
    data: {
      organizationId: input.organizationId,
      leadId: input.leadId || undefined,
      channel: input.channel,
      status: input.status,
      lastMessageAt: new Date()
    }
  });
}

async function openAiSuggestion(
  thread: { channel: ConversationChannel; lead?: { name: string } | null },
  messages: Array<{ senderType: ConversationSenderType; messageText: string }>,
  apiKey: string
) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "developer", content: "Suggest one concise, helpful reply for a sales/support inbox thread. Do not overpromise. Ask for the next step when useful." },
        { role: "user", content: JSON.stringify({ channel: thread.channel, leadName: thread.lead?.name, messages }) }
      ]
    })
  });
  if (!response.ok) throw new Error("AI reply suggestion failed");
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content?.trim() || "";
}
