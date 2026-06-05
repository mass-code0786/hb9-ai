import { prisma } from "@/lib/prisma";

export type SuccessMetrics = Awaited<ReturnType<typeof getClientSuccessMetrics>>;

export async function getClientSuccessMetrics(organizationId: string) {
  const [
    org,
    totalLeads,
    totalCallsCompleted,
    hotLeads,
    proposalsSent,
    paidLinks,
    appointmentsBooked,
    saleAttributions,
    campaigns,
    aiAgents,
    chatWidgets,
    funnels
  ] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, include: { subscriptionPlan: true } }),
    prisma.lead.count({ where: { organizationId } }),
    prisma.callLog.count({ where: { campaign: { organizationId }, status: "completed" } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "hot" } }),
    prisma.proposal.count({ where: { organizationId, status: { in: ["sent", "viewed", "accepted"] } } }),
    prisma.paymentLink.findMany({ where: { organizationId, status: "paid" } }),
    prisma.appointment.count({ where: { organizationId } }),
    prisma.saleAttribution.findMany({ where: { organizationId } }),
    prisma.campaign.findMany({ where: { organizationId }, include: { callLogs: true } }),
    prisma.aiAgent.count({ where: { organizationId } }),
    prisma.chatWidget.count({ where: { organizationId, isActive: true } }),
    prisma.funnel.count({ where: { organizationId, isActive: true } })
  ]);

  const collectedRevenueCents = paidLinks.reduce((sum, link) => sum + Math.round(link.amount * 100), 0);
  const attributedRevenueCents = saleAttributions.reduce((sum, sale) => sum + sale.amountCents, 0);
  const estimatedRevenueCents = Math.max(collectedRevenueCents, attributedRevenueCents);
  const estimatedCostCents = estimateCostCents(org?.subscriptionPlan?.priceCents || 0, campaigns.length, totalLeads);
  const roiPercentage = estimatedCostCents > 0 ? Math.round(((estimatedRevenueCents - estimatedCostCents) / estimatedCostCents) * 100) : 0;
  const beforeConversion = 5;
  const afterConversion = totalLeads ? Math.round(((hotLeads + paidLinks.length + appointmentsBooked) / Math.max(totalLeads, 1)) * 100) : 0;
  const savedWorkingHours = Math.round((totalCallsCompleted * 6 + proposalsSent * 10 + paidLinks.length * 8) / 60);
  const followUpSpeedMinutes = totalCallsCompleted ? 15 : 0;
  const conversionImprovement = Math.max(0, afterConversion - beforeConversion);
  const milestones = [
    { label: "First 100 leads", reached: totalLeads >= 100 },
    { label: "First 50 calls", reached: totalCallsCompleted >= 50 },
    { label: "First hot lead", reached: hotLeads >= 1 },
    { label: "First payment", reached: paidLinks.length >= 1 },
    { label: "First $10,000 revenue", reached: estimatedRevenueCents >= 1_000_000 }
  ];
  const actionChecklist = [
    { label: "Upload leads", done: totalLeads > 0, href: "/dashboard/leads" },
    { label: "Create AI agent", done: aiAgents > 0, href: "/dashboard/ai-agents" },
    { label: "Run campaign", done: campaigns.some((campaign) => campaign.callLogs.length > 0), href: "/dashboard/campaigns" },
    { label: "Connect chat widget", done: chatWidgets > 0, href: "/dashboard/chat-widget" },
    { label: "Create funnel", done: funnels > 0, href: "/dashboard/funnels" }
  ];
  const churnRisk = calculateChurnRisk({ totalLeads, totalCallsCompleted, hotLeads, paidCount: paidLinks.length, aiAgents, campaigns: campaigns.length, chatWidgets, funnels });
  const upgradeOpportunity = estimatedRevenueCents >= 50_000_00 || totalCallsCompleted > Math.max(100, (org?.monthlyLimit || 0) * 0.7);

  return {
    organization: org,
    totalLeads,
    totalCallsCompleted,
    hotLeads,
    proposalsSent,
    paymentsCollected: paidLinks.length,
    appointmentsBooked,
    estimatedRevenueCents,
    collectedRevenueCents,
    attributedRevenueCents,
    estimatedCostCents,
    roiPercentage,
    beforeAfter: {
      beforeConversion,
      afterConversion,
      savedWorkingHours,
      beforeFollowUpHours: 24,
      afterFollowUpMinutes: followUpSpeedMinutes || 15,
      conversionImprovement,
      revenueAttributionCents: attributedRevenueCents || collectedRevenueCents
    },
    milestones,
    actionChecklist,
    churnRisk,
    upgradeOpportunity
  };
}

export function formatMoney(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString("en-US")}`;
}

function estimateCostCents(planPriceCents: number, campaigns: number, leads: number) {
  const plan = planPriceCents || 0;
  const operating = campaigns * 25_000 + leads * 500;
  return Math.max(plan + operating, leads || campaigns ? 25_000 : 0);
}

function calculateChurnRisk(input: {
  totalLeads: number;
  totalCallsCompleted: number;
  hotLeads: number;
  paidCount: number;
  aiAgents: number;
  campaigns: number;
  chatWidgets: number;
  funnels: number;
}) {
  const missingSetup = [input.totalLeads > 0, input.aiAgents > 0, input.campaigns > 0, input.chatWidgets > 0 || input.funnels > 0].filter(Boolean).length;
  if (input.paidCount > 0 || input.hotLeads >= 5 || input.totalCallsCompleted >= 50) return "low" as const;
  if (missingSetup <= 1 || input.totalCallsCompleted === 0) return "high" as const;
  return "medium" as const;
}
