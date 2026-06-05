import type { Notification } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const preferenceByType: Array<{ match: RegExp; field: keyof PushPreferenceSelect }> = [
  { match: /hot_lead|new_interested_lead/i, field: "hotLeadPushAlerts" },
  { match: /payment/i, field: "paymentPushAlerts" },
  { match: /appointment/i, field: "appointmentPushAlerts" },
  { match: /campaign/i, field: "campaignPushAlerts" },
  { match: /team_|handoff|inbox/i, field: "teamInboxPushAlerts" }
];

type PushPreferenceSelect = {
  hotLeadPushAlerts: boolean;
  paymentPushAlerts: boolean;
  appointmentPushAlerts: boolean;
  campaignPushAlerts: boolean;
  teamInboxPushAlerts: boolean;
};

type BrowserSubscription = {
  endpoint?: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
};

export function hasRealPushConfig() {
  return Boolean(process.env.WEB_PUSH_PUBLIC_KEY && process.env.WEB_PUSH_PRIVATE_KEY && process.env.WEB_PUSH_SUBJECT);
}

export function getVapidPublicKey() {
  return process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY || process.env.WEB_PUSH_PUBLIC_KEY || "";
}

export async function savePushSubscription(input: {
  organizationId: string;
  userId?: string | null;
  subscription?: BrowserSubscription;
  userAgent?: string | null;
}) {
  const endpoint = input.subscription?.endpoint || `mock:${input.organizationId}:${input.userId || "team"}:${Date.now()}`;
  return prisma.pushSubscription.upsert({
    where: { endpoint },
    update: {
      organizationId: input.organizationId,
      userId: input.userId || undefined,
      p256dh: input.subscription?.keys?.p256dh,
      auth: input.subscription?.keys?.auth,
      userAgent: input.userAgent || undefined,
      enabled: true,
      mock: !hasRealPushConfig()
    },
    create: {
      organizationId: input.organizationId,
      userId: input.userId || undefined,
      endpoint,
      p256dh: input.subscription?.keys?.p256dh,
      auth: input.subscription?.keys?.auth,
      userAgent: input.userAgent || undefined,
      mock: !hasRealPushConfig()
    }
  });
}

export async function sendPushForNotification(notification: Notification) {
  if (!await isEnabledForType(notification.organizationId, notification.type)) {
    return { mode: "disabled", sent: 0 };
  }

  const subscriptions = await prisma.pushSubscription.findMany({
    where: { organizationId: notification.organizationId, enabled: true }
  });
  if (subscriptions.length === 0) return { mode: "none", sent: 0 };

  const payload = {
    title: notification.title,
    message: notification.message,
    type: notification.type,
    url: "/dashboard/notifications"
  };

  if (!hasRealPushConfig()) {
    await prisma.pushSubscription.updateMany({
      where: { id: { in: subscriptions.map((item) => item.id) } },
      data: { mock: true, lastSentAt: new Date() }
    });
    console.info("Mock push notification", payload);
    return { mode: "mock", sent: subscriptions.length };
  }

  const webPush = loadWebPush();
  if (!webPush) {
    console.info("Real push keys configured; install web-push to deliver browser pushes", payload);
    return { mode: "configured", sent: 0 };
  }

  webPush.setVapidDetails(process.env.WEB_PUSH_SUBJECT, process.env.WEB_PUSH_PUBLIC_KEY, process.env.WEB_PUSH_PRIVATE_KEY);
  const results = await Promise.allSettled(subscriptions.map((item) => webPush.sendNotification({
    endpoint: item.endpoint,
    keys: { p256dh: item.p256dh, auth: item.auth }
  }, JSON.stringify(payload))));
  const sentIds = subscriptions.filter((_, index) => results[index].status === "fulfilled").map((item) => item.id);
  if (sentIds.length > 0) {
    await prisma.pushSubscription.updateMany({
      where: { id: { in: sentIds } },
      data: { lastSentAt: new Date(), mock: false }
    });
  }
  return { mode: "web-push", sent: sentIds.length };
}

async function isEnabledForType(organizationId: string, type: string) {
  const organization = await prisma.organization.findUnique({
    where: { id: organizationId },
    select: {
      hotLeadPushAlerts: true,
      paymentPushAlerts: true,
      appointmentPushAlerts: true,
      campaignPushAlerts: true,
      teamInboxPushAlerts: true
    }
  });
  if (!organization) return false;
  const preference = preferenceByType.find((item) => item.match.test(type));
  return preference ? organization[preference.field] : true;
}

function loadWebPush() {
  try {
    const require = eval("require") as NodeRequire;
    const packageName = "web" + "-push";
    return require(packageName) as {
      setVapidDetails: (subject?: string, publicKey?: string, privateKey?: string) => void;
      sendNotification: (subscription: { endpoint: string; keys: { p256dh: string | null; auth: string | null } }, payload: string) => Promise<unknown>;
    };
  } catch {
    return null;
  }
}
