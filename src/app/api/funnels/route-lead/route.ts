import { z } from "zod";
import { requireOrganization } from "@/lib/auth";
import { routeLeadToFunnel } from "@/lib/funnels";
import { asString, readRequestData } from "@/lib/request";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  leadId: z.string().min(1),
  funnelId: z.string().optional()
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({ leadId: asString(data.leadId), funnelId: asString(data.funnelId) || undefined });
    const result = await routeLeadToFunnel(input.leadId, organizationId, input.funnelId);
    return Response.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}
