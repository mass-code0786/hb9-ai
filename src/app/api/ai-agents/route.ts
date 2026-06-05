import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { validateVoiceConsent } from "@/lib/voice/voiceService";

const schema = z.object({
  name: z.string().min(1),
  language: z.enum(["hindi", "english", "hinglish"]),
  voiceName: z.string().min(1),
  voiceProvider: z.enum(["mock", "elevenlabs", "openai"]).default("mock"),
  voiceId: z.string().optional(),
  voiceConsentGiven: z.boolean().default(false),
  voiceConsentText: z.string().optional(),
  voiceSampleUrl: z.string().optional(),
  voiceStyle: z.enum(["professional", "friendly", "energetic", "calm"]).default("professional"),
  speechSpeed: z.enum(["slow", "normal", "fast"]).default("normal"),
  introScript: z.string().min(1),
  objectionHandlingScript: z.string().min(1),
  closingScript: z.string().min(1),
  followUpTemplate: z.string().min(1)
});

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    return Response.json({ aiAgents: await prisma.aiAgent.findMany({ where: { organizationId } }) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const [org, agentCount] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId }, include: { subscriptionPlan: true } }),
      prisma.aiAgent.count({ where: { organizationId } })
    ]);
    if (org?.subscriptionPlan && agentCount >= org.subscriptionPlan.maxAiAgents) {
      return Response.json({ error: "AI agent limit reached for current plan" }, { status: 402 });
    }
    const { data } = await readRequestData(request);
    const input = schema.parse({
      name: asString(data.name),
      language: asString(data.language),
      voiceName: asString(data.voiceName),
      voiceProvider: asString(data.voiceProvider, "mock"),
      voiceId: asString(data.voiceId) || undefined,
      voiceConsentGiven: asString(data.voiceConsentGiven) === "on",
      voiceConsentText: asString(data.voiceConsentText) || undefined,
      voiceSampleUrl: asString(data.voiceSampleUrl) || undefined,
      voiceStyle: asString(data.voiceStyle, "professional"),
      speechSpeed: asString(data.speechSpeed, "normal"),
      introScript: asString(data.introScript),
      objectionHandlingScript: asString(data.objectionHandlingScript),
      closingScript: asString(data.closingScript),
      followUpTemplate: asString(data.followUpTemplate)
    });
    try {
      validateVoiceConsent(input);
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Voice consent required" }, { status: 400 });
    }
    const aiAgent = await prisma.aiAgent.create({ data: { ...input, organizationId } });
    await auditLog(session, "create", "AiAgent", aiAgent.id);
    return responseFor(request, { aiAgent }, "/dashboard/ai-agents?toast=AI agent saved", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
