import { prisma } from "@/lib/prisma";
import { sendPushForNotification } from "@/lib/push";

export async function createNotification(
  organizationId: string,
  type: string,
  title: string,
  message: string,
  channels: string[] = ["in_app"]
) {
  const notification = await prisma.notification.create({ data: { organizationId, type, title, message, channels } });
  if (channels.includes("push") || isPushWorthy(type)) {
    await sendPushForNotification(notification).catch((error) => console.error("Push notification failed", error));
  }
  return notification;
}

function isPushWorthy(type: string) {
  return /hot_lead|new_interested_lead|payment|appointment|campaign|team_|handoff|inbox/i.test(type);
}

export async function ensureUsageNotifications(organizationId: string) {
  const org = await prisma.organization.findUnique({ where: { id: organizationId }, select: { totalCallsUsed: true, monthlyLimit: true, providerMode: true } });
  if (!org || org.monthlyLimit === 0) return;
  if (org.providerMode === "bring_your_own_keys") return;
  const usageRatio = org.totalCallsUsed / org.monthlyLimit;
  if (usageRatio >= 0.9) {
    await createNotification(organizationId, "usage_limit_near", "Usage limit near", "Your AI calling usage is above 90%. Upgrade or reset usage to continue safely.", ["in_app", "email"]);
  }
}

export async function ensurePerformanceNotifications(organizationId: string) {
  const [hotLeads, completedCalls, convertedLeads] = await Promise.all([
    prisma.lead.count({ where: { organizationId, leadTemperature: "hot" } }),
    prisma.callLog.count({ where: { campaign: { organizationId }, status: "completed" } }),
    prisma.lead.count({ where: { organizationId, status: "converted" } })
  ]);

  const conversionRate = completedCalls ? convertedLeads / completedCalls : 0;
  if (hotLeads > 0) {
    await createNotification(organizationId, "hot_lead", "New hot lead", `${hotLeads} hot leads are ready for immediate follow-up.`, ["in_app", "telegram", "email", "push"]);
  }
  if (conversionRate >= 0.25) {
    await createNotification(organizationId, "high_conversion", "High conversion", `Conversion is running at ${Math.round(conversionRate * 100)}%.`, ["in_app", "telegram"]);
  }
  if (completedCalls >= 10 && conversionRate < 0.05) {
    await createNotification(organizationId, "low_performance", "Low performance warning", "Calls are completing but conversions are low. Review script and retarget cold leads.", ["in_app", "email"]);
  }
}
