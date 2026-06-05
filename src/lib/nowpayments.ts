import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { getPlan, type ProviderMode } from "@/lib/plans";
import { decryptSecret } from "@/lib/security/crypto";

export const nowPaymentsCurrency = "usdtbsc";
export const nowPaymentsNetwork = "BEP20";
export const nowPaymentsStatuses = ["waiting", "confirming", "confirmed", "finished", "failed", "expired"] as const;

export type NowPaymentsStatus = (typeof nowPaymentsStatuses)[number];

type CreateNowPaymentResponse = {
  payment_id?: string | number;
  payment_status?: string;
  pay_address?: string;
  pay_amount?: string | number;
  price_amount?: string | number;
  price_currency?: string;
  pay_currency?: string;
  order_id?: string;
};

async function apiKey() {
  const setting = await prisma.platformSetting.findUnique({ where: { key: "nowPaymentsApiKey" } });
  const key = decryptSecret(setting?.encryptedValue) || process.env.NOWPAYMENTS_API_KEY;
  if (!key) throw new Error("NOWPAYMENTS_API_KEY is not configured");
  return key;
}

function appUrl(requestUrl: string) {
  return (process.env.NEXT_PUBLIC_APP_URL || new URL(requestUrl).origin).replace(/\/$/, "");
}

function qrCodeUrl(address?: string | null, amount?: string | null) {
  if (!address) return null;
  const payload = amount ? `USDT:${address}?amount=${amount}` : address;
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(payload)}`;
}

export function normalizeNowPaymentsStatus(status?: string | null): NowPaymentsStatus {
  return nowPaymentsStatuses.includes(status as NowPaymentsStatus) ? status as NowPaymentsStatus : "waiting";
}

export async function createSubscriptionPayment(input: {
  organizationId: string;
  planType: string;
  providerMode: ProviderMode;
  requestUrl: string;
}) {
  const plan = getPlan(input.planType, input.providerMode);
  const orderId = `HB9-LICENSE-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const description = `${plan.name} one-time license`;
  const callbackUrl = `${appUrl(input.requestUrl)}/api/nowpayments/webhook`;
  const payment = await prisma.paymentHistory.create({
    data: {
      organizationId: input.organizationId,
      planType: plan.planType,
      providerMode: input.providerMode,
      paymentType: "license",
      amountUsdCents: plan.priceCents,
      orderId,
      description,
      payCurrency: nowPaymentsCurrency,
      network: nowPaymentsNetwork,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    }
  });

  const response = await fetch("https://api.nowpayments.io/v1/payment", {
    method: "POST",
    headers: {
      "x-api-key": await apiKey(),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      price_amount: plan.priceCents / 100,
      price_currency: "usd",
      pay_currency: nowPaymentsCurrency,
      order_id: orderId,
      order_description: description,
      ipn_callback_url: callbackUrl
    })
  });

  const payload = await response.json().catch(() => ({})) as CreateNowPaymentResponse & { message?: string };
  if (!response.ok) {
    await prisma.paymentHistory.update({
      where: { id: payment.id },
      data: { status: "failed", rawPayload: payload as Prisma.InputJsonValue }
    });
    throw new Error(payload.message || "NOWPayments payment creation failed");
  }

  return prisma.paymentHistory.update({
    where: { id: payment.id },
    data: {
      nowPaymentsPaymentId: payload.payment_id ? String(payload.payment_id) : null,
      status: normalizeNowPaymentsStatus(payload.payment_status),
      depositAddress: payload.pay_address || null,
      payAmount: payload.pay_amount !== undefined ? String(payload.pay_amount) : null,
      priceCurrency: payload.price_currency || "usd",
      payCurrency: payload.pay_currency || nowPaymentsCurrency,
      qrCodeUrl: qrCodeUrl(payload.pay_address, payload.pay_amount !== undefined ? String(payload.pay_amount) : null),
      rawPayload: payload as Prisma.InputJsonValue
    }
  });
}

