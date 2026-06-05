import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { corsJson, getActiveWidgetBySlug, optionsResponse, type ChatMessage } from "@/lib/chat-widget";
import { routeLeadToFunnel } from "@/lib/funnels";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  organizationSlug: z.string().min(1),
  conversationId: z.string().min(1),
  name: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  consentGiven: z.boolean().default(false)
});

export function OPTIONS() {
  return optionsResponse();
}

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json().catch(() => ({})));
    const result = await getActiveWidgetBySlug(input.organizationSlug);
    if (!result) return corsJson({ error: "Widget not found" }, { status: 404 });
    const { organization, widget } = result;
    const conversation = await prisma.chatConversation.findFirst({ where: { id: input.conversationId, chatWidgetId: widget.id } });
    if (!conversation) return corsJson({ error: "Conversation not found" }, { status: 404 });
    if (widget.capturePhone && !input.phone) return corsJson({ error: "Phone is required" }, { status: 400 });
    if (widget.autoTriggerCall && !input.consentGiven) return corsJson({ error: "Call consent is required before triggering a call" }, { status: 400 });

    const lead = input.phone
      ? await prisma.lead.upsert({
          where: { organizationId_phone: { organizationId: organization.id, phone: input.phone } },
          update: {
            name: input.name || conversation.visitorName || "Website visitor",
            email: input.email || conversation.visitorEmail,
            source: `Chat widget - ${widget.name}`,
            consentGiven: input.consentGiven,
            consentText: input.consentGiven ? "Visitor agreed to receive a call from this business via chat widget." : "Visitor captured by chat widget without call consent.",
            consentAt: input.consentGiven ? new Date() : null
          },
          create: {
            organizationId: organization.id,
            name: input.name || "Website visitor",
            phone: input.phone,
            email: input.email,
            source: `Chat widget - ${widget.name}`,
            consentGiven: input.consentGiven,
            consentText: input.consentGiven ? "Visitor agreed to receive a call from this business via chat widget." : "Visitor captured by chat widget without call consent.",
            consentAt: input.consentGiven ? new Date() : null
          }
        })
      : null;

    if (lead) {
      await routeLeadToFunnel(lead.id, organization.id, undefined, widget.autoTriggerCall && input.consentGiven);
    }

    const messages = ((conversation.messages as ChatMessage[] | null) || []).concat({
      role: "system",
      text: lead ? "Lead captured from chat widget." : "Visitor details captured from chat widget.",
      at: new Date().toISOString()
    });
    await prisma.chatConversation.update({
      where: { id: conversation.id },
      data: {
        leadId: lead?.id,
        visitorName: input.name || conversation.visitorName,
        visitorPhone: input.phone || conversation.visitorPhone,
        visitorEmail: input.email || conversation.visitorEmail,
        status: lead ? "lead_captured" : "open",
        messages: messages as unknown as Prisma.InputJsonValue
      }
    });
    return corsJson({ ok: true, leadId: lead?.id || null, callTriggered: Boolean(lead && widget.autoTriggerCall && input.consentGiven) });
  } catch (error) {
    const response = errorResponse(error);
    response.headers.set("Access-Control-Allow-Origin", "*");
    return response;
  }
}
