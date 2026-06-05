import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { updateAppointmentStatus } from "@/lib/appointments/appointmentService";

const schema = z.object({ status: z.enum(["scheduled", "completed", "cancelled", "no_show"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const existing = await prisma.appointment.findFirst({ where: { id, organizationId } });
    if (!existing) return Response.json({ error: "Appointment not found" }, { status: 404 });
    const { data } = await readRequestData(request);
    const input = schema.parse({ status: asString(data.status) });
    await updateAppointmentStatus(id, input.status);
    return responseFor(request, { ok: true }, "/dashboard/appointments?toast=Appointment updated");
  } catch (error) {
    return errorResponse(error);
  }
}
