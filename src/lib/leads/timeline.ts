import { prisma } from "@/lib/prisma";

export type LeadTimelineItem = {
  id: string;
  type: string;
  title: string;
  description: string;
  at: Date;
};

export async function getLeadTimeline(organizationId: string, leadId: string) {
  const lead = await prisma.lead.findFirst({ where: { id: leadId, organizationId } });
  if (!lead) return null;
  const [chatMessages, calls, proposals, paymentLinks, appointments, inboxItems, threads, tasks, audits] = await Promise.all([
    prisma.chatConversation.findMany({ where: { organizationId, leadId }, orderBy: { createdAt: "asc" } }),
    prisma.callLog.findMany({ where: { leadId, campaign: { organizationId } }, include: { transcript: true }, orderBy: { createdAt: "asc" } }),
    prisma.proposal.findMany({ where: { organizationId, leadId }, orderBy: { createdAt: "asc" } }),
    prisma.paymentLink.findMany({ where: { organizationId, leadId }, orderBy: { createdAt: "asc" } }),
    prisma.appointment.findMany({ where: { organizationId, leadId }, orderBy: { createdAt: "asc" } }),
    prisma.teamInboxItem.findMany({ where: { organizationId, leadId }, include: { assignedToUser: true }, orderBy: { createdAt: "asc" } }),
    prisma.conversationThread.findMany({ where: { organizationId, leadId }, include: { messages: { orderBy: { createdAt: "asc" } }, assignedToUser: true }, orderBy: { createdAt: "asc" } }),
    prisma.followUpTask.findMany({ where: { organizationId, leadId }, include: { assignedTo: true }, orderBy: { createdAt: "asc" } }),
    prisma.auditLog.findMany({ where: { organizationId, entityType: "Lead", entityId: leadId }, include: { user: true }, orderBy: { createdAt: "asc" } })
  ]);

  const items: LeadTimelineItem[] = [
    {
      id: `lead-${lead.id}`,
      type: "lead",
      title: "Lead created",
      description: `${lead.name} came from ${lead.source}.`,
      at: lead.createdAt
    },
    ...chatMessages.flatMap((conversation) => ((conversation.messages as Array<{ role?: string; text?: string; at?: string }> | null) || []).map((message, index) => ({
      id: `chat-${conversation.id}-${index}`,
      type: "chat",
      title: `Chat message from ${message.role || "visitor"}`,
      description: message.text || "",
      at: message.at ? new Date(message.at) : conversation.createdAt
    }))),
    ...calls.map((call) => ({
      id: `call-${call.id}`,
      type: "call",
      title: `AI call ${call.status}`,
      description: call.aiSummary || call.transcript?.text || call.outcome || "Call logged.",
      at: call.createdAt
    })),
    ...proposals.map((proposal) => ({
      id: `proposal-${proposal.id}`,
      type: "proposal",
      title: `Proposal ${proposal.status}`,
      description: `${proposal.planName} - $${proposal.price.toLocaleString("en-US")}`,
      at: proposal.createdAt
    })),
    ...paymentLinks.flatMap((link) => [
      {
        id: `payment-created-${link.id}`,
        type: "payment",
        title: `Payment link ${link.status}`,
        description: `$${link.amount.toLocaleString("en-US")} - ${link.paymentUrl}`,
        at: link.createdAt
      },
      ...(link.paidAt ? [{
        id: `payment-paid-${link.id}`,
        type: "payment",
        title: "Payment paid",
        description: `$${link.amount.toLocaleString("en-US")} received.`,
        at: link.paidAt
      }] : [])
    ]),
    ...appointments.map((appointment) => ({
      id: `appointment-${appointment.id}`,
      type: "appointment",
      title: `Appointment ${appointment.status}`,
      description: `${appointment.title} at ${appointment.scheduledAt.toLocaleString("en-US")}`,
      at: appointment.createdAt
    })),
    ...inboxItems.map((item) => ({
      id: `team-inbox-${item.id}`,
      type: "team",
      title: `Team inbox ${item.status}`,
      description: `${item.title}. ${item.assignedToUser ? `Assigned to ${item.assignedToUser.name}.` : item.nextAction}`,
      at: item.createdAt
    })),
    ...threads.flatMap((thread) => [
      ...(thread.assignedToUser ? [{
        id: `thread-assigned-${thread.id}`,
        type: "assignment",
        title: "Conversation assigned",
        description: `${thread.channel} thread assigned to ${thread.assignedToUser.name}.`,
        at: thread.lastMessageAt
      }] : []),
      ...thread.messages.map((message) => ({
        id: `thread-message-${message.id}`,
        type: "inbox",
        title: `${thread.channel} message from ${message.senderType}`,
        description: message.messageText,
        at: message.createdAt
      }))
    ]),
    ...tasks.map((task) => ({
      id: `task-${task.id}`,
      type: "task",
      title: `Task ${task.status}`,
      description: `${task.title}${task.assignedTo ? ` assigned to ${task.assignedTo.name}` : ""}`,
      at: task.createdAt
    })),
    ...audits.map((audit) => ({
      id: `audit-${audit.id}`,
      type: "audit",
      title: `${audit.action} by ${audit.user?.name || "system"}`,
      description: `${audit.entityType} ${audit.entityId || ""}`.trim(),
      at: audit.createdAt
    }))
  ];

  return { lead, items: items.sort((a, b) => b.at.getTime() - a.at.getTime()) };
}
