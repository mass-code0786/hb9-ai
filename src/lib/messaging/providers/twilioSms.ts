import type { MessagingProvider, MessageResult } from "@/lib/messaging/providers/types";

export class TwilioSmsProvider implements MessagingProvider {
  constructor(private config: { accountSid: string; authToken: string; phoneNumber: string }) {}

  async sendMessage(phone: string, message: string): Promise<MessageResult> {
    if (!this.config.accountSid || !this.config.authToken || !this.config.phoneNumber) return { status: "failed" };
    const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString("base64");
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}/Messages.json`, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: phone, From: this.config.phoneNumber, Body: message })
    });
    if (!res.ok) return { status: "failed" };
    const data = await res.json() as { sid?: string };
    return { status: "sent", providerMessageId: data.sid };
  }
}
