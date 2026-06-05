import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  funnelId: z.string().min(1),
  name: z.string().min(1),
  intro: z.string().min(1),
  demo: z.string().min(1),
  reminder: z.string().min(1),
  urgency: z.string().min(1)
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      funnelId: asString(data.funnelId),
      name: asString(data.name),
      intro: asString(data.intro),
      demo: asString(data.demo),
      reminder: asString(data.reminder),
      urgency: asString(data.urgency)
    });
    const funnel = await prisma.funnel.findFirst({ where: { id: input.funnelId, organizationId } });
    if (!funnel) return Response.json({ error: "Funnel not found" }, { status: 404 });
    const sequence = await prisma.followUpSequence.create({
      data: {
        organizationId,
        funnelId: input.funnelId,
        name: input.name,
        steps: [
          { key: "intro", delayMinutes: 0, template: input.intro },
          { key: "demo_link", delayMinutes: 30, template: input.demo },
          { key: "reminder", delayMinutes: 1440, template: input.reminder },
          { key: "urgency", delayMinutes: 4320, template: input.urgency }
        ]
      }
    });
    return responseFor(request, { sequence }, "/dashboard/follow-ups?toast=WhatsApp sequence saved", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
