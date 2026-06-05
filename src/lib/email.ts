import { prisma } from "@/lib/prisma";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

export async function sendMockEmail(to: string, subject: string, body: string, organizationId?: string | null, leadId?: string | null) {
  console.log(`[mock-email] ${subject} -> ${to}`);
  await prisma.emailLog.create({
    data: {
      organizationId: organizationId || undefined,
      to,
      subject,
      body,
      status: "mock_sent"
    }
  });
  if (organizationId) {
    await addInboxMessage({
      organizationId,
      leadId,
      channel: "email",
      senderType: "team",
      messageText: `${subject}\n\n${body}`,
      status: "pending",
      metadata: { to, subject, source: "mock_email" }
    }).catch(() => undefined);
  }
}

export async function sendWelcomeEmail(to: string, organizationId?: string | null) {
  return sendMockEmail(to, "Welcome to HB9 AI", "Your AI calling workspace is ready.", organizationId);
}

export async function sendDemoFollowUpEmail(to: string, organizationId?: string | null) {
  return sendMockEmail(to, "Your HB9 AI demo result", "Thanks for trying the live AI call demo.", organizationId);
}

export async function sendUpgradeReminder(to: string, organizationId?: string | null) {
  return sendMockEmail(to, "Recharge to continue AI calls", "Your managed API wallet needs funds. Recharge it or switch to BYOK to keep campaigns running.", organizationId);
}
