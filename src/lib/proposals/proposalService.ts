import { mkdir, writeFile } from "fs/promises";
import path from "path";
import type { AiAgent, Campaign, Lead, Organization, Proposal } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { sendMockEmail } from "@/lib/email";
import { createAndSendPaymentLink } from "@/lib/payments/paymentLinkService";
import { getActiveKnowledge, getKnowledgeContext } from "@/lib/knowledge-base/knowledgeService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

type ProposalInput = {
  lead: Lead;
  campaign: Campaign & { organization?: Organization | null };
  aiAgent: AiAgent;
  callLogId?: string | null;
};

type ProposalDraft = {
  productName: string;
  planName: string;
  price: number;
  proposalText: string;
};

export async function generateProposal(lead: Lead, campaign: Campaign & { organization?: Organization | null }, aiAgent: AiAgent) {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(campaign.organizationId);
    if (apiKey) {
      const real = await generateAiProposal({ lead, campaign, aiAgent }, apiKey, await getKnowledgeContext(campaign.organizationId)).catch(() => null);
      if (real) return real;
    }
  }
  return generateMockProposal({ lead, campaign, aiAgent }, await getActiveKnowledge(campaign.organizationId));
}

export async function createProposal(input: ProposalInput) {
  const draft = await generateProposal(input.lead, input.campaign, input.aiAgent);
  const proposal = await prisma.proposal.create({
    data: {
      organizationId: input.campaign.organizationId,
      leadId: input.lead.id,
      campaignId: input.campaign.id,
      callLogId: input.callLogId || undefined,
      clientName: input.lead.name,
      phone: input.lead.phone,
      email: input.lead.email,
      productName: draft.productName,
      planName: draft.planName,
      price: draft.price,
      proposalText: draft.proposalText,
      pdfUrl: "/proposals/pending.pdf"
    }
  });
  const pdfUrl = await writeProposalPdf(proposal, input.campaign.organization);
  return prisma.proposal.update({ where: { id: proposal.id }, data: { pdfUrl } });
}

export async function sendProposal(proposalId: string) {
  const proposal = await prisma.proposal.findUnique({ where: { id: proposalId }, include: { organization: true } });
  if (!proposal) throw new Error("Proposal not found");

  const whatsapp = await getMessagingProvider(proposal.organizationId);
  const message = `Sir, proposal bhej diya hai: ${proposal.pdfUrl}`;
  await whatsapp.sendMessage(proposal.phone, message);
  await addInboxMessage({
    organizationId: proposal.organizationId,
    leadId: proposal.leadId,
    channel: "whatsapp",
    senderType: "team",
    messageText: message,
    status: "pending",
    metadata: { proposalId: proposal.id, source: "proposal_sent" }
  });
  if (proposal.email) {
    await sendMockEmail(
      proposal.email,
      "Your HB9 AI Platform sales proposal",
      `Hi ${proposal.clientName}, your proposal is ready: ${proposal.pdfUrl}`,
      proposal.organizationId,
      proposal.leadId
    );
  }
  return prisma.proposal.update({ where: { id: proposal.id }, data: { status: "sent" } });
}

export async function createAndSendProposal(input: ProposalInput) {
  const existing = input.callLogId ? await prisma.proposal.findUnique({ where: { callLogId: input.callLogId } }) : null;
  const proposal = existing || await createProposal(input);
  const sentProposal = await sendProposal(proposal.id);
  if (input.campaign.organization?.autoSendPaymentLinkForHotLeads) {
    await createAndSendPaymentLink({
      lead: input.lead,
      proposal: sentProposal,
      callLogId: input.callLogId,
      amount: sentProposal.price,
      description: `${sentProposal.planName} for ${sentProposal.clientName}`
    });
  }
  return sentProposal;
}

