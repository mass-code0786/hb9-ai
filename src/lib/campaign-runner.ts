import { CallStatus, LeadStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { generateResponse } from "@/lib/ai/aiConversationService";
import { getCallingProvider } from "@/lib/calling/providerFactory";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { createNotification } from "@/lib/notifications";
import { analyzeLeadTranscript, applySmartLeadActions } from "@/lib/sales-brain";
import { createAndSendProposal } from "@/lib/proposals/proposalService";
import { autoBookIfEnabled } from "@/lib/appointments/appointmentService";
import { createHandoff } from "@/lib/team-inbox/handoffService";
import { reviewAndPersistCall } from "@/lib/call-review/callReviewService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";
import { deductManagedAiCallCost, hasManagedWalletBalance } from "@/lib/managed-wallet";

export type CampaignStartSummary = {
  totalSelectedLeads: number;
  consentLeads: number;
  dndSkipped: number;
  duplicateSkipped: number;
  queuedLeads: number;
  ineligibleSkipped: number;
  skippedLeads: Array<{ leadId: string; name: string; phone: string; reason: string }>;
};

type CampaignWithExecutionData = Prisma.CampaignGetPayload<{
  include: {
    aiAgent: true;
    organization: true;
    campaignLeads: { include: { lead: true } };
  };
}>;

async function buildStartSummary(campaignId: string): Promise<{
  campaign: CampaignWithExecutionData;
  eligibleLeadIds: string[];
  summary: CampaignStartSummary;
}> {
  const campaign = await prisma.campaign.findUnique({
    where: { id: campaignId },
    include: {
      aiAgent: true,
      organization: true,
      campaignLeads: { include: { lead: true } }
    }
  });

  if (!campaign) throw new Error("Campaign not found");
  if (!campaign.complianceConfirmed) {
    throw new Error("Consent compliance must be confirmed before starting a campaign");
  }

  const dndNumbers = await prisma.dndNumber.findMany({
    where: { organizationId: campaign.organizationId },
    select: { phone: true }
  });
  const dndSet = new Set(dndNumbers.map((item) => item.phone));
  const seenPhones = new Set<string>();
  const eligibleLeadIds: string[] = [];
  const skippedLeads: CampaignStartSummary["skippedLeads"] = [];
  let consentLeads = 0;
  let dndSkipped = 0;
  let duplicateSkipped = 0;
  let ineligibleSkipped = 0;

  for (const item of campaign.campaignLeads) {
    const lead = item.lead;
    if (lead.consentGiven) consentLeads += 1;

    let reason = "";
    if (seenPhones.has(lead.phone)) {
      reason = "Duplicate phone in selected leads";
      duplicateSkipped += 1;
    } else if (dndSet.has(lead.phone) || lead.status === "dnd") {
      reason = "Phone is on DND list";
      dndSkipped += 1;
    } else if (!lead.consentGiven) {
      reason = "Consent missing";
      ineligibleSkipped += 1;
    } else if (lead.status === "converted") {
      reason = "Lead already converted";
      ineligibleSkipped += 1;
    }

    seenPhones.add(lead.phone);

    if (reason) {
      skippedLeads.push({ leadId: lead.id, name: lead.name, phone: lead.phone, reason });
    } else {
      eligibleLeadIds.push(lead.id);
    }
  }

  const limitedEligibleLeadIds = eligibleLeadIds.slice(0, campaign.dailyCallLimit);
  for (const leadId of eligibleLeadIds.slice(campaign.dailyCallLimit)) {
    const lead = campaign.campaignLeads.find((item) => item.leadId === leadId)?.lead;
    if (lead) skippedLeads.push({ leadId: lead.id, name: lead.name, phone: lead.phone, reason: "Daily call limit reached" });
  }

  const summary = {
    totalSelectedLeads: campaign.campaignLeads.length,
    consentLeads,
    dndSkipped,
    duplicateSkipped,
    queuedLeads: limitedEligibleLeadIds.length,
    ineligibleSkipped,
    skippedLeads
  };

  if (summary.queuedLeads === 0) {
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        totalLeads: summary.totalSelectedLeads,
        queuedCount: 0,
        skippedSummary: summary as unknown as Prisma.InputJsonValue
      }
    });
    throw new Error("No eligible consent-based leads available to queue");
  }

  return { campaign, eligibleLeadIds: limitedEligibleLeadIds, summary };
}

