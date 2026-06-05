import type { AiAgent, Lead } from "@prisma/client";

export type AiConversationResult = {
  transcript: string;
  summary: string;
  outcome: "interested" | "not_interested" | "callback";
  nextAction: string;
  scheduledCallbackAt?: Date;
};

export interface AiConversationService {
  generateCallResult(agent: AiAgent, lead: Lead): Promise<AiConversationResult>;
}

const outcomes: AiConversationResult["outcome"][] = ["interested", "not_interested", "callback"];

export class MockAiConversationService implements AiConversationService {
  async generateCallResult(agent: AiAgent, lead: Lead): Promise<AiConversationResult> {
    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    const callbackDate = new Date(Date.now() + 1000 * 60 * 60 * 24);

    return {
      transcript: [
        `AI Agent (${agent.name}): ${agent.introScript}`,
        `${lead.name}: Thanks, please explain the offer.`,
        `AI Agent: ${agent.objectionHandlingScript}`,
        `${lead.name}: I understand.`,
        `AI Agent: ${agent.closingScript}`
      ].join("\n"),
      summary:
        outcome === "interested"
          ? `${lead.name} showed buying intent and requested a WhatsApp summary.`
          : outcome === "callback"
            ? `${lead.name} asked for a callback tomorrow.`
            : `${lead.name} was not interested after the compliant consent-based call.`,
      outcome,
      nextAction:
        outcome === "interested"
          ? "Send WhatsApp product details"
          : outcome === "callback"
            ? "Schedule callback"
            : "No follow-up required",
      scheduledCallbackAt: outcome === "callback" ? callbackDate : undefined
    };
  }
}

export const aiConversationService = new MockAiConversationService();
