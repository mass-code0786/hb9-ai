import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/security/crypto";

export const providerKeys = [
  "openAiApiKey",
  "twilioAccountSid",
  "twilioAuthToken",
  "twilioPhoneNumber",
  "whatsappAccessToken",
  "whatsappPhoneNumberId",
  "smtpHost",
  "smtpPort",
  "smtpUser",
  "smtpPassword"
  ,"razorpayKeyId"
  ,"razorpayKeySecret"
  ,"otherProviderSettings"
] as const;

export type ProviderKey = (typeof providerKeys)[number];
export type ProviderMode = "zenith_managed" | "bring_your_own_keys";

const envByKey: Record<ProviderKey, string> = {
  openAiApiKey: "OPENAI_API_KEY",
  twilioAccountSid: "TWILIO_ACCOUNT_SID",
  twilioAuthToken: "TWILIO_AUTH_TOKEN",
  twilioPhoneNumber: "TWILIO_PHONE_NUMBER",
  whatsappAccessToken: "WHATSAPP_ACCESS_TOKEN",
  whatsappPhoneNumberId: "WHATSAPP_PHONE_NUMBER_ID",
  smtpHost: "SMTP_HOST",
  smtpPort: "SMTP_PORT",
  smtpUser: "SMTP_USER",
  smtpPassword: "SMTP_PASS",
  razorpayKeyId: "RAZORPAY_KEY_ID",
  razorpayKeySecret: "RAZORPAY_KEY_SECRET",
  otherProviderSettings: "OTHER_PROVIDER_SETTINGS"
};

const labelByKey: Record<ProviderKey, string> = {
  openAiApiKey: "OpenAI API key",
  twilioAccountSid: "Twilio Account SID",
  twilioAuthToken: "Twilio Auth Token",
  twilioPhoneNumber: "Twilio Phone Number",
  whatsappAccessToken: "WhatsApp Access Token",
  whatsappPhoneNumberId: "WhatsApp Phone Number ID",
  smtpHost: "SMTP Host",
  smtpPort: "SMTP Port",
  smtpUser: "SMTP User",
  smtpPassword: "SMTP Password",
  razorpayKeyId: "Razorpay Key ID",
  razorpayKeySecret: "Razorpay Key Secret",
  otherProviderSettings: "Other Provider Settings"
};

export const byokMissingMessage = "Please add your API key in Settings.";

async function getProviderMode(organizationId: string): Promise<ProviderMode> {
  const rows = await prisma.$queryRaw<Array<{ providerMode: ProviderMode | null }>>`
    SELECT "providerMode" FROM "Organization" WHERE id = ${organizationId} LIMIT 1
  `;
  return rows[0]?.providerMode === "bring_your_own_keys"
    ? "bring_your_own_keys"
    : "zenith_managed";
}

async function getSavedSecret(organizationId: string, name: ProviderKey) {
  const saved = await prisma.apiKey.findUnique({ where: { organizationId_name: { organizationId, name } } });
  return decryptSecret(saved?.encryptedValue);
}

export async function getOrganizationProviderMode(organizationId: string) {
  return getProviderMode(organizationId);
}

export async function getProviderSecret(organizationId: string, name: string, envName: string) {
  const key = name as ProviderKey;
  const mode = await getProviderMode(organizationId);

  if (mode === "bring_your_own_keys") {
    const saved = providerKeys.includes(key) ? await getSavedSecret(organizationId, key) : "";
    if (!saved) throw new Error(`${byokMissingMessage} Missing ${labelByKey[key] || name}.`);
    return saved;
  }

  return process.env[envName] || "";
}

export async function getProviderSecretByKey(organizationId: string, key: ProviderKey) {
  return getProviderSecret(organizationId, key, envByKey[key]);
}

export async function getTwilioConfig(organizationId: string) {
  return {
    accountSid: await getProviderSecret(organizationId, "twilioAccountSid", "TWILIO_ACCOUNT_SID"),
    authToken: await getProviderSecret(organizationId, "twilioAuthToken", "TWILIO_AUTH_TOKEN"),
    phoneNumber: await getProviderSecret(organizationId, "twilioPhoneNumber", "TWILIO_PHONE_NUMBER")
  };
}

export async function getOpenAiKey(organizationId: string) {
  return getProviderSecret(organizationId, "openAiApiKey", "OPENAI_API_KEY");
}

export async function getWhatsAppConfig(organizationId: string) {
  return {
    accessToken: await getProviderSecretByKey(organizationId, "whatsappAccessToken"),
    phoneNumberId: await getProviderSecretByKey(organizationId, "whatsappPhoneNumberId")
  };
}

export async function getSmtpConfig(organizationId: string) {
  return {
    host: await getProviderSecretByKey(organizationId, "smtpHost"),
    port: await getProviderSecretByKey(organizationId, "smtpPort"),
    user: await getProviderSecretByKey(organizationId, "smtpUser"),
    password: await getProviderSecretByKey(organizationId, "smtpPassword")
  };
}
