import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";
import { getKnowledgeContext } from "@/lib/knowledge-base/knowledgeService";

export type ChatMessage = {
  role: "visitor" | "assistant" | "system";
  text: string;
  at: string;
};

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export function corsJson(data: unknown, init?: ResponseInit) {
  return Response.json(data, { ...init, headers: { ...corsHeaders, ...(init?.headers || {}) } });
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: corsHeaders });
}

export async function generateChatReply(input: {
  organizationId: string;
  organizationName: string;
  visitorMessage: string;
  messages: ChatMessage[];
}) {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(input.organizationId);
    if (apiKey) {
      const knowledge = await getKnowledgeContext(input.organizationId);
      const reply = await openAiChatReply(input, apiKey, knowledge).catch(() => null);
      if (reply) return reply;
    }
  }
  return mockChatReply(input.visitorMessage, input.organizationName, await getKnowledgeContext(input.organizationId));
}

async function openAiChatReply(input: { organizationName: string; visitorMessage: string; messages: ChatMessage[] }, apiKey: string, knowledge: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        {
          role: "developer",
          content: `You are a website chat assistant for ${input.organizationName}. Answer using this business knowledge:\n${knowledge}\nDo not invent pricing. If exact details are missing, say: Please contact the business team for exact details. Qualify interest and ask for phone only when useful. Do not claim a call will happen unless consent is given.`
        },
        ...input.messages.slice(-8).map((message) => ({ role: message.role === "assistant" ? "assistant" : "user", content: message.text })),
        { role: "user", content: input.visitorMessage }
      ]
    })
  });
  if (!response.ok) return null;
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content || null;
}

function mockChatReply(message: string, organizationName: string, knowledge = "") {
  const text = message.toLowerCase();
  const pricingLine = knowledge.split("\n").find((line) => line.startsWith("[pricing]"));
  if (/\b(price|cost|plan|charges)\b/.test(text)) return pricingLine ? `${pricingLine.replace("[pricing] ", "")} Please share your phone number and consent if you want a quick call.` : "Please contact the business team for exact details.";
  const match = knowledge.split("\n").find((line) => text.split(/\s+/).some((word) => word.length > 4 && line.toLowerCase().includes(word)));
  if (match) return `${match.replace(/^\[[^\]]+\]\s*/, "")} Would you like a consent-based follow-up call?`;
  if (/\b(demo|call|talk|interested)\b/.test(text)) return "Sure. Please share your name and phone number, then tick consent so the team can call you.";
  if (/\b(phone|number|contact)\b/.test(text)) return "Thanks. Please complete the lead form below and confirm call consent before we trigger any call.";
  return `Thanks for reaching out to ${organizationName}. I can answer questions and help arrange a consent-based call. What are you looking for?`;
}

export async function getActiveWidgetBySlug(slug: string) {
  const organization = await prisma.organization.findFirst({ where: { slug, isActive: true } });
  if (!organization) return null;
  const widget = await prisma.chatWidget.findFirst({
    where: { organizationId: organization.id, isActive: true },
    orderBy: { createdAt: "desc" }
  });
  return widget ? { organization, widget } : null;
}
