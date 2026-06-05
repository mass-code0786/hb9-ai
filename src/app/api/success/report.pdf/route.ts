import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { formatMoney, getClientSuccessMetrics } from "@/lib/success/clientSuccess";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const metrics = await getClientSuccessMetrics(organizationId);
    const lines = [
      "HB9 AI ROI Proof Report",
      `Leads generated: ${metrics.totalLeads}`,
      `Calls completed: ${metrics.totalCallsCompleted}`,
      `Hot leads found: ${metrics.hotLeads}`,
      `Proposals sent: ${metrics.proposalsSent}`,
      `Payments collected: ${metrics.paymentsCollected}`,
      `Appointments booked: ${metrics.appointmentsBooked}`,
      `Estimated revenue: ${formatMoney(metrics.estimatedRevenueCents)}`,
      `ROI: ${metrics.roiPercentage}%`,
      "PDF export placeholder: replace this endpoint with branded PDF rendering when final templates are ready."
    ];
    return new Response(lines.join("\n"), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "attachment; filename=hb9-ai-roi-proof-report.pdf"
      }
    });
  } catch (error) {
    return errorResponse(error);
  }
}
