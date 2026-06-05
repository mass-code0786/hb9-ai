import { getOpenAiKey } from "@/lib/provider-config";
import { getKnowledgeContext } from "@/lib/knowledge-base/knowledgeService";

export type GeneratedAd = {
  headline: string;
  description: string;
  cta: string;
  targetingSuggestion: string;
  budgetSuggestion: string;
  videoScript: string;
  imagePrompt: string;
  reelIdea: string;
};

export type AdPlan = {
  audienceInterests: string[];
  ageRange: string;
  location: string;
  dailyBudget: string;
  recommendedPlatform: "Meta" | "Google";
};

type AdInput = {
  businessType: string;
  product: string;
  targetAudience: string;
};

export async function generateAdCreative(input: AdInput, organizationId: string): Promise<GeneratedAd> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(organizationId);
    if (apiKey) {
      const real = await generateOpenAiAd(input, apiKey, await getKnowledgeContext(organizationId)).catch(() => null);
      if (real) return real;
    }
  }
  return mockAd(input, await getKnowledgeContext(organizationId));
}

export async function generateAdPlan(input: AdInput, organizationId: string): Promise<AdPlan> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(organizationId);
    if (apiKey) {
      const real = await generateOpenAiPlan(input, apiKey, await getKnowledgeContext(organizationId)).catch(() => null);
      if (real) return real;
    }
  }
  return mockPlan(input);
}

async function generateOpenAiAd(input: AdInput, apiKey: string, knowledge: string): Promise<GeneratedAd> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "developer",
          content: `You generate safe ad strategy assistance only using the business knowledge below. Do not claim direct publishing. Do not invent pricing. If exact details are missing, say exact details require the business team. Return strict JSON: headline, description, cta, targetingSuggestion, budgetSuggestion, videoScript, imagePrompt, reelIdea.\nKnowledge:\n${knowledge}`
        },
        {
          role: "user",
          content: `Business type: ${input.businessType}\nProduct: ${input.product}\nTarget audience: ${input.targetAudience}`
        }
      ]
    })
  });
  if (!res.ok) throw new Error("OpenAI ad request failed");
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
  return normalizeAd(JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<GeneratedAd>, input);
}

async function generateOpenAiPlan(input: AdInput, apiKey: string, knowledge: string): Promise<AdPlan> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "developer",
          content: `Create a safe ads campaign planning suggestion using business knowledge. Do not invent pricing. Return strict JSON: audienceInterests array, ageRange, location, dailyBudget, recommendedPlatform. recommendedPlatform must be Meta or Google.\nKnowledge:\n${knowledge}`
        },
        {
          role: "user",
          content: `Business type: ${input.businessType}\nProduct: ${input.product}\nTarget audience: ${input.targetAudience}`
        }
      ]
    })
  });
  if (!res.ok) throw new Error("OpenAI ad plan request failed");
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
  return normalizePlan(JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<AdPlan>, input);
}

function normalizeAd(ad: Partial<GeneratedAd>, input: AdInput): GeneratedAd {
  const fallback = mockAd(input);
  return {
    headline: ad.headline || fallback.headline,
    description: ad.description || fallback.description,
    cta: ad.cta || fallback.cta,
    targetingSuggestion: ad.targetingSuggestion || fallback.targetingSuggestion,
    budgetSuggestion: ad.budgetSuggestion || fallback.budgetSuggestion,
    videoScript: ad.videoScript || fallback.videoScript,
    imagePrompt: ad.imagePrompt || fallback.imagePrompt,
    reelIdea: ad.reelIdea || fallback.reelIdea
  };
}

function normalizePlan(plan: Partial<AdPlan>, input: AdInput): AdPlan {
  const fallback = mockPlan(input);
  return {
    audienceInterests: Array.isArray(plan.audienceInterests) && plan.audienceInterests.length ? plan.audienceInterests : fallback.audienceInterests,
    ageRange: plan.ageRange || fallback.ageRange,
    location: plan.location || fallback.location,
    dailyBudget: plan.dailyBudget || fallback.dailyBudget,
    recommendedPlatform: plan.recommendedPlatform === "Google" ? "Google" : "Meta"
  };
}

function mockAd(input: AdInput, knowledge = ""): GeneratedAd {
  const productLine = knowledge.split("\n").find((line) => line.startsWith("[product]"));
  const pricingLine = knowledge.split("\n").find((line) => line.startsWith("[pricing]"));
  const detail = productLine ? productLine.replace("[product] ", "") : `${input.businessType} teams can reach ${input.targetAudience} with a clear offer, social proof, and a fast follow-up path.`;
  return {
    headline: `Grow faster with ${input.product}`,
    description: detail,
    cta: "Book a Free Demo",
    targetingSuggestion: `Target ${input.targetAudience} with interest and retargeting audiences related to ${input.businessType}.`,
    budgetSuggestion: pricingLine ? `Use known pricing context: ${pricingLine.replace("[pricing] ", "")}` : "Exact pricing is not in the knowledge base. Please contact the business team for exact details.",
    videoScript: `Hook: Struggling to reach ${input.targetAudience}? Show the problem, introduce ${input.product}, add proof, end with Book a Free Demo.`,
    imagePrompt: `Premium ad image for ${input.product}, ${input.businessType} brand style, confident customer, clean interface, high contrast, mobile-first composition.`,
    reelIdea: `15-second reel: pain point, quick transformation, customer result, CTA to book a demo.`
  };
}

function mockPlan(input: AdInput): AdPlan {
  const platform = input.businessType.toLowerCase().includes("real estate") || input.businessType.toLowerCase().includes("coaching") ? "Meta" : "Google";
  return {
    audienceInterests: [input.businessType, input.product, "Lead generation", "Business growth"],
    ageRange: "24-45",
    location: "Top cities where your sales team can serve customers",
    dailyBudget: "$750/day for testing",
    recommendedPlatform: platform
  };
}

export function mockOptimization() {
  const ctr = Number((1.1 + Math.random() * 3.4).toFixed(2));
  const clicks = 80 + Math.floor(Math.random() * 420);
  const conversions = Math.floor(clicks * (0.02 + Math.random() * 0.08));
  const suggestion = ctr < 2 ? "change creative" : conversions < 10 ? "increase budget" : "pause ad";
  return { ctr, clicks, conversions, suggestion };
}
