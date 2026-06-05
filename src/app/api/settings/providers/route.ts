import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { encryptSecret, maskSecret } from "@/lib/security/crypto";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { providerKeys, type ProviderKey, type ProviderMode } from "@/lib/provider-config";

const keys = providerKeys;

function hash(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const saved = await prisma.apiKey.findMany({ where: { organizationId, name: { in: [...keys] } } });
    const providerMode = await getProviderMode(organizationId);
    return Response.json({
      providerMode,
      settings: Object.fromEntries(saved.map((item) => [item.name, maskSecret(item.encryptedValue || item.keyHash)]))
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const orgName = asString(data.organizationName);
    const monthlyLimit = Number(asString(data.monthlyLimit, "1000"));
    const companyName = asString(data.companyName);
    const logoUrl = asString(data.logoUrl);
    const primaryColor = asString(data.primaryColor);
    const slug = asString(data.slug);
    const customDomain = asString(data.customDomain);
    const autoSendPaymentLinkForHotLeads = asString(data.autoSendPaymentLinkForHotLeads) === "on";
    const workingHoursStart = asString(data.workingHoursStart, "09:00");
    const workingHoursEnd = asString(data.workingHoursEnd, "18:00");
    const workingDays = asString(data.workingDays, "1,2,3,4,5").split(",").map((day) => day.trim()).filter(Boolean);
    const appointmentDuration = Number(asString(data.appointmentDuration, "30"));
    const autoBookForHotLeads = asString(data.autoBookForHotLeads) === "on";
    const hotLeadPushAlerts = asString(data.hotLeadPushAlerts) === "on";
    const paymentPushAlerts = asString(data.paymentPushAlerts) === "on";
    const appointmentPushAlerts = asString(data.appointmentPushAlerts) === "on";
    const campaignPushAlerts = asString(data.campaignPushAlerts) === "on";
    const teamInboxPushAlerts = asString(data.teamInboxPushAlerts) === "on";
    const providerMode = asString(data.providerMode, "zenith_managed") === "bring_your_own_keys"
      ? "bring_your_own_keys"
      : "zenith_managed";

    if (orgName || monthlyLimit) {
      await prisma.organization.update({
        where: { id: organizationId },
        data: {
          ...(orgName ? { name: orgName } : {}),
          ...(companyName ? { companyName } : {}),
          ...(logoUrl ? { logoUrl } : {}),
          ...(primaryColor ? { primaryColor } : {}),
          ...(slug ? { slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "-") } : {}),
          ...(customDomain ? { customDomain, domainStatus: "pending" } : {}),
          autoSendPaymentLinkForHotLeads,
          workingHoursStart,
          workingHoursEnd,
          workingDays,
          ...(Number.isFinite(appointmentDuration) && appointmentDuration > 0 ? { appointmentDuration } : {}),
          autoBookForHotLeads,
          hotLeadPushAlerts,
          paymentPushAlerts,
          appointmentPushAlerts,
          campaignPushAlerts,
          teamInboxPushAlerts,
          ...(Number.isFinite(monthlyLimit) && monthlyLimit > 0 ? { monthlyLimit } : {})
        }
      });
    }

    await prisma.$executeRaw`
      UPDATE "Organization" SET "providerMode" = ${providerMode}, "updatedAt" = NOW() WHERE id = ${organizationId}
    `;

    for (const key of keys) {
      const value = asString(data[key as ProviderKey]);
      if (!value) continue;
      await prisma.apiKey.upsert({
        where: { organizationId_name: { organizationId, name: key } },
        update: { encryptedValue: encryptSecret(value), keyHash: hash(value) },
        create: { organizationId, name: key, encryptedValue: encryptSecret(value), keyHash: hash(value) }
      });
    }

    await auditLog(session, "update", "ProviderSettings", organizationId, { providerMode, keysUpdated: keys.filter((key) => Boolean(asString(data[key]))) });
    return responseFor(request, { ok: true }, "/dashboard/settings?toast=Provider settings saved");
  } catch (error) {
    return errorResponse(error);
  }
}

async function getProviderMode(organizationId: string): Promise<ProviderMode> {
  const rows = await prisma.$queryRaw<Array<{ providerMode: ProviderMode | null }>>`
    SELECT "providerMode" FROM "Organization" WHERE id = ${organizationId} LIMIT 1
  `;
  return rows[0]?.providerMode === "bring_your_own_keys" ? "bring_your_own_keys" : "zenith_managed";
}
