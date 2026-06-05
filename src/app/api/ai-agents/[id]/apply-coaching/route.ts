import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { applyAgentSuggestion } from "@/lib/call-review/callReviewService";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const aiAgent = await applyAgentSuggestion(organizationId, id);
    await auditLog(session, "update", "AiAgent", id, { source: "call_coaching" });
    return responseFor(request, { aiAgent }, "/dashboard/ai-agents?toast=Coaching suggestion applied");
  } catch (error) {
    return errorResponse(error);
  }
}
