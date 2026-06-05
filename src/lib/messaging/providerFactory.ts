import { getTwilioConfig } from "@/lib/provider-config";
import type { MessagingProvider } from "@/lib/messaging/providers/types";
import { WhatsAppMockProvider } from "@/lib/messaging/providers/whatsappMock";
import { TwilioSmsProvider } from "@/lib/messaging/providers/twilioSms";

export async function getMessagingProvider(organizationId: string): Promise<MessagingProvider> {
  if (process.env.USE_REAL_CALLING !== "true" || process.env.CALL_PROVIDER !== "twilio") return new WhatsAppMockProvider();
  const config = await getTwilioConfig(organizationId);
  if (!config.accountSid || !config.authToken || !config.phoneNumber) return new WhatsAppMockProvider();
  return new TwilioSmsProvider(config);
}