async function generateAiProposal(input: ProposalInput, apiKey: string, knowledge: string): Promise<ProposalDraft> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: "Create a concise professional sales proposal from the provided business knowledge. Return strict JSON with productName, planName, price, proposalText. proposalText must include intro, problem, solution, offer, pricing, CTA. Do not include payment links. Do not invent pricing; if missing use 0 and say Please contact the business team for exact details." },
        { role: "user", content: JSON.stringify({ lead: input.lead, campaign: input.campaign, aiAgent: input.aiAgent, knowledge }) }
      ]
    })
  });
  if (!response.ok) throw new Error("Proposal AI failed");
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<ProposalDraft>;
  return {
    productName: parsed.productName || "HB9 AI",
    planName: parsed.planName || "AI Sales Growth Plan",
    price: Number(parsed.price || 0),
    proposalText: parsed.proposalText || generateMockProposal(input).proposalText
  };
}

function generateMockProposal(input: ProposalInput, knowledge: Array<{ type: string; title: string; content: string }> = []): ProposalDraft {
  const orgName = input.campaign.organization?.companyName || input.campaign.organization?.name || "HB9 AI Platform";
  const product = knowledge.find((item) => item.type === "product");
  const pricing = knowledge.find((item) => item.type === "pricing");
  const objection = knowledge.find((item) => item.type === "objection");
  const productName = product?.title || input.campaign.organization?.businessType || "AI Sales Agent";
  const planName = "AI Sales Proposal";
  const extractedPrice = pricing?.content.match(/\d[\d,]*/)?.[0]?.replaceAll(",", "");
  const price = extractedPrice ? Number(extractedPrice) : 0;
  const proposalText = [
    `Intro: ${orgName} has prepared this proposal for ${input.lead.name} after the AI sales call.`,
    "Problem: Fresh leads often lose intent when callbacks, demos, and WhatsApp follow-ups are delayed.",
    `Solution: ${product?.content || `${input.aiAgent.name} will help qualify leads, explain the offer, handle objections, and trigger fast follow-up.`}`,
    `Offer: ${productName}. ${objection?.content || ""}`.trim(),
    `Pricing: ${pricing?.content || "Please contact the business team for exact details."} This is a proposal only and does not include an automatic payment link.`,
    "CTA: Reply YES on WhatsApp or email us to schedule implementation."
  ].join("\n\n");
  return { productName, planName, price, proposalText };
}

async function writeProposalPdf(proposal: Proposal, organization?: Organization | null) {
  const dir = path.join(process.cwd(), "public", "proposals");
  await mkdir(dir, { recursive: true });
  const filename = `${proposal.id}.pdf`;
  await writeFile(path.join(dir, filename), buildSimplePdf(proposal, organization));
  return `/proposals/${filename}`;
}

function buildSimplePdf(proposal: Proposal, organization?: Organization | null) {
  const lines = [
    organization?.logoUrl ? `Logo: ${organization.logoUrl}` : `Company: ${organization?.companyName || organization?.name || "HB9 AI Platform"}`,
    `Client: ${proposal.clientName}`,
    `Phone: ${proposal.phone}`,
    proposal.email ? `Email: ${proposal.email}` : "",
    `Product: ${proposal.productName}`,
    `Plan: ${proposal.planName}`,
    `Price: $${proposal.price.toLocaleString("en-US")}`,
    "",
    proposal.proposalText,
    "",
    `Contact: ${organization?.email || "sales@hb9-ai.local"} ${organization?.phone || ""}`
  ].filter(Boolean).flatMap((line) => wrapPdfLine(line, 86));
  const content = [
    "BT",
    "/F1 12 Tf",
    "50 780 Td",
    "16 TL",
    ...lines.map((line, index) => `${index === 0 ? "" : "T* "}${pdfText(line)} Tj`),
    "ET"
  ].join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.slice(1).map((offset) => `${offset.toString().padStart(10, "0")} 00000 n `).join("\n");
  pdf += `\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return Buffer.from(pdf);
}

function wrapPdfLine(line: string, max: number) {
  const words = line.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (`${current} ${word}`.trim().length > max) {
      lines.push(current);
      current = word;
    } else {
      current = `${current} ${word}`.trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

function pdfText(input: string) {
  return `(${input.replaceAll("\\", "\\\\").replaceAll("(", "\\(").replaceAll(")", "\\)")})`;
}
