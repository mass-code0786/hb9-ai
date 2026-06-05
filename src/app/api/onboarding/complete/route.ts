import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { parseCsv } from "@/lib/csv";
import { asString, readRequestData } from "@/lib/request";
import { getPlan, normalizeProviderMode } from "@/lib/plans";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const organizationName = asString(data.organizationName);
    const preferredLanguage = asString(data.preferredLanguage, "english") as "hindi" | "english" | "hinglish";
    const providerMode = normalizeProviderMode(asString(data.providerMode));
    const selectedPlan = getPlan(asString(data.planType, "premium"), providerMode);
    const plan = await prisma.subscriptionPlan.upsert({
      where: { name: selectedPlan.name },
      update: { planType: selectedPlan.planType, providerMode: selectedPlan.providerMode, priceCents: selectedPlan.priceCents, callCredits: selectedPlan.monthlyLimit, maxLeads: selectedPlan.maxLeads, maxCampaigns: selectedPlan.maxCampaigns, maxAiAgents: selectedPlan.maxAiAgents, features: [...selectedPlan.features] },
      create: { name: selectedPlan.name, planType: selectedPlan.planType, providerMode: selectedPlan.providerMode, priceCents: selectedPlan.priceCents, callCredits: selectedPlan.monthlyLimit, maxLeads: selectedPlan.maxLeads, maxCampaigns: selectedPlan.maxCampaigns, maxAiAgents: selectedPlan.maxAiAgents, features: [...selectedPlan.features] }
    });

    await prisma.organization.update({
      where: { id: organizationId },
      data: {
        name: organizationName,
        companyName: organizationName,
        businessType: asString(data.businessType),
        preferredLanguage,
        callingUseCase: asString(data.callingUseCase),
        onboardingCompleted: true,
        planType: selectedPlan.planType,
        providerMode,
        monthlyLimit: selectedPlan.monthlyLimit,
        subscriptionPlanId: plan.id
      }
    });

    await prisma.aiAgent.create({
      data: {
        organizationId,
        name: asString(data.agentName),
        language: preferredLanguage,
        voiceName: "Default",
        introScript: asString(data.introScript),
        objectionHandlingScript: asString(data.objectionHandlingScript),
        closingScript: asString(data.closingScript),
        followUpTemplate: asString(data.followUpTemplate)
      }
    });

    const file = data.file;
    if (file instanceof File && file.size > 0) {
      const rows = parseCsv(await file.text()).slice(0, selectedPlan.maxLeads);
      for (const row of rows) {
        const phone = String(row.phone || "").trim();
        if (!phone) continue;
        await prisma.lead.upsert({
          where: { organizationId_phone: { organizationId, phone } },
          update: {},
          create: {
            organizationId,
            name: String(row.name || phone),
            phone,
            email: String(row.email || "") || null,
            source: String(row.source || "Onboarding CSV"),
            consentGiven: String(row.consentGiven || "").toLowerCase() === "true",
            consentText: String(row.consentText || "Onboarding consent confirmation"),
            consentAt: String(row.consentGiven || "").toLowerCase() === "true" ? new Date() : null
          }
        });
      }
    }

    await auditLog(session, "complete", "Onboarding", organizationId, { planType: selectedPlan.planType, providerMode });
    return Response.redirect(new URL("/dashboard?toast=Onboarding complete", request.url), 303);
  } catch (error) {
    return errorResponse(error);
  }
}
