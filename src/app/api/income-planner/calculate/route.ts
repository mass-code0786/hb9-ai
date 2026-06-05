import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { calculateIncomePlan, getIncomeRecommendation } from "@/lib/income-planner";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  incomeTarget: z.coerce.number().positive(),
  productPrice: z.coerce.number().positive(),
  profitPerSale: z.coerce.number().positive(),
  leadToCallRate: z.coerce.number().positive().max(100),
  callToSaleRate: z.coerce.number().positive().max(100),
  costPerLead: z.coerce.number().positive(),
  workingDays: z.coerce.number().int().positive().max(31),
  preferredPlatform: z.enum(["Meta", "Google", "Both"])
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      incomeTarget: asString(data.incomeTarget),
      productPrice: asString(data.productPrice),
      profitPerSale: asString(data.profitPerSale),
      leadToCallRate: asString(data.leadToCallRate),
      callToSaleRate: asString(data.callToSaleRate),
      costPerLead: asString(data.costPerLead),
      workingDays: asString(data.workingDays),
      preferredPlatform: asString(data.preferredPlatform, "Meta")
    });
    const calculated = calculateIncomePlan(input);
    const aiRecommendation = await getIncomeRecommendation(calculated, organizationId);
    const saved = await prisma.incomePlan.create({
      data: {
        organizationId,
        ...input,
        requiredSales: calculated.requiredSales,
        requiredCalls: calculated.requiredCalls,
        requiredLeads: calculated.requiredLeads,
        monthlyAdBudget: calculated.monthlyAdBudget,
        dailyAdBudget: calculated.dailyAdBudget,
        dailyCalls: calculated.dailyCalls,
        recommendedPlan: calculated.recommendedPlan,
        aiRecommendation
      }
    });
    await auditLog(session, "calculate", "IncomePlan", saved.id, { recommendedPlan: calculated.recommendedPlan });
    return responseFor(request, { plan: saved, expectedRoi: calculated.expectedRoi }, `/dashboard/income-planner?planId=${saved.id}&toast=Income plan saved`, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
