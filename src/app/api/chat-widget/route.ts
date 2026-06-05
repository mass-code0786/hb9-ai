import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  welcomeMessage: z.string().min(1),
  brandColor: z.string().min(3),
  position: z.enum(["bottom_right", "bottom_left"]),
  captureName: z.boolean(),
  capturePhone: z.boolean(),
  captureEmail: z.boolean(),
  autoTriggerCall: z.boolean(),
  isActive: z.boolean()
});

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const widgets = await prisma.chatWidget.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return Response.json({ widgets });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      id: asString(data.id) || undefined,
      name: asString(data.name),
      welcomeMessage: asString(data.welcomeMessage),
      brandColor: asString(data.brandColor, "#d5a642"),
      position: asString(data.position, "bottom_right"),
      captureName: asString(data.captureName) === "on",
      capturePhone: asString(data.capturePhone) === "on",
      captureEmail: asString(data.captureEmail) === "on",
      autoTriggerCall: asString(data.autoTriggerCall) === "on",
      isActive: asString(data.isActive) === "on"
    });
    const widget = input.id
      ? await prisma.chatWidget.update({
          where: { id: input.id, organizationId },
          data: { ...input, id: undefined }
        })
      : await prisma.chatWidget.create({ data: { ...input, organizationId } });
    return responseFor(request, { widget }, "/dashboard/chat-widget?toast=Chat widget saved", input.id ? 200 : 201);
  } catch (error) {
    return errorResponse(error);
  }
}
