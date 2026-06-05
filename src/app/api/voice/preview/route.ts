import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { synthesizeSpeech } from "@/lib/voice/voiceService";

const sampleText = "Hello, this is your HB9 AI.";

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const agentId = new URL(request.url).searchParams.get("agentId") || "";
    const aiAgent = await prisma.aiAgent.findFirst({ where: { id: agentId, organizationId } });
    if (!aiAgent) return Response.json({ error: "AI agent not found" }, { status: 404 });
    const preview = await synthesizeSpeech(sampleText, aiAgent);
    return Response.json(preview);
  } catch (error) {
    return errorResponse(error);
  }
}
