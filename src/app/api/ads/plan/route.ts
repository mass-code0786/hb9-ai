import { z } from "zod";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData } from "@/lib/request";
import { generateAdPlan } from "@/lib/ai/adsService";

const schema = z.object({
  businessType: z.string().min(2).max(120),
  product: z.string().min(2).max(160),
  targetAudience: z.string().min(2).max(200)
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      businessType: asString(data.businessType),
      product: asString(data.product),
      targetAudience: asString(data.targetAudience)
    });
    const plan = await generateAdPlan(input, organizationId);
    return Response.json({ plan, safeMode: "assist_only_no_publishing" });
  } catch (error) {
    return errorResponse(error);
  }
}
