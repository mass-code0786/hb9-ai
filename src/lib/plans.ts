export type PlanType = "premium";
export type ProviderMode = "zenith_managed" | "bring_your_own_keys";

export type PlanConfig = {
  key: string;
  planType: PlanType;
  providerMode: ProviderMode;
  name: string;
  displayName: string;
  price: string;
  priceCents: number;
  monthlyLimit: number;
  maxLeads: number;
  maxCampaigns: number;
  maxAiAgents: number;
  aiCallLimitEnforced: boolean;
  providerBadge: string;
  features: string[];
};

export const premiumFeatures = [
  "AI Calling",
  "AI Agents",
  "AI Ads Generator",
  "Funnel Builder",
  "Lead Management",
  "Campaign Management",
  "Appointment Booking",
  "AI Knowledge Base",
  "Proposal Generator",
  "Agency Dashboard",
  "Team Management",
  "White Label Ready",
  "Omnichannel Inbox",
  "Analytics Dashboard",
  "Admin Panel",
  "API Management"
] as const;

export const providerModes: Array<{ key: ProviderMode; label: string; description: string; badge: string }> = [
  {
    key: "bring_your_own_keys",
    label: "User Own APIs (BYOK)",
    description: "Use and manage your own provider credentials.",
    badge: "Powered by Your APIs"
  },
  {
    key: "zenith_managed",
    label: "Platform Managed APIs",
    description: "Use HB9 AI managed providers and pay usage from your wallet.",
    badge: "Powered by HB9 Managed APIs"
  }
];

function buildPremiumPlan(providerMode: ProviderMode): PlanConfig {
  return {
    key: providerMode === "bring_your_own_keys" ? "premium-byok" : "premium-managed",
    planType: "premium",
    providerMode,
    name: "HB9 AI Premium License",
    displayName: "HB9 AI Premium License",
    price: "$500 One-Time Payment",
    priceCents: 50000,
    monthlyLimit: 1000000,
    maxLeads: 1000000,
    maxCampaigns: 100000,
    maxAiAgents: 10000,
    aiCallLimitEnforced: false,
    providerBadge: providerMode === "bring_your_own_keys" ? "Powered by Your APIs" : "Powered by HB9 Managed APIs",
    features: [...premiumFeatures]
  };
}

export const plans = [
  buildPremiumPlan("bring_your_own_keys"),
  buildPremiumPlan("zenith_managed")
] as const satisfies readonly PlanConfig[];

export const paidPlanTypes: PlanType[] = ["premium"];

export function getPlansForProviderMode(providerMode: ProviderMode) {
  return plans.filter((plan) => plan.providerMode === providerMode);
}

export function normalizeProviderMode(value?: string | null): ProviderMode {
  return value === "bring_your_own_keys" || value === "byok" ? "bring_your_own_keys" : "zenith_managed";
}

export function getPlan(_keyOrName?: string | null, providerMode?: string | null): PlanConfig {
  const normalizedMode = normalizeProviderMode(providerMode);
  return plans.find((plan) => plan.providerMode === normalizedMode) || plans[0];
}

export function getProviderBadge(providerMode?: string | null) {
  return normalizeProviderMode(providerMode) === "bring_your_own_keys" ? "Powered by Your APIs" : "Powered by HB9 Managed APIs";
}

export function isAiCallLimitEnforced() {
  return false;
}