function isWithinCallWindow(start: string, end: string) {
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const [startHour = 0, startMinute = 0] = start.split(":").map(Number);
  const [endHour = 23, endMinute = 59] = end.split(":").map(Number);
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;
  return minutes >= startMinutes && minutes <= endMinutes;
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function makeCallWithRetry(organizationId: string, phone: string, campaignId: string, leadId: string) {
  const provider = await getCallingProvider(organizationId);
  let last = await provider.makeCall(phone, campaignId, leadId);
  for (let attempt = 1; attempt <= 2 && last.status === "failed"; attempt += 1) {
    await wait(500);
    last = await provider.makeCall(phone, campaignId, leadId);
  }
  return last;
}

export async function runMockCampaign(campaignId: string) {
  const { campaign, eligibleLeadIds, summary } = await buildStartSummary(campaignId);
  const eligible = campaign.campaignLeads.map((item) => item.lead).filter((lead) => eligibleLeadIds.includes(lead.id));
  const organization = await prisma.organization.findUnique({ where: { id: campaign.organizationId } });
  if (!organization) throw new Error("Organization not found");
  if (!(await hasManagedWalletBalance(organization.id))) throw new Error("Managed API wallet balance is insufficient");
  if (!isWithinCallWindow(campaign.callWindowStart, campaign.callWindowEnd)) {
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: { status: "paused", skippedSummary: { ...summary, outsideCallWindow: true } as unknown as Prisma.InputJsonValue }
    });
    throw new Error("Outside configured call window");
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: {
      status: "running",
      startedAt: new Date(),
      totalLeads: summary.totalSelectedLeads,
      queuedCount: summary.queuedLeads,
      completedCount: 0,
      failedCount: 0,
      interestedCount: 0,
      callbackCount: 0,
      notInterestedCount: 0,
      skippedSummary: summary as unknown as Prisma.InputJsonValue
    }
  });

  for (const lead of eligible) {
    const usage = await prisma.organization.findUnique({ where: { id: campaign.organizationId }, select: { totalCallsUsed: true, monthlyLimit: true, providerMode: true } });
    if (!usage || !(await hasManagedWalletBalance(campaign.organizationId))) {
      await prisma.campaign.update({ where: { id: campaign.id }, data: { status: "paused" } });
      break;
    }

    await prisma.lead.update({ where: { id: lead.id }, data: { status: "calling" } });
    const call = await prisma.callLog.create({
      data: {
        leadId: lead.id,
        campaignId: campaign.id,
        phone: lead.phone,
        status: "ringing"
      }
    });

    const providerResult = await makeCallWithRetry(campaign.organizationId, lead.phone, campaign.id, lead.id);
    await deductManagedAiCallCost(campaign.organizationId);
    await prisma.organization.update({ where: { id: campaign.organizationId }, data: { totalCallsUsed: { increment: 1 } } });

    if (providerResult.status !== "answered") {
      const callStatus = providerResult.status as CallStatus;
      const leadStatus = providerResult.status === "no_answer" ? LeadStatus.no_answer : LeadStatus.failed;
      await prisma.callLog.update({
        where: { id: call.id },
        data: {
          status: callStatus,
          durationSeconds: providerResult.duration,
          recordingUrl: providerResult.recordingUrl,
          outcome: providerResult.status
        }
      });
      await prisma.lead.update({ where: { id: lead.id }, data: { status: leadStatus } });
      await prisma.campaign.update({
        where: { id: campaign.id },
        data: {
          completedCount: { increment: 1 },
          failedCount: { increment: 1 }
        }
      });
      continue;
    }

    const aiResult = await generateResponse(providerResult.transcript || "The lead answered and asked for details.", campaign.aiAgent, [], campaign.organizationId, lead);
    const leadStatus =
      aiResult.intent === "interested"
        ? LeadStatus.interested
        : aiResult.intent === "callback"
          ? LeadStatus.callback
          : LeadStatus.not_interested;

    await prisma.callLog.update({
      where: { id: call.id },
      data: {
        status: "completed",
        durationSeconds: providerResult.duration,
        recordingUrl: providerResult.recordingUrl,
        transcriptText: aiResult.transcript,
        aiSummary: aiResult.summary,
        outcome: aiResult.intent,
        nextAction: aiResult.nextAction,
        scheduledCallbackAt: aiResult.scheduledCallbackAt,
        voiceMetadata: {
          voiceProvider: campaign.aiAgent.voiceProvider !== "mock" && !campaign.aiAgent.voiceConsentGiven ? "mock" : campaign.aiAgent.voiceProvider,
          requestedVoiceProvider: campaign.aiAgent.voiceProvider,
          voiceId: campaign.aiAgent.voiceProvider !== "mock" && !campaign.aiAgent.voiceConsentGiven ? null : campaign.aiAgent.voiceId,
          voiceStyle: campaign.aiAgent.voiceStyle,
          speechSpeed: campaign.aiAgent.speechSpeed,
          consentGiven: campaign.aiAgent.voiceConsentGiven,
          customVoiceBlocked: campaign.aiAgent.voiceProvider !== "mock" && !campaign.aiAgent.voiceConsentGiven
        } as Prisma.InputJsonValue,
        transcript: {
          create: {
            text: aiResult.transcript,
            turns: aiResult.transcript.split("\n")
          }
        }
      }
    });
    await reviewAndPersistCall(call.id);
    await addInboxMessage({
      organizationId: campaign.organizationId,
      leadId: lead.id,
      channel: "call",
      senderType: "system",
      messageText: `Call completed: ${aiResult.summary}`,
      status: "pending",
      metadata: { callLogId: call.id, outcome: aiResult.intent, nextAction: aiResult.nextAction }
    });

    await prisma.lead.update({ where: { id: lead.id }, data: { status: leadStatus } });
    const intelligence = await analyzeLeadTranscript({
      organizationId: campaign.organizationId,
      transcript: aiResult.transcript,
      summary: aiResult.summary,
      outcome: aiResult.intent
    });
    await applySmartLeadActions({
      organizationId: campaign.organizationId,
      leadId: lead.id,
      campaignId: campaign.id,
      callLogId: call.id,
      intelligence,
      template: campaign.aiAgent.followUpTemplate
    });
    if (intelligence.leadTemperature === "hot" || aiResult.intent === "interested") {
      await createAndSendProposal({
        lead,
        campaign,
        aiAgent: campaign.aiAgent,
        callLogId: call.id
      });
    }
    if (aiResult.intent === "interested") {
      await createNotification(campaign.organizationId, "new_interested_lead", "New interested lead", `${lead.name} is interested after the AI call.`);
      await createHandoff({
        organizationId: campaign.organizationId,
        leadId: lead.id,
        callLogId: call.id,
        source: "call",
        priority: "high",
        title: `Interested lead: ${lead.name}`,
        summary: aiResult.summary,
        nextAction: aiResult.nextAction || "Human follow-up required."
      });
    }
    await prisma.campaign.update({
      where: { id: campaign.id },
      data: {
        completedCount: { increment: 1 },
        interestedCount: aiResult.intent === "interested" ? { increment: 1 } : undefined,
        callbackCount: aiResult.intent === "callback" ? { increment: 1 } : undefined,
        notInterestedCount: aiResult.intent === "not_interested" ? { increment: 1 } : undefined
      }
    });

    if (aiResult.intent === "interested" || aiResult.intent === "callback") {
      const message = aiResult.intent === "interested"
        ? campaign.aiAgent.followUpTemplate.replaceAll("{{name}}", lead.name)
        : `Hi ${lead.name}, this is your callback reminder from HB9 AI.`;
      const followUp = await prisma.followUpMessage.create({
        data: {
          organizationId: campaign.organizationId,
          leadId: lead.id,
          campaignId: campaign.id,
          callLogId: call.id,
          channel: aiResult.intent === "interested" ? "whatsapp" : "sms",
          template: campaign.aiAgent.followUpTemplate,
          message,
          status: "pending"
        }
      });
      const messaging = await getMessagingProvider(campaign.organizationId);
      const sent = await messaging.sendMessage(lead.phone, message);
      await prisma.followUpMessage.update({
        where: { id: followUp.id },
        data: { status: sent.status, sentAt: sent.status === "sent" ? new Date() : null }
      });
      await addInboxMessage({
        organizationId: campaign.organizationId,
        leadId: lead.id,
        channel: aiResult.intent === "interested" ? "whatsapp" : "sms",
        senderType: "team",
        messageText: message,
        status: "pending",
        metadata: { followUpMessageId: followUp.id, providerStatus: sent.status }
      });
      if (aiResult.intent === "callback") {
        await prisma.followUpTask.create({
          data: {
            organizationId: campaign.organizationId,
            leadId: lead.id,
            title: `Scheduled callback: ${lead.name}`,
            description: aiResult.nextAction,
            dueAt: aiResult.scheduledCallbackAt || new Date(Date.now() + 24 * 60 * 60_000)
          }
        });
        await autoBookIfEnabled({
          organization: campaign.organization,
          lead,
          campaignId: campaign.id,
          callLogId: call.id,
          title: `Callback demo with ${lead.name}`,
          notes: aiResult.nextAction
        });
      }
    }

    await wait(2000 + Math.floor(Math.random() * 3000));
  }

  await prisma.campaign.update({
    where: { id: campaign.id },
    data: { status: "completed" }
  });
  await createNotification(campaign.organizationId, "campaign_completed", "Campaign completed", `${campaign.name} has finished processing eligible leads.`);

  return summary;
}
