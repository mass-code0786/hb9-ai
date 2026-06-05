import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { enqueueCampaign } from "@/lib/call-queue";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const leads = [];
    for (let index = 1; index <= 10; index += 1) {
      const phone = `+9188800${String(Date.now()).slice(-4)}${String(index).padStart(2, "0")}`;
      const lead = await prisma.lead.create({
        data: {
          organizationId,
          name: `Demo Campaign Lead ${index}`,
          phone,
          email: `demo-campaign-${index}@example.com`,
          source: "Demo mode",
          consentGiven: true,
          consentText: "Demo mode lead with explicit test consent.",
          consentAt: new Date()
        }
      });
      leads.push(lead);
    }

    let agent = await prisma.aiAgent.findFirst({ where: { organizationId } });
    agent ??= await prisma.aiAgent.create({
      data: {
        organizationId,
        name: "Demo Sales Agent",
        language: "english",
        voiceName: "Demo Voice",
        introScript: "Hi, this is HB9 AI calling about your demo request. Is this a good time?",
        objectionHandlingScript: "No problem, I will keep this short and helpful.",
        closingScript: "Would you like the details on WhatsApp or a callback?",
        followUpTemplate: "Hi {{name}}, thanks for trying the HB9 AI demo."
      }
    });

    const campaign = await prisma.campaign.create({
      data: {
        organizationId,
        name: `Demo Campaign ${new Date().toLocaleString("en-US")}`,
        aiAgentId: agent.id,
        dailyCallLimit: 10,
        callWindowStart: "09:00",
        callWindowEnd: "18:00",
        timezone: "Asia/Kolkata",
        complianceConfirmed: true,
        totalLeads: leads.length,
        campaignLeads: { create: leads.map((lead) => ({ leadId: lead.id })) }
      }
    });

    const summary = await enqueueCampaign(campaign.id);
    await auditLog(session, "run_demo", "Campaign", campaign.id, summary);
    const redirect = new URL(`/dashboard/campaigns/${campaign.id}`, request.url);
    redirect.searchParams.set("toast", "Demo campaign completed with mock calls");
    return Response.redirect(redirect, 303);
  } catch (error) {
    return errorResponse(error);
  }
}
