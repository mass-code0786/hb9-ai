import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { generateAdCreative, mockOptimization } from "@/lib/ai/adsService";
import { calculateIncomePlan, getIncomeRecommendation } from "@/lib/income-planner";
import { enqueueCampaign } from "@/lib/call-queue";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  incomeTarget: z.coerce.number().positive(),
  businessType: z.string().min(2).max(120)
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const input = schema.parse(await request.json().catch(async () => Object.fromEntries((await request.formData()).entries())));

    const plannerBase = calculateIncomePlan({
      incomeTarget: input.incomeTarget,
      productPrice: 10000,
      profitPerSale: 5000,
      leadToCallRate: 60,
      callToSaleRate: 10,
      costPerLead: 80,
      workingDays: 26,
      preferredPlatform: "Meta"
    });
    const aiRecommendation = await getIncomeRecommendation(plannerBase, organizationId);
    const incomePlan = await prisma.incomePlan.create({
      data: {
        organizationId,
        incomeTarget: plannerBase.incomeTarget,
        productPrice: plannerBase.productPrice,
        profitPerSale: plannerBase.profitPerSale,
        leadToCallRate: plannerBase.leadToCallRate,
        callToSaleRate: plannerBase.callToSaleRate,
        costPerLead: plannerBase.costPerLead,
        workingDays: plannerBase.workingDays,
        preferredPlatform: plannerBase.preferredPlatform,
        requiredSales: plannerBase.requiredSales,
        requiredCalls: plannerBase.requiredCalls,
        requiredLeads: plannerBase.requiredLeads,
        monthlyAdBudget: plannerBase.monthlyAdBudget,
        dailyAdBudget: plannerBase.dailyAdBudget,
        dailyCalls: plannerBase.dailyCalls,
        recommendedPlan: plannerBase.recommendedPlan,
        aiRecommendation
      }
    });

    const agent = await prisma.aiAgent.create({
      data: {
        organizationId,
        name: `${input.businessType} Sales Brain Agent`,
        language: "hinglish",
        voiceName: "Sales Brain",
        introScript: `Hi, this is HB9 AI Platform calling about your ${input.businessType} inquiry. Is this a good time?`,
        objectionHandlingScript: "I understand. I will quickly share the most relevant details and you can decide the next step.",
        closingScript: "Would you like details on WhatsApp or a callback from the team?",
        followUpTemplate: "Hi {{name}}, thanks for speaking with us. Here are the details we discussed."
      }
    });

    const ad = await generateAdCreative({
      businessType: input.businessType,
      product: `${input.businessType} offer`,
      targetAudience: "High-intent prospects"
    }, organizationId);
    const adCreative = await prisma.adCreative.create({
      data: {
        organizationId,
        businessType: input.businessType,
        product: `${input.businessType} offer`,
        targetAudience: "High-intent prospects",
        ...ad,
        budgetSuggestion: `${ad.budgetSuggestion} Planned daily budget: $${Math.ceil(plannerBase.dailyAdBudget)}.`,
        optimization: mockOptimization()
      }
    });

    const campaign = await prisma.campaign.create({
      data: {
        organizationId,
        name: `${input.businessType} Auto Campaign`,
        aiAgentId: agent.id,
        complianceConfirmed: true,
        dailyCallLimit: Math.ceil(plannerBase.dailyCalls),
        totalLeads: 0
      }
    });

    const funnel = await prisma.funnel.create({
      data: {
        organizationId,
        name: `${input.businessType} Auto Funnel`,
        adCreativeId: adCreative.id,
        landingPage: "/demo",
        aiAgentId: agent.id,
        campaignId: campaign.id,
        followUpTemplate: agent.followUpTemplate,
        costPerLeadCents: Math.round(plannerBase.costPerLead * 100),
        costPerConversionCents: Math.round((plannerBase.monthlyAdBudget / Math.max(plannerBase.requiredSales, 1)) * 100),
        requiresAdApproval: true
      }
    });

    await auditLog(session, "auto_setup", "Funnel", funnel.id, { incomePlanId: incomePlan.id, adsRequireApproval: true });
    await enqueueCampaign(campaign.id).catch(() => null);
    return Response.json({ incomePlan, agent, adCreative, campaign, funnel, safety: "Ads generated for approval only. No auto-publishing performed." }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
