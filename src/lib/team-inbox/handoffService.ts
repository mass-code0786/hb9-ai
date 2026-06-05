import type { TeamInboxPriority, TeamInboxSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

type HandoffInput = {
  organizationId: string;
  leadId?: string | null;
  callLogId?: string | null;
  chatConversationId?: string | null;
  source: TeamInboxSource;
  priority?: TeamInboxPriority;
  title: string;
  summary: string;
  nextAction: string;
};

export async function createHandoff(input: HandoffInput) {
  const priority = input.priority || "medium";
  const assignee = priority === "high" || priority === "urgent"
    ? await prisma.user.findFirst({
        where: { organizationId: input.organizationId, isActive: true, role: { in: ["client_admin", "agent_manager"] } },
        orderBy: { createdAt: "asc" }
      })
    : null;
  const item = await prisma.teamInboxItem.create({
    data: {
      organizationId: input.organizationId,
      leadId: input.leadId || undefined,
      callLogId: input.callLogId || undefined,
      chatConversationId: input.chatConversationId || undefined,
      source: input.source,
      priority,
      status: assignee ? "assigned" : "open",
      assignedToUserId: assignee?.id,
      title: input.title,
      summary: input.summary,
      nextAction: input.nextAction
    }
  });
  if (priority === "high" || priority === "urgent") {
    await createNotification(
      input.organizationId,
      "team_handoff",
      assignee ? `Assigned urgent handoff to ${assignee.name}` : "Urgent handoff created",
      `${input.title}: ${input.nextAction}`,
      ["in_app", "email"]
    );
  }
  return item;
}

export function shouldHandoffFromMessage(text: string) {
  return /\b(human|agent|team|manager|person|representative|call me|talk to someone)\b/i.test(text);
}

export function isMissingKnowledgeReply(text: string) {
  return /please contact the business team for exact details/i.test(text);
}
