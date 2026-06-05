import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";
import { createNotification } from "@/lib/notifications";
import { createHandoff } from "@/lib/team-inbox/handoffService";

export type CallReview = {
  qualityScore: number;
  sentiment: "positive" | "neutral" | "negative";
  objectionDetected: boolean;
  objectionType?: string | null;
  buyingIntent: "high" | "medium" | "low";
  weakParts: string[];
  coachingTips: string[];
  recommendedScriptChanges: {
    introScript?: string;
    objectionHandlingScript?: string;
    closingScript?: string;
    followUpTemplate?: string;
  };
};

export async function analyzeCallTranscript(input: {
  organizationId: string;
  transcript?: string | null;
  summary?: string | null;
  outcome?: string | null;
  durationSeconds?: number | null;
}): Promise<CallReview> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(input.organizationId);
    if (apiKey) {
      const review = await openAiCallReview(input, apiKey).catch(() => null);
      if (review) return normalizeReview(review);
    }
  }
  return mockCallReview(input);
}

export async function reviewAndPersistCall(callId: string) {
  const call = await prisma.callLog.findUnique({
    where: { id: callId },
    include: { campaign: { include: { aiAgent: true } }, lead: true, transcript: true }
  });
  if (!call) return null;
  const review = await analyzeCallTranscript({
    organizationId: call.campaign.organizationId,
    transcript: call.transcript?.text || call.transcriptText,
    summary: call.aiSummary,
    outcome: call.outcome,
    durationSeconds: call.durationSeconds
  });

  const updated = await prisma.callLog.update({
    where: { id: call.id },
    data: {
      qualityScore: review.qualityScore,
      sentiment: review.sentiment,
      objectionDetected: review.objectionDetected,
      objectionType: review.objectionType,
      coachingTips: review as unknown as Prisma.InputJsonValue
    }
  });

  if (review.qualityScore < 50) {
    await createNotification(
      call.campaign.organizationId,
      "call_quality_low",
      "Low call quality",
      `${call.lead.name} call scored ${review.qualityScore}. Review transcript and coach the agent.`,
      ["in_app", "push"]
    );
    await createHandoff({
      organizationId: call.campaign.organizationId,
      leadId: call.leadId,
      callLogId: call.id,
      source: "call",
      priority: "high",
      title: `Review low-quality call: ${call.lead.name}`,
      summary: review.weakParts.join(" ") || call.aiSummary || "Call needs quality review.",
      nextAction: review.coachingTips[0] || "Review recording/transcript and improve the script."
    });
  }

  return { call: updated, review };
}

export async function getAgentCoachingSuggestions(organizationId: string, aiAgentId: string) {
  const calls = await prisma.callLog.findMany({
    where: { campaign: { organizationId, aiAgentId }, status: "completed" },
    orderBy: { createdAt: "desc" },
    take: 25
  });
  const reviews = calls.map((call) => parseReview(call.coachingTips)).filter(Boolean) as CallReview[];
  const lowQuality = calls.filter((call) => call.qualityScore < 60).length;
  const objections = calls.filter((call) => call.objectionDetected).length;
  const tips = unique(reviews.flatMap((review) => review.coachingTips)).slice(0, 5);
  const changes = reviews.reduce<CallReview["recommendedScriptChanges"]>((acc, review) => ({
    introScript: acc.introScript || review.recommendedScriptChanges.introScript,
    objectionHandlingScript: acc.objectionHandlingScript || review.recommendedScriptChanges.objectionHandlingScript,
    closingScript: acc.closingScript || review.recommendedScriptChanges.closingScript,
    followUpTemplate: acc.followUpTemplate || review.recommendedScriptChanges.followUpTemplate
  }), {});

  return {
    totalReviewed: calls.length,
    averageQuality: calls.length ? Math.round(calls.reduce((sum, call) => sum + call.qualityScore, 0) / calls.length) : 0,
    lowQuality,
    objections,
    tips,
    recommendedScriptChanges: changes
  };
}

export async function applyAgentSuggestion(organizationId: string, aiAgentId: string) {
  const agent = await prisma.aiAgent.findFirst({ where: { id: aiAgentId, organizationId } });
  if (!agent) throw new Error("AI agent not found");
  const coaching = await getAgentCoachingSuggestions(organizationId, aiAgentId);
  const changes = coaching.recommendedScriptChanges;
  return prisma.aiAgent.update({
    where: { id: aiAgentId },
    data: {
      introScript: mergeSuggestion(agent.introScript, changes.introScript),
      objectionHandlingScript: mergeSuggestion(agent.objectionHandlingScript, changes.objectionHandlingScript),
      closingScript: mergeSuggestion(agent.closingScript, changes.closingScript),
      followUpTemplate: mergeSuggestion(agent.followUpTemplate, changes.followUpTemplate)
    }
  });
}

