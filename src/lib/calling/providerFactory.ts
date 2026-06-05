import { getTwilioConfig } from "@/lib/provider-config";
import type { CallingProvider } from "@/lib/calling/providers/types";
import { MockCallingProvider } from "@/lib/calling/providers/mockProvider";
import { TwilioCallingProvider } from "@/lib/calling/providers/twilioProvider";
import { ExotelCallingProvider } from "@/lib/calling/providers/exotelProvider";

export async function getCallingProvider(organizationId: string): Promise<CallingProvider> {
  if (process.env.USE_REAL_CALLING !== "true") return new MockCallingProvider();
  const provider = process.env.CALL_PROVIDER || "mock";
  if (provider === "twilio") {
    const config = await getTwilioConfig(organizationId);
    if (!config.accountSid || !config.authToken || !config.phoneNumber) return new MockCallingProvider();
    return new TwilioCallingProvider(config);
  }
  if (provider === "exotel") return new ExotelCallingProvider();
  return new MockCallingProvider();
}
