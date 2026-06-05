import { getOpenAiKey } from "@/lib/provider-config";
import { plans } from "@/lib/plans";

export type IncomePlannerInput = {
  incomeTarget: number;
  productPrice: number;
  profitPerSale: number;
  leadToCallRate: number;
  callToSaleRate: number;
  costPerLead: number;
  workingDays: number;
  preferredPlatform: string;
};

export type IncomePlannerResult = IncomePlannerInput & {
  requiredSales: number;
  requiredCalls: number;
  requiredLeads: number;
  monthlyAdBudget: number;
  dailyAdBudget: number;
  dailyCalls: number;
  recommendedPlan: string;
  expectedRoi: number;
  aiRecommendation: PlannerRecommendation;
};

export type PlannerRecommendation = {
  bestAdStrategy: string;
  suggestedAudience: string;
  callingScriptImprovement: string;
  followUpFrequency: string;
  riskWarning: string;
};

export function calculateIncomePlan(input: IncomePlannerInput): Omit<IncomePlannerResult, "aiRecommendation"> {
  const salesRate = Math.max(input.callToSaleRate, 0.1) / 100;
  const leadRate = Math.max(input.leadToCallRate, 0.1) / 100;
  const workingDays = Math.max(input.workingDays, 1);
  const requiredSales = input.incomeTarget / Math.max(input.profitPerSale, 1);
  const requiredCalls = requiredSales / salesRate;
  const requiredLeads = requiredCalls / leadRate;
  const monthlyAdBudget = requiredLeads * input.costPerLead;
  const dailyAdBudget = monthlyAdBudget / workingDays;
  const dailyCalls = requiredCalls / workingDays;
  const recommendedPlan = plans.find((plan) => plan.monthlyLimit >= requiredCalls)?.name || "HB9 AI Premium License";
  const expectedRoi = monthlyAdBudget > 0 ? input.incomeTarget / monthlyAdBudget : 0;

  return {
    ...input,
    requiredSales,
    requiredCalls,
    requiredLeads,
    monthlyAdBudget,
    dailyAdBudget,
    dailyCalls,
    recommendedPlan,
    expectedRoi
  };
}

export async function getIncomeRecommendation(result: Omit<IncomePlannerResult, "aiRecommendation">, organizationId: string): Promise<PlannerRecommendation> {
  if (process.env.USE_REAL_AI === "true") {
    const apiKey = await getOpenAiKey(organizationId);
    if (apiKey) {
      const real = await openAiRecommendation(result, apiKey).catch(() => null);
      if (real) return real;
    }
  }
  return mockRecommendation(result);
}

async function openAiRecommendation(result: Omit<IncomePlannerResult, "aiRecommendation">, apiKey: string): Promise<PlannerRecommendation> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "developer", content: "Return strict JSON: bestAdStrategy, suggestedAudience, callingScriptImprovement, followUpFrequency, riskWarning. Do not guarantee income. Mention estimates and compliance." },
        { role: "user", content: JSON.stringify(result) }
      ]
    })
  });
  if (!res.ok) throw new Error("AI recommendation failed");
  const data = await res.json() as { choices?: Array<{ message?: { content?: string } }> };
  return normalizeRecommendation(JSON.parse(data.choices?.[0]?.message?.content || "{}") as Partial<PlannerRecommendation>, result);
}

function normalizeRecommendation(value: Partial<PlannerRecommendation>, result: Omit<IncomePlannerResult, "aiRecommendation">): PlannerRecommendation {
  const fallback = mockRecommendation(result);
  return {
    bestAdStrategy: value.bestAdStrategy || fallback.bestAdStrategy,
    suggestedAudience: value.suggestedAudience || fallback.suggestedAudience,
    callingScriptImprovement: value.callingScriptImprovement || fallback.callingScriptImprovement,
    followUpFrequency: value.followUpFrequency || fallback.followUpFrequency,
    riskWarning: value.riskWarning || fallback.riskWarning
  };
}

function mockRecommendation(result: Omit<IncomePlannerResult, "aiRecommendation">): PlannerRecommendation {
  const risk = result.expectedRoi > 8 || result.callToSaleRate > 35 || result.leadToCallRate > 85
    ? "Assumptions look aggressive. Validate with a small test budget before scaling."
    : "Assumptions are estimates. Track actual CPL, call rate, and conversion weekly.";
  return {
    bestAdStrategy: `Use ${result.preferredPlatform} lead forms with one clear offer, retargeting, and daily budget testing.`,
    suggestedAudience: "Start with warm interests, lookalikes from buyers, and city-level targeting where your team can serve.",
    callingScriptImprovement: "Open with consent context, qualify pain quickly, handle the top objection, then ask for a clear next step.",
    followUpFrequency: "Send instant WhatsApp, then 1 hour, 24 hours, and 3 days follow-ups for non-responders.",
    riskWarning: risk
  };
}

export function usd(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}
