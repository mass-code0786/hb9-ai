import type { CallingProvider, CallResult } from "@/lib/calling/providers/types";

export class MockCallingProvider implements CallingProvider {
  async makeCall(phone: string, campaignId: string, leadId: string): Promise<CallResult> {
    const roll = Math.random();
    if (roll < 0.18) return { status: "failed", duration: 0 };
    if (roll < 0.42) return { status: "no_answer", duration: 0 };
    return {
      status: "answered",
      duration: 45 + Math.floor(Math.random() * 220),
      recordingUrl: `mock://recordings/${campaignId}/${leadId}/${encodeURIComponent(phone)}`
    };
  }
}
