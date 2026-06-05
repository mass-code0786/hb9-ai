import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const calls = await prisma.callLog.findMany({
      where: { campaign: { organizationId } },
      include: { lead: true, campaign: { include: { aiAgent: true } } },
      orderBy: { createdAt: "desc" }
    });
    return csvResponse(
      "hb9-ai-call-logs.csv",
      toCsv(calls.map((call) => ({
        leadName: call.lead.name,
        phone: call.phone,
        campaign: call.campaign.name,
        agent: call.campaign.aiAgent.name,
        status: call.status,
        durationSeconds: call.durationSeconds,
        outcome: call.outcome,
        nextAction: call.nextAction,
        scheduledCallbackAt: call.scheduledCallbackAt?.toISOString(),
        aiSummary: call.aiSummary,
        transcriptText: call.transcriptText
      })))
    );
  } catch (error) {
    return errorResponse(error);
  }
}
