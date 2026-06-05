import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse, httpError } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { encryptSecret } from "@/lib/security/crypto";

const secretKeys = ["openAiApiKey", "twilioAccountSid", "twilioAuthToken", "twilioPhoneNumber", "whatsappProviderSettings", "smtpSettings", "nowPaymentsApiKey", "nowPaymentsIpnSecret"] as const;
const costKeys = ["openAiUsageCost", "twilioUsageCost", "aiCallCost", "whatsappUsageCost"] as const;

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    if (session.role !== "super_admin") throw httpError("Forbidden", 403);
    const { data } = await readRequestData(request);
    for (const key of secretKeys) {
      const value = asString(data[key]);
      if (!value) continue;
      await prisma.platformSetting.upsert({ where: { key }, update: { encryptedValue: encryptSecret(value) }, create: { key, encryptedValue: encryptSecret(value) } });
    }
    for (const key of costKeys) {
      const value = asString(data[key]);
      if (!value) continue;
      if (!Number.isFinite(Number(value)) || Number(value) < 0) throw httpError(`${key} must be a non-negative number`, 400);
      await prisma.platformSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }
    await auditLog(session, "update_platform_provider_settings", "PlatformSetting", crypto.randomUUID(), { keys: [...secretKeys, ...costKeys].filter((key) => Boolean(asString(data[key]))) });
    return responseFor(request, { ok: true }, "/admin/provider-settings?toast=Provider settings saved");
  } catch (error) {
    return errorResponse(error);
  }
}
