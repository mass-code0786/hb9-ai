import type { LeadTemperature } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";
import { createSequenceMessages } from "@/lib/funnels";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { createNotification } from "@/lib/notifications";
import { autoBookIfEnabled } from "@/lib/appointments/appointmentService";
import { createHandoff } from "@/lib/team-inbox/handoffService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

export type LeadIntelligence = {
  leadScore: number;
  leadTemperature: LeadTemperature;
  reason: string;
};

export async function analyzeLeadTranscript(input: {
  organizationId: string;
  transcript?: string | null;
  summary?: string | null;
  outcome?: string | null;
}): Promise<LeadIntelligence> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(input.organizationId);
    if (apiKey) {
      const real = await openAiLeadScore(input, apiKey).catch(() => null);
      if (real) return real;
    }
  }
  return mockLeadScore(input);
}

async function openAiLeadScore(input: { transcript?: string | null; summary?: string | null; outcome?: string | null }, apiKey: string): Promise<LeadIntelligence> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: "Score this sales lead from 0-100. Return strict JSON: leadScore number, leadTemperature hot|warm|cold, reason. Do not exaggerate intent." },
        { role: "user", content: JSON.stringify(input) }
      ]
    })
  });
  if (!res.ok) throw new Error("Lead scoring failed");
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
  const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<LeadIntelligence>;
  const score = clampScore(parsed.leadScore ?? 50);
  return { leadScore: score, leadTemperature: temperature(score), reason: parsed.reason || "AI scored from call transcript." };
}

function mockLeadScore(input: { outcome?: string | null; transcript?: string | null; summary?: string | null }): LeadIntelligence {
  const text = `${input.outcome || ""} ${input.summary || ""} ${input.transcript || ""}`.toLowerCase();
  let score = 35;
  if (text.includes("interested")) score = 82;
  if (text.includes("callback")) score = 68;
  if (text.includes("not_interested") || text.includes("not interested")) score = 22;
  return { leadScore: score, leadTemperature: temperature(score), reason: "Mock score based on outcome and transcript signals." };
}

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function temperature(score: number): LeadTemperature {
  if (score >= 75) return "hot";
  if (score >= 45) return "warm";
  return "cold";
}

export async function applySmartLeadActions(input: {
  organizationId: string;
  leadId: string;
  campaignId?: string;
  callLogId?: string;
  intelligence: LeadIntelligence;
  template: string;
}) {
  const lead = await prisma.lead.findUnique({ where: { id: input.leadId } });
  if (!lead) return;
  await prisma.lead.update({
    where: { id: input.leadId },
    data: {
      leadScore: input.intelligence.leadScore,
      leadTemperature: input.intelligence.leadTemperature,
      notes: `${lead.notes || ""}\nSales Brain: ${input.intelligence.reason}`.trim()
    }
  });

  if (input.intelligence.leadTemperature === "hot") {
    const organization = await prisma.organization.findUnique({ where: { id: input.organizationId } });
    const message = input.template.replaceAll("{{name}}", lead.name);
    const sent = await (await getMessagingProvider(input.organizationId)).sendMessage(lead.phone, message);
    await prisma.followUpMessage.create({
      data: {
        organizationId: input.organizationId,
        leadId: lead.id,
        campaignId: input.campaignId,
        callLogId: input.callLogId,
        channel: "whatsapp",
        template: input.template,
        message,
        status: sent.status,
        sentAt: sent.status === "sent" ? new Date() : null,
        sequenceStep: "hot_immediate"
      }
    });
    await addInboxMessage({
      organizationId: input.organizationId,
      leadId: lead.id,
      channel: "whatsapp",
      senderType: "team",
      messageText: message,
      status: "pending",
      metadata: { source: "hot_immediate", providerStatus: sent.status }
    });
    await createNotification(input.organizationId, "hot_lead", "Hot lead needs callback", `${lead.name} scored ${input.intelligence.leadScore}. Trigger immediate callback.`);
    await createHandoff({
      organizationId: input.organizationId,
      leadId: lead.id,
      callLogId: input.callLogId,
      source: "call",
      priority: "urgent",
      title: `Hot lead: ${lead.name}`,
      summary: `Lead score ${input.intelligence.leadScore}. ${input.intelligence.reason}`,
      nextAction: "Call back immediately and qualify deal next step."
    });
    await prisma.followUpTask.create({
      data: {
        organizationId: input.organizationId,
        leadId: lead.id,
        title: `Call back hot lead: ${lead.name}`,
        description: `Lead score ${input.intelligence.leadScore}. ${input.intelligence.reason}`,
        dueAt: new Date(Date.now() + 15 * 60_000)
      }
    });
    if (organization) {
      await autoBookIfEnabled({
        organization,
        lead,
        campaignId: input.campaignId,
        callLogId: input.callLogId,
        title: `Demo meeting with ${lead.name}`,
        notes: `Auto-book check from hot lead score ${input.intelligence.leadScore}.`
      });
    }
  } else if (input.intelligence.leadTemperature === "warm") {
    const funnelId = lead.funnelId || (await prisma.funnel.findFirst({ where: { organizationId: input.organizationId }, select: { id: true } }))?.id;
    if (funnelId) await createSequenceMessages(input.organizationId, lead.id, funnelId, input.template);
  } else {
    const followUp = await prisma.followUpMessage.create({
      data: {
        organizationId: input.organizationId,
        leadId: lead.id,
        campaignId: input.campaignId,
        callLogId: input.callLogId,
        channel: "retargeting",
        template: "Retargeting audience",
        message: `${lead.name} marked for retargeting due to cold lead score.`,
        status: "pending",
        sequenceStep: "cold_retargeting"
      }
    });
    await addInboxMessage({
      organizationId: input.organizationId,
      leadId: lead.id,
      channel: "sms",
      senderType: "system",
      messageText: followUp.message,
      status: "pending",
      metadata: { followUpMessageId: followUp.id, source: "cold_retargeting" }
    });
  }
}

export function optimizeFunnel(input: { adCtr: number; callConversion: number; followUpResponse: number }) {
  const suggestions: string[] = [];
  if (input.adCtr < 2) suggestions.push("change headline");
  if (input.adCtr > 4 && input.callConversion > 12) suggestions.push("increase budget");
  if (input.adCtr < 1 || input.callConversion < 5) suggestions.push("decrease budget");
  if (input.followUpResponse < 8) suggestions.push("change audience");
  if (input.callConversion < 10) suggestions.push("improve script");
  return suggestions.length ? suggestions : ["increase budget"];
}
