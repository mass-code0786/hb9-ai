import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { getPlan, normalizeProviderMode } from "@/lib/plans";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSuperAdmin();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const providerMode = normalizeProviderMode(asString(data.providerMode));
    const config = getPlan(asString(data.plan), providerMode);
    const plan = await prisma.subscriptionPlan.upsert({
      where: { name: config.name },
      update: { planType: config.planType, providerMode: config.providerMode, priceCents: config.priceCents, callCredits: config.monthlyLimit, maxLeads: config.maxLeads, maxCampaigns: config.maxCampaigns, maxAiAgents: config.maxAiAgents, features: [...config.features] },
      create: { name: config.name, planType: config.planType, providerMode: config.providerMode, priceCents: config.priceCents, callCredits: config.monthlyLimit, maxLeads: config.maxLeads, maxCampaigns: config.maxCampaigns, maxAiAgents: config.maxAiAgents, features: [...config.features] }
    });
    await prisma.organization.update({ where: { id }, data: { subscriptionPlanId: plan.id, planType: config.planType, providerMode, monthlyLimit: config.monthlyLimit } });
    await auditLog(session, "change_plan", "Organization", id, { plan: config.name, planType: config.planType, providerMode });
    return responseFor(request, { ok: true }, `/admin/organizations/${id}?toast=Plan changed`);
  } catch (error) {
    return errorResponse(error);
  }
}
