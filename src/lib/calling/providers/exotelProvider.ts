import type { CallingProvider, CallResult } from "@/lib/calling/providers/types";

export class ExotelCallingProvider implements CallingProvider {
  async makeCall(): Promise<CallResult> {
    // Placeholder for Exotel's account-specific Connect API. Keeps provider pluggable without forcing paid credentials.
    return { status: "failed", duration: 0 };
  }
}