export function parseReview(value: unknown): CallReview | null {
  if (!value || typeof value !== "object") return null;
  const review = value as Partial<CallReview>;
  if (typeof review.qualityScore !== "number") return null;
  return normalizeReview(review);
}

async function openAiCallReview(input: {
  transcript?: string | null;
  summary?: string | null;
  outcome?: string | null;
  durationSeconds?: number | null;
}, apiKey: string): Promise<Partial<CallReview>> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: "Review this sales call. Return strict JSON with qualityScore 0-100, sentiment positive|neutral|negative, objectionDetected boolean, objectionType, buyingIntent high|medium|low, weakParts array, coachingTips array, recommendedScriptChanges object with introScript, objectionHandlingScript, closingScript, followUpTemplate. Be specific and practical." },
        { role: "user", content: JSON.stringify(input) }
      ]
    })
  });
  if (!response.ok) throw new Error("Call review failed");
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<CallReview>;
}

function mockCallReview(input: {
  transcript?: string | null;
  summary?: string | null;
  outcome?: string | null;
  durationSeconds?: number | null;
}): CallReview {
  const text = `${input.transcript || ""} ${input.summary || ""} ${input.outcome || ""}`.toLowerCase();
  const objectionType = detectObjection(text);
  const positive = /interested|yes|callback|send|demo|price|buy|purchase/.test(text);
  const negative = /not interested|busy|stop|remove|wrong number|expensive|costly|later/.test(text);
  const weak = [
    ...(input.durationSeconds && input.durationSeconds < 35 ? ["Call ended too quickly; the opening needs a stronger permission-based hook."] : []),
    ...(objectionType ? [`Lead raised a ${objectionType} objection and the response needs sharper handling.`] : []),
    ...(!/next step|callback|demo|whatsapp|send/.test(text) ? ["Next step was not clearly confirmed before the call ended."] : [])
  ];
  const qualityScore = clampScore(70 + (positive ? 15 : 0) - (negative ? 20 : 0) - (objectionType ? 10 : 0) - weak.length * 7);
  return {
    qualityScore,
    sentiment: positive ? "positive" : negative ? "negative" : "neutral",
    objectionDetected: Boolean(objectionType),
    objectionType,
    buyingIntent: positive ? "high" : negative ? "low" : "medium",
    weakParts: weak.length ? weak : ["No major weak part detected in the mock review."],
    coachingTips: [
      objectionType ? `Add a tighter ${objectionType} objection reply with proof and a low-friction next step.` : "Ask one qualifying question before pitching features.",
      "Confirm the exact next action before closing the call.",
      "Keep the close short: recap value, ask for permission, then offer WhatsApp or appointment."
    ],
    recommendedScriptChanges: {
      objectionHandlingScript: objectionType ? `When a lead mentions ${objectionType}, acknowledge it, give one proof point, then ask whether they want details on WhatsApp or a callback.` : undefined,
      closingScript: "Before ending, confirm the next step: WhatsApp details, callback time, or booked demo slot.",
      followUpTemplate: "Hi {{name}}, thanks for the call. Sharing the key details and next step we discussed."
    }
  };
}

function normalizeReview(input: Partial<CallReview>): CallReview {
  const sentiment = input.sentiment === "positive" || input.sentiment === "negative" ? input.sentiment : "neutral";
  const buyingIntent = input.buyingIntent === "high" || input.buyingIntent === "low" ? input.buyingIntent : "medium";
  return {
    qualityScore: clampScore(input.qualityScore ?? 50),
    sentiment,
    objectionDetected: Boolean(input.objectionDetected || input.objectionType),
    objectionType: input.objectionType || null,
    buyingIntent,
    weakParts: cleanList(input.weakParts, ["Review transcript for unclear discovery or closing."]),
    coachingTips: cleanList(input.coachingTips, ["Confirm a clear next step before ending the call."]),
    recommendedScriptChanges: input.recommendedScriptChanges || {}
  };
}

function detectObjection(text: string) {
  if (/expensive|costly|price|budget/.test(text)) return "price";
  if (/busy|later|no time|callback/.test(text)) return "timing";
  if (/not interested|don't need|do not need/.test(text)) return "need";
  if (/trust|proof|case study|review/.test(text)) return "trust";
  return null;
}

function cleanList(value: unknown, fallback: string[]) {
  if (!Array.isArray(value)) return fallback;
  const list = value.map(String).map((item) => item.trim()).filter(Boolean);
  return list.length ? list : fallback;
}

function clampScore(score: number) {
  return Math.max(0, Math.min(100, Math.round(score)));
}

function unique(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}

function mergeSuggestion(current: string, suggestion?: string) {
  if (!suggestion || current.includes(suggestion)) return current;
  return `${current}\n\nCoaching update: ${suggestion}`;
}