export async function createWalletRechargePayment(input: { organizationId: string; amountUsdCents: number; requestUrl: string }) {
  const orderId = `HB9-WALLET-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const description = "HB9 AI managed API wallet recharge";
  const callbackUrl = `${appUrl(input.requestUrl)}/api/nowpayments/webhook`;
  const payment = await prisma.paymentHistory.create({
    data: {
      organizationId: input.organizationId,
      planType: "wallet",
      providerMode: "zenith_managed",
      paymentType: "wallet_recharge",
      amountUsdCents: input.amountUsdCents,
      orderId,
      description,
      payCurrency: nowPaymentsCurrency,
      network: nowPaymentsNetwork,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    }
  });
  const response = await fetch("https://api.nowpayments.io/v1/payment", {
    method: "POST",
    headers: { "x-api-key": await apiKey(), "Content-Type": "application/json" },
    body: JSON.stringify({ price_amount: input.amountUsdCents / 100, price_currency: "usd", pay_currency: nowPaymentsCurrency, order_id: orderId, order_description: description, ipn_callback_url: callbackUrl })
  });
  const payload = await response.json().catch(() => ({})) as CreateNowPaymentResponse & { message?: string };
  if (!response.ok) {
    await prisma.paymentHistory.update({ where: { id: payment.id }, data: { status: "failed", rawPayload: payload as Prisma.InputJsonValue } });
    throw new Error(payload.message || "NOWPayments payment creation failed");
  }
  return prisma.paymentHistory.update({
    where: { id: payment.id },
    data: {
      nowPaymentsPaymentId: payload.payment_id ? String(payload.payment_id) : null,
      status: normalizeNowPaymentsStatus(payload.payment_status),
      depositAddress: payload.pay_address || null,
      payAmount: payload.pay_amount !== undefined ? String(payload.pay_amount) : null,
      priceCurrency: payload.price_currency || "usd",
      payCurrency: payload.pay_currency || nowPaymentsCurrency,
      qrCodeUrl: qrCodeUrl(payload.pay_address, payload.pay_amount !== undefined ? String(payload.pay_amount) : null),
      rawPayload: payload as Prisma.InputJsonValue
    }
  });
}

export async function verifyNowPaymentsSignature(rawBody: string, signature: string | null) {
  const setting = await prisma.platformSetting.findUnique({ where: { key: "nowPaymentsIpnSecret" } });
  const secret = decryptSecret(setting?.encryptedValue) || process.env.NOWPAYMENTS_IPN_SECRET;
  if (!secret || !signature) return false;
  const parsed = JSON.parse(rawBody) as Record<string, unknown>;
  const sortedBody = JSON.stringify(sortObject(parsed));
  const digest = crypto.createHmac("sha512", secret).update(sortedBody).digest("hex");
  const expected = Buffer.from(digest);
  const received = Buffer.from(signature);
  return expected.length === received.length && crypto.timingSafeEqual(expected, received);
}

function sortObject(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortObject);
  if (!value || typeof value !== "object") return value;
  return Object.keys(value as Record<string, unknown>)
    .sort()
    .reduce<Record<string, unknown>>((acc, key) => {
      acc[key] = sortObject((value as Record<string, unknown>)[key]);
      return acc;
    }, {});
}

export async function handleNowPaymentsWebhook(payload: Record<string, unknown>) {
  const paymentId = payload.payment_id ? String(payload.payment_id) : "";
  const orderId = payload.order_id ? String(payload.order_id) : "";
  const status = normalizeNowPaymentsStatus(String(payload.payment_status || ""));
  const payment = await prisma.paymentHistory.findFirst({
    where: paymentId ? { nowPaymentsPaymentId: paymentId } : { orderId },
    include: { organization: true }
  });
  if (!payment) return null;

  const updated = await prisma.paymentHistory.update({
    where: { id: payment.id },
    data: {
      status,
      payAmount: payload.pay_amount !== undefined ? String(payload.pay_amount) : payment.payAmount,
      depositAddress: payload.pay_address ? String(payload.pay_address) : payment.depositAddress,
      rawPayload: payload as Prisma.InputJsonValue,
      confirmedAt: status === "confirmed" && !payment.confirmedAt ? new Date() : payment.confirmedAt,
      finishedAt: status === "finished" && !payment.finishedAt ? new Date() : payment.finishedAt
    }
  });

  if ((status === "confirmed" || status === "finished") && payment.paymentType === "wallet_recharge") {
    await creditWalletFromPayment(updated.id);
  }

  if (status === "failed" || status === "expired") {
    await createNotification(payment.organizationId, `payment_${status}`, `Payment ${status}`, `Your ${payment.paymentType === "wallet_recharge" ? "wallet recharge" : "license"} payment ${status}.`);
  }

  return updated;
}

export async function activateSubscriptionFromPayment(paymentId: string) {
  const payment = await prisma.paymentHistory.findUnique({ where: { id: paymentId } });
  if (!payment) throw new Error("Payment not found");
  if (payment.paymentType !== "license") throw new Error("Payment is not a license purchase");
  if (payment.status !== "confirmed" && payment.status !== "finished") throw new Error("License payment is not confirmed");
  const plan = getPlan(payment.planType, payment.providerMode);
  const existingInvoice = payment.invoiceId
    ? await prisma.billingInvoice.findUnique({ where: { id: payment.invoiceId } })
    : null;

  const planRecord = await prisma.subscriptionPlan.upsert({
    where: { name: plan.name },
    update: { planType: plan.planType, providerMode: plan.providerMode, priceCents: plan.priceCents, callCredits: plan.monthlyLimit, maxLeads: plan.maxLeads, maxCampaigns: plan.maxCampaigns, maxAiAgents: plan.maxAiAgents, features: [...plan.features] },
    create: { name: plan.name, planType: plan.planType, providerMode: plan.providerMode, priceCents: plan.priceCents, callCredits: plan.monthlyLimit, maxLeads: plan.maxLeads, maxCampaigns: plan.maxCampaigns, maxAiAgents: plan.maxAiAgents, features: [...plan.features] }
  });
  const now = new Date();

  const invoice = existingInvoice || await prisma.billingInvoice.create({
    data: {
      organizationId: payment.organizationId,
      planType: plan.planType,
      providerMode: payment.providerMode,
      amountCents: plan.priceCents,
      status: "paid",
      invoiceNumber: `ZAI-${Date.now()}`,
      paidAt: now,
      dueAt: now
    }
  });

  await prisma.organization.update({
    where: { id: payment.organizationId },
    data: {
      subscriptionPlanId: planRecord.id,
      planType: plan.planType,
      providerMode: payment.providerMode,
      monthlyLimit: plan.monthlyLimit,
      subscriptionStatus: "active",
      subscriptionStartedAt: now,
      subscriptionExpiresAt: null,
      licenseStatus: "active",
      licenseActivatedAt: now
    }
  });
  await prisma.paymentHistory.update({
    where: { id: payment.id },
    data: { invoiceId: invoice.id, status: payment.status }
  });
  await createNotification(payment.organizationId, "payment_success", "License active", `Your ${plan.name} permanent license is active.`);
}

async function creditWalletFromPayment(paymentId: string) {
  const payment = await prisma.paymentHistory.findUnique({ where: { id: paymentId } });
  if (!payment || payment.paymentType !== "wallet_recharge") return;
  const existing = await prisma.managedApiWalletTransaction.findFirst({ where: { paymentId: payment.id } });
  if (existing) return;
  await prisma.$transaction([
    prisma.organization.update({ where: { id: payment.organizationId }, data: { managedApiWalletCents: { increment: payment.amountUsdCents } } }),
    prisma.managedApiWalletTransaction.create({ data: { organizationId: payment.organizationId, type: "credit", amountCents: payment.amountUsdCents, note: "NOWPayments wallet recharge", paymentId: payment.id } })
  ]);
  await createNotification(payment.organizationId, "wallet_recharge", "Managed API wallet recharged", `$${payment.amountUsdCents / 100} was added to your managed API wallet.`);
}

export async function syncNowPaymentsStatus(paymentId: string) {
  const payment = await prisma.paymentHistory.findUnique({ where: { id: paymentId } });
  if (!payment?.nowPaymentsPaymentId) return payment;
  const response = await fetch(`https://api.nowpayments.io/v1/payment/${payment.nowPaymentsPaymentId}`, {
    headers: { "x-api-key": await apiKey() }
  });
  const payload = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) return payment;
  await handleNowPaymentsWebhook(payload);
  return prisma.paymentHistory.findUnique({ where: { id: paymentId } });
}

