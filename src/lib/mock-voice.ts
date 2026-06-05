export type CallProviderResult = {
  status: "answered" | "no_answer" | "failed";
  durationSeconds: number;
  recordingUrl?: string;
};

export interface CallingProvider {
  placeCall(phone: string): Promise<CallProviderResult>;
}

export class MockCallingProvider implements CallingProvider {
  async placeCall(phone: string): Promise<CallProviderResult> {
    const roll = Math.random();
    if (roll < 0.18) return { status: "failed", durationSeconds: 0 };
    if (roll < 0.42) return { status: "no_answer", durationSeconds: 0 };

    return {
      status: "answered",
      durationSeconds: 45 + Math.floor(Math.random() * 220),
      recordingUrl: `mock://recordings/${encodeURIComponent(phone)}-${Date.now()}`
    };
  }
}

export const callingProvider = new MockCallingProvider();
