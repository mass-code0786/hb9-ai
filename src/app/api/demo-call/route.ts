import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { getCallingProvider } from "@/lib/calling/providerFactory";
import { generateResponse } from "@/lib/ai/aiConversationService";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { errorResponse } from "@/lib/api";
import { readRequestData, asString } from "@/lib/request";
import { sendDemoFollowUpEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { reviewAndPersistCall } from "@/lib/call-review/callReviewService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

const schema = z.object({
  name: z.string().min(2),
  phone: z.string().min(6),
  businessType: z.string().min(2),
  consentGiven: z.literal("true")
});

export async function POST(request: Request) {
  try {
    const { data } = await readRequestData(request);
    const input = schema.parse({
      name: asString(data.name),
      phone: asString(data.phone),
      businessType: asString(data.businessType),
      consentGiven: asString(data.consentGiven)
    });
    const organization = await prisma.organization.upsert({
      where: { id: "public-demo-org" },
      update: {},
      create: { id: "public-demo-org", name: "Public Demo", companyName: "HB9 AI Demo", businessType: "Demo", monthlyLimit: 100000 }
    });
    const agent = await prisma.aiAgent.upsert({
      where: { id: "public-demo-agent" },
      update: {},
      create: {
        id: "public-demo-agent",
        organizationId: organization.id,
        name: "HB9 Demo Agent",
        language: "english",
        voiceName: "Demo",
        introScript: `Hi ${input.name}, this is HB9 AI calling about your ${input.businessType} demo request.`,
        objectionHandlingScript: "I will keep this brief and only explain how consent-based AI calls work.",
        closingScript: "Would you like the product link or a callback?",
        followUpTemplate: "Hi {{name}}, here is your HB9 AI demo link."
      }
    });
    const lead = await prisma.lead.create({
      data: {
        organizationId: organization.id,
        name: input.name,
        phone: input.phone,
        source: "Public demo call",
        consentGiven: true,
        consentText: "Public demo form consent",
        consentAt: new Date()
      }
    });
    await sendDemoFollowUpEmail(`${lead.phone}@demo.local`, organization.id);
    const campaign = await prisma.campaign.create({
      data: { organizationId: organization.id, name: "Public Demo Call", aiAgentId: agent.id, complianceConfirmed: true, totalLeads: 1, queuedCount: 1 }
    });
    const provider = await getCallingProvider(organization.id);
    const callResult = await provider.makeCall(lead.phone, campaign.id, lead.id);
    const ai = callResult.status === "answered"
      ? await generateResponse(callResult.transcript || "Demo lead answered and asked for product details.", agent, [], organization.id, lead)
      : null;
    const call = await prisma.callLog.create({
      data: {
        leadId: lead.id,
        campaignId: campaign.id,
        phone: lead.phone,
        status: callResult.status === "answered" ? "completed" : callResult.status,
        durationSeconds: callResult.duration,
        recordingUrl: callResult.recordingUrl,
        transcriptText: ai?.transcript,
        aiSummary: ai?.summary,
        outcome: ai?.intent || callResult.status,
        nextAction: ai?.nextAction,
        scheduledCallbackAt: ai?.scheduledCallbackAt,
        ...(ai?.transcript ? { transcript: { create: { text: ai.transcript, turns: ai.transcript.split("\n") } } } : {})
      }
    });
    if (ai) await reviewAndPersistCall(call.id);
    await prisma.organization.update({ where: { id: organization.id }, data: { demoCallCompleted: true } });
    await addInboxMessage({
      organizationId: organization.id,
      leadId: lead.id,
      channel: "call",
      senderType: "system",
      messageText: `Demo call ${call.outcome}: ${ai?.summary || callResult.status}`,
      status: "pending",
      metadata: { callLogId: call.id }
    });
    await createNotification(organization.id, "demo_call_completed", "Demo call completed", "A demo call was completed and transcript is available.");
    if (ai?.intent === "interested" || ai?.intent === "callback") {
      const message = agent.followUpTemplate.replaceAll("{{name}}", lead.name);
      const sent = await (await getMessagingProvider(organization.id)).sendMessage(lead.phone, message);
      await prisma.followUpMessage.create({ data: { organizationId: organization.id, leadId: lead.id, campaignId: campaign.id, callLogId: call.id, channel: "whatsapp", template: agent.followUpTemplate, message, status: sent.status, sentAt: sent.status === "sent" ? new Date() : null } });
      await addInboxMessage({
        organizationId: organization.id,
        leadId: lead.id,
        channel: "whatsapp",
        senderType: "team",
        messageText: message,
        status: "pending",
        metadata: { source: "demo_followup", providerStatus: sent.status }
      });
    }
    return Response.redirect(new URL(`/demo-call/result/${call.id}`, request.url), 303);
  } catch (error) {
    return errorResponse(error);
  }
}