export async function createRenewalReminders() {
  const now = new Date();
  const sentStart = new Date(now);
  sentStart.setHours(0, 0, 0, 0);
  const sentEnd = new Date(sentStart);
  sentEnd.setDate(sentEnd.getDate() + 1);
  const windows = [7, 3, 1];
  for (const days of windows) {
    const start = new Date(now);
    start.setDate(start.getDate() + days);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    const organizations = await prisma.organization.findMany({
      where: { subscriptionStatus: "active", subscriptionExpiresAt: { gte: start, lt: end } },
      select: { id: true, subscriptionExpiresAt: true, planType: true }
    });
    for (const org of organizations) {
      const existing = await prisma.notification.findFirst({
        where: {
          organizationId: org.id,
          type: `renewal_reminder_${days}d`,
          createdAt: { gte: sentStart, lt: sentEnd }
        }
      });
      if (existing) continue;
      await createNotification(
        org.id,
        `renewal_reminder_${days}d`,
        `Subscription renews in ${days} day${days === 1 ? "" : "s"}`,
        `Your ${org.planType} subscription expires on ${org.subscriptionExpiresAt?.toLocaleDateString()}. Renew with USDT BEP20 to avoid interruption.`,
        ["in_app", "email", "push"]
      );
    }
  }
}
