import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { validateVoiceConsent } from "@/lib/voice/voiceService";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const aiAgent = await prisma.aiAgent.findFirst({ where: { id, organizationId } });
    return Response.json({ aiAgent });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const current = await prisma.aiAgent.findFirst({ where: { id, organizationId } });
    if (!current) return Response.json({ error: "AI agent not found" }, { status: 404 });
    const update = {
      name: asString(data.name, current.name),
      language: asString(data.language, current.language) as typeof current.language,
      voiceName: asString(data.voiceName, current.voiceName),
      voiceProvider: asString(data.voiceProvider, current.voiceProvider) as typeof current.voiceProvider,
      voiceId: asString(data.voiceId, current.voiceId || "") || null,
      voiceConsentGiven: asString(data.voiceConsentGiven) === "on",
      voiceConsentText: asString(data.voiceConsentText, current.voiceConsentText || "") || null,
      voiceSampleUrl: asString(data.voiceSampleUrl, current.voiceSampleUrl || "") || null,
      voiceStyle: asString(data.voiceStyle, current.voiceStyle) as typeof current.voiceStyle,
      speechSpeed: asString(data.speechSpeed, current.speechSpeed) as typeof current.speechSpeed,
      introScript: asString(data.introScript, current.introScript),
      objectionHandlingScript: asString(data.objectionHandlingScript, current.objectionHandlingScript),
      closingScript: asString(data.closingScript, current.closingScript),
      followUpTemplate: asString(data.followUpTemplate, current.followUpTemplate)
    };
    try {
      validateVoiceConsent(update);
    } catch (error) {
      return Response.json({ error: error instanceof Error ? error.message : "Voice consent required" }, { status: 400 });
    }
    const aiAgent = await prisma.aiAgent.update({
      where: { id, organizationId },
      data: update
    });
    await auditLog(session, "update", "AiAgent", id);
    return responseFor(request, { aiAgent }, "/dashboard/ai-agents");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    await prisma.aiAgent.delete({ where: { id, organizationId } });
    await auditLog(session, "delete", "AiAgent", id);
    return responseFor(request, { ok: true }, "/dashboard/ai-agents");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { data } = await readRequestData(request);
  const method = String(data._method || "").toUpperCase();
  if (method === "PATCH") return PATCH(request, context);
  if (method === "DELETE") return DELETE(request, context);
  return Response.json({ error: "Unsupported method" }, { status: 405 });
}
