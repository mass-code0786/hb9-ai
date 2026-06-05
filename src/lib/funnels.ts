import { prisma } from "@/lib/prisma";
import { enqueueCampaign } from "@/lib/call-queue";

export const defaultSequenceSteps = [
  { key: "instant", label: "Instant message", delayMinutes: 0 },
  { key: "1_hour", label: "After 1 hour", delayMinutes: 60 },
  { key: "24_hours", label: "After 24 hours", delayMinutes: 1440 },
  { key: "3_days", label: "After 3 days", delayMinutes: 4320 }
];

export async function routeLeadToFunnel(leadId: string, organizationId: string, funnelId?: string | null, triggerCall = true) {
  const funnel = funnelId
    ? await prisma.funnel.findFirst({ where: { id: funnelId, organizationId, isActive: true }, include: { campaign: true, aiAgent: true, sequences: true } })
    : await prisma.funnel.findFirst({ where: { organizationId, isActive: true }, include: { campaign: true, aiAgent: true, sequences: true }, orderBy: { createdAt: "desc" } });
  if (!funnel) return { routed: false };

  const lead = await prisma.lead.update({ where: { id: leadId, organizationId }, data: { funnelId: funnel.id } });

  if (funnel.campaignId) {
    const variantScope = funnel.aiAgentId
      ? [{ campaignId: funnel.campaignId }, { aiAgentId: funnel.aiAgentId }]
      : [{ campaignId: funnel.campaignId }];
    const variants = await prisma.aiScriptVariant.findMany({
      where: {
        organizationId,
        isActive: true,
        OR: variantScope
      },
      orderBy: { createdAt: "asc" }
    });
    const assignedVariant = variants.length ? variants[Math.abs(lead.phone.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0)) % variants.length] : null;
    await prisma.campaignLead.upsert({
      where: { campaignId_leadId: { campaignId: funnel.campaignId, leadId } },
      update: { scriptVariantId: assignedVariant?.id },
      create: { campaignId: funnel.campaignId, leadId, scriptVariantId: assignedVariant?.id }
    });
  }

  await createSequenceMessages(organizationId, leadId, funnel.id, funnel.followUpTemplate);

  if (triggerCall && lead.consentGiven && funnel.campaignId) {
    await enqueueCampaign(funnel.campaignId).catch(() => null);
  }

  return { routed: true, funnelId: funnel.id };
}

export async function createSequenceMessages(organizationId: string, leadId: string, funnelId: string, template: string) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } });
  if (!lead) return;
  const funnel = await prisma.funnel.findUnique({ where: { id: funnelId } });
  const now = Date.now();
  for (const step of defaultSequenceSteps) {
    await prisma.followUpMessage.create({
      data: {
        organizationId,
        leadId,
        campaignId: funnel?.campaignId,
        channel: "whatsapp",
        template,
        message: template.replaceAll("{{name}}", lead.name),
        status: step.delayMinutes === 0 ? "sent" : "pending",
        sentAt: step.delayMinutes === 0 ? new Date() : null,
        scheduledAt: new Date(now + step.delayMinutes * 60_000),
        sequenceStep: step.key
      }
    });
  }
}

export function funnelSuggestion(metrics: { ctr: number; conversionRate: number; interested: number }) {
  if (metrics.ctr < 2) return "change headline";
  if (metrics.conversionRate < 10) return "improve script";
  if (metrics.interested < 5) return "change audience";
  return "increase budget";
}
