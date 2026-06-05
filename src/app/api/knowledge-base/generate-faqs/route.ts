import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { generateTrainingItems } from "@/lib/knowledge-base/knowledgeService";

const schema = z.object({
  businessName: z.string().min(1),
  product: z.string().min(1),
  pricing: z.string().optional(),
  objections: z.string().optional()
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      businessName: asString(data.businessName),
      product: asString(data.product),
      pricing: asString(data.pricing) || undefined,
      objections: asString(data.objections) || undefined
    });
    const generated = await generateTrainingItems({ organizationId, ...input });
    await prisma.knowledgeBaseItem.createMany({
      data: generated.map((item) => ({ ...item, organizationId, isActive: true }))
    });
    return responseFor(request, { generated }, "/dashboard/knowledge-base?toast=Training items generated", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
