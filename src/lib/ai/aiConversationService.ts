import type { AiAgent, Lead } from "@prisma/client";
import { getOpenAiKey } from "@/lib/provider-config";
import { getKnowledgeContext } from "@/lib/knowledge-base/knowledgeService";

export type AiStructuredIntent = "interested" | "not_interested" | "callback";

export type AiConversationOutput = {
  responseText: string;
  transcript: string;
  summary: string;
  intent: AiStructuredIntent;
  nextAction: string;
  scheduledCallbackAt?: Date;
};

export async function generateResponse(
  inputText: string,
  agentConfig: AiAgent,
  conversationHistory: string[],
  organizationId: string,
  lead?: Lead
): Promise<AiConversationOutput> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(organizationId);
    if (apiKey) {
      const knowledge = await getKnowledgeContext(organizationId);
      const real = await generateOpenAiResponse(inputText, agentConfig, conversationHistory, apiKey, lead, knowledge).catch(() => null);
      if (real) return real;
    }
  }
  return generateMockResponse(inputText, agentConfig, conversationHistory, lead, await getKnowledgeContext(organizationId));
}

async function generateOpenAiResponse(inputText: string, agent: AiAgent, history: string[], apiKey: string, lead?: Lead, knowledge = ""): Promise<AiConversationOutput> {
  const language = agent.language;
  const prompt = [
    "You are HB9 AI, a compliant AI sales caller.",
    "Tone: friendly, sales-focused, confident.",
    "Never pressure the user. Respect opt-out and callback requests.",
    `Language: ${language}.`,
    `Intro script: ${agent.introScript}`,
    `Objection handling script: ${agent.objectionHandlingScript}`,
    `Closing script: ${agent.closingScript}`,
    `Lead: ${lead?.name || "Unknown"} ${lead?.phone || ""}`,
    `Business knowledge:\n${knowledge}`,
    "Use only the business knowledge for product, policy, pricing, and objection answers. Do not invent pricing. If knowledge is missing, say: Please contact the business team for exact details.",
    "Return strict JSON with keys: responseText, transcript, summary, intent, nextAction.",
    "intent must be one of interested, not_interested, callback."
  ].join("\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: prompt },
        { role: "user", content: `Customer input: ${inputText}\nHistory:\n${history.join("\n")}` }
      ]
    })
  });
  if (!res.ok) throw new Error("OpenAI request failed");
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
  const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<AiConversationOutput>;
  const intent = parsed.intent === "callback" || parsed.intent === "not_interested" ? parsed.intent : "interested";
  return {
    responseText: parsed.responseText || agent.closingScript,
    transcript: parsed.transcript || history.concat(parsed.responseText || agent.closingScript).join("\n"),
    summary: parsed.summary || "AI generated a compliant sales conversation summary.",
    intent,
    nextAction: parsed.nextAction || (intent === "callback" ? "Schedule callback" : intent === "interested" ? "Send product link" : "No follow-up required"),
    scheduledCallbackAt: intent === "callback" ? new Date(Date.now() + 1000 * 60 * 60 * 24) : undefined
  };
}

function generateMockResponse(inputText: string, agent: AiAgent, history: string[], lead?: Lead, knowledge = ""): AiConversationOutput {
  const intents: AiStructuredIntent[] = ["interested", "not_interested", "callback"];
  const intent = intents[Math.floor(Math.random() * intents.length)];
  const asksPricing = /\b(price|pricing|cost|charges|fees)\b/i.test(inputText);
  const hasPricing = /\[pricing\]/i.test(knowledge);
  const kbHint = asksPricing && !hasPricing ? "Please contact the business team for exact details." : knowledge.split("\n")[0] || "";
  const responseText = intent === "callback" ? `${agent.closingScript} ${kbHint}`.trim() : `${agent.objectionHandlingScript} ${agent.closingScript} ${kbHint}`.trim();
  const transcript = [
    `AI Agent (${agent.name}): ${agent.introScript}`,
    `${lead?.name || "Lead"}: ${inputText || "Please share the details."}`,
    ...history,
    `AI Agent: ${responseText}`
  ].join("\n");
  return {
    responseText,
    transcript,
    summary: intent === "interested" ? `${lead?.name || "Lead"} is interested and should receive a product link.` : intent === "callback" ? `${lead?.name || "Lead"} requested a callback.` : `${lead?.name || "Lead"} is not interested.`,
    intent,
    nextAction: intent === "interested" ? "Send product link" : intent === "callback" ? "Send callback reminder" : "No follow-up required",
    scheduledCallbackAt: intent === "callback" ? new Date(Date.now() + 1000 * 60 * 60 * 24) : undefined
  };
}
