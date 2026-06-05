import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const messages = await prisma.followUpMessage.findMany({
      where: { organizationId },
      include: { lead: true, campaign: true, callLog: true },
      orderBy: { createdAt: "desc" }
    });
    return csvResponse(
      "hb9-ai-follow-ups.csv",
      toCsv(messages.map((message) => ({
        leadName: message.lead.name,
        phone: message.lead.phone,
        campaign: message.campaign?.name,
        channel: message.channel,
        status: message.status,
        outcome: message.callLog?.outcome,
        scheduledCallbackAt: message.callLog?.scheduledCallbackAt?.toISOString(),
        message: message.message
      })))
    );
  } catch (error) {
    return errorResponse(error);
  }
}
