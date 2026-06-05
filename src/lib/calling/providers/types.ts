export type CallResult = {
  status: "answered" | "no_answer" | "failed";
  duration: number;
  recordingUrl?: string;
  transcript?: string;
};

export interface CallingProvider {
  makeCall(phone: string, campaignId: string, leadId: string): Promise<CallResult>;
}
