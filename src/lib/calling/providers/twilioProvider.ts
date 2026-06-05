import type { CallingProvider, CallResult } from "@/lib/calling/providers/types";

type TwilioConfig = {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
};

export class TwilioCallingProvider implements CallingProvider {
  constructor(private config: TwilioConfig) {}

  async makeCall(phone: string, campaignId: string, leadId: string): Promise<CallResult> {
    if (!this.config.accountSid || !this.config.authToken || !this.config.phoneNumber) {
      return { status: "failed", duration: 0 };
    }

    const auth = Buffer.from(`${this.config.accountSid}:${this.config.authToken}`).toString("base64");
    const callbackBase = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const body = new URLSearchParams({
      To: phone,
      From: this.config.phoneNumber,
      Url: `${callbackBase}/api/voice/twiml?campaignId=${campaignId}&leadId=${leadId}`
    });

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${this.config.accountSid}/Calls.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body
    });

    if (!res.ok) return { status: "failed", duration: 0 };
    const data = await res.json() as { sid?: string; status?: string };
    return {
      status: data.status === "failed" ? "failed" : "answered",
      duration: 0,
      recordingUrl: data.sid ? `twilio://calls/${data.sid}` : undefined
    };
  }
}
