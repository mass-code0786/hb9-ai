import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { getAvailableSlots } from "@/lib/appointments/appointmentService";

export async function GET(request: Request) {
  try {
    const slug = new URL(request.url).searchParams.get("slug");
    const organizationId = slug
      ? (await prisma.organization.findUnique({ where: { slug } }))?.id
      : (await requireOrganization()).organizationId;
    if (!organizationId) return Response.json({ error: "Organization not found" }, { status: 404 });
    const slots = await getAvailableSlots(organizationId);
    return Response.json({ slots: slots.map((slot) => slot.toISOString()) });
  } catch (error) {
    return errorResponse(error);
  }
}
