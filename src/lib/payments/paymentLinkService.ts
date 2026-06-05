import type { Lead, Proposal } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { sendMockEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

type CreatePaymentLinkInput = {
  lead: Lead;
  proposal?: Proposal | null;
  callLogId?: string | null;
  amount: number;
  description: string;
};

export async function createPaymentLink(input: CreatePaymentLinkInput) {
  const organizationId = input.proposal?.organizationId || input.lead.organizationId;
  const provider = await resolveProvider();
  const paymentLink = await prisma.paymentLink.create({
    data: {
      organizationId,
      leadId: input.lead.id,
      proposalId: input.proposal?.id,
      callLogId: input.callLogId || input.proposal?.callLogId,
      amount: input.amount,
      description: input.description,
      provider,
      paymentUrl: "pending"
    }
  });

  return prisma.paymentLink.update({
    where: { id: paymentLink.id },
    data: { provider: "mock", paymentUrl: mockPaymentUrl(paymentLink.id) }
  });
}

export async function markPaid(paymentLinkId: string) {
  const paymentLink = await prisma.paymentLink.update({
    where: { id: paymentLinkId },
    data: { status: "paid", paidAt: new Date() },
    include: { lead: true, proposal: true }
  });
  await createNotification(
    paymentLink.organizationId,
    "payment_paid",
    "Payment received",
    `Payment received from ${paymentLink.lead.name}.`
  );
  if (paymentLink.proposalId && paymentLink.proposal?.status !== "accepted") {
    await prisma.proposal.update({ where: { id: paymentLink.proposalId }, data: { status: "accepted" } });
  }
  return paymentLink;
}

export async function sendPaymentLink(paymentLinkId: string) {
  const paymentLink = await prisma.paymentLink.findUnique({ where: { id: paymentLinkId }, include: { lead: true } });
  if (!paymentLink) throw new Error("Payment link not found");
  const message = `Your payment link is ready: ${paymentLink.paymentUrl}`;
  await (await getMessagingProvider(paymentLink.organizationId)).sendMessage(paymentLink.lead.phone, message);
  await addInboxMessage({
    organizationId: paymentLink.organizationId,
    leadId: paymentLink.leadId,
    channel: "whatsapp",
    senderType: "team",
    messageText: message,
    status: "pending",
    metadata: { paymentLinkId: paymentLink.id, source: "payment_link_sent" }
  });
  if (paymentLink.lead.email) {
    await sendMockEmail(paymentLink.lead.email, "Your payment link", message, paymentLink.organizationId, paymentLink.leadId);
  }
  return prisma.paymentLink.update({ where: { id: paymentLink.id }, data: { status: "sent" } });
}

export async function createAndSendPaymentLink(input: CreatePaymentLinkInput) {
  const existing = input.proposal?.id
    ? await prisma.paymentLink.findFirst({ where: { proposalId: input.proposal.id }, orderBy: { createdAt: "desc" } })
    : null;
  const paymentLink = existing || await createPaymentLink(input);
  return sendPaymentLink(paymentLink.id);
}

async function resolveProvider() {
  return "mock" as const;
}

function mockPaymentUrl(id: string) {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL || "http://localhost:3000";
  return `${baseUrl}/pay/mock/${id}`;
}
