import type { KnowledgeBaseItem, KnowledgeBaseType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOpenAiKey } from "@/lib/provider-config";

export async function getActiveKnowledge(organizationId: string, types?: KnowledgeBaseType[]) {
  return prisma.knowledgeBaseItem.findMany({
    where: { organizationId, isActive: true, ...(types ? { type: { in: types } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 30
  });
}

export function formatKnowledge(items: Array<Pick<KnowledgeBaseItem, "title" | "content" | "type">>) {
  if (!items.length) return "No business knowledge is available. If exact details are missing, say: Please contact the business team for exact details.";
  return items.map((item) => `[${item.type}] ${item.title}: ${item.content}`).join("\n");
}

export async function getKnowledgeContext(organizationId: string, types?: KnowledgeBaseType[]) {
  return formatKnowledge(await getActiveKnowledge(organizationId, types));
}

export async function generateTrainingItems(input: {
  organizationId: string;
  businessName: string;
  product: string;
  pricing?: string;
  objections?: string;
}) {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(input.organizationId);
    if (apiKey) {
      const real = await generateOpenAiTraining(input, apiKey).catch(() => null);
      if (real?.length) return real;
    }
  }
  return mockTrainingItems(input);
}

async function generateOpenAiTraining(input: { businessName: string; product: string; pricing?: string; objections?: string }, apiKey: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: "Generate business knowledge base items. Return JSON {items:[{title,type,content}]}. type must be product, faq, pricing, objection, policy, or script_note. Do not invent pricing if pricing is blank." },
        { role: "user", content: JSON.stringify(input) }
      ]
    })
  });
  if (!response.ok) return null;
  const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as { items?: Array<{ title?: string; type?: KnowledgeBaseType; content?: string }> };
  return (parsed.items || []).filter((item) => item.title && item.type && item.content).map((item) => ({
    title: item.title || "Generated item",
    type: item.type || "faq",
    content: item.content || ""
  }));
}

function mockTrainingItems(input: { businessName: string; product: string; pricing?: string; objections?: string }) {
  const pricing = input.pricing || "Please contact the business team for exact details.";
  return [
    { title: `${input.product} overview`, type: "product" as const, content: `${input.businessName} offers ${input.product}. Explain the value clearly and ask what the customer wants to achieve.` },
    { title: "Pricing", type: "pricing" as const, content: pricing },
    { title: "Common objections", type: "objection" as const, content: input.objections || "If the customer asks for exact details not in the knowledge base, ask the business team to confirm." },
    { title: "FAQ: How do I start?", type: "faq" as const, content: "Share your requirement and phone number with consent. The team will follow up with the next step." }
  ];
}
