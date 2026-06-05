export type MessageResult = { status: "sent" | "failed"; providerMessageId?: string };

export interface MessagingProvider {
  sendMessage(phone: string, message: string): Promise<MessageResult>;
}
