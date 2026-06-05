import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { generateAdCreative, mockOptimization } from "@/lib/ai/adsService";

const schema = z.object({
  businessType: z.string().min(2).max(120),
  product: z.string().min(2).max(160),
  targetAudience: z.string().min(2).max(200)
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      businessType: asString(data.businessType),
      product: asString(data.product),
      targetAudience: asString(data.targetAudience)
    });
    const creative = await generateAdCreative(input, organizationId);
    const optimization = mockOptimization();
    const saved = await prisma.adCreative.create({
      data: {
        organizationId,
        ...input,
        ...creative,
        optimization
      }
    });
    await auditLog(session, "generate", "AdCreative", saved.id, { safeMode: true });
    return responseFor(request, { ad: saved, safeMode: "assist_only_no_publishing" }, "/dashboard/ads?toast=Ad creative generated", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
