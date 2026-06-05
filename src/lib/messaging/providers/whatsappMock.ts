import type { MessagingProvider, MessageResult } from "@/lib/messaging/providers/types";

export class WhatsAppMockProvider implements MessagingProvider {
  async sendMessage(phone: string): Promise<MessageResult> {
    return { status: phone ? "sent" : "failed", providerMessageId: `mock-message-${Date.now()}` };
  }
}
