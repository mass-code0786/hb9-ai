import { z } from "zod";
import type { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { bookAppointment } from "@/lib/appointments/appointmentService";

const schema = z.object({
  leadId: z.string().min(1),
  campaignId: z.string().optional(),
  callLogId: z.string().optional(),
  title: z.string().min(1),
  scheduledAt: z.string().min(1),
  durationMinutes: z.coerce.number().int().positive().optional(),
  meetingLink: z.string().optional(),
  notes: z.string().optional()
});

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const status = new URL(request.url).searchParams.get("status") || undefined;
    const appointments = await prisma.appointment.findMany({
      where: { organizationId, ...(status ? { status: status as AppointmentStatus } : {}) },
      include: { lead: true, campaign: true, callLog: true },
      orderBy: { scheduledAt: "asc" }
    });
    return Response.json({ appointments });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      leadId: asString(data.leadId),
      campaignId: asString(data.campaignId) || undefined,
      callLogId: asString(data.callLogId) || undefined,
      title: asString(data.title),
      scheduledAt: asString(data.scheduledAt),
      durationMinutes: asString(data.durationMinutes) || undefined,
      meetingLink: asString(data.meetingLink) || undefined,
      notes: asString(data.notes) || undefined
    });
    const [organization, lead] = await Promise.all([
      prisma.organization.findUnique({ where: { id: organizationId } }),
      prisma.lead.findFirst({ where: { id: input.leadId, organizationId } })
    ]);
    if (!organization || !lead) return Response.json({ error: "Lead not found" }, { status: 404 });
    const appointment = await bookAppointment({
      organization: { ...organization, appointmentDuration: input.durationMinutes || organization.appointmentDuration },
      lead,
      campaignId: input.campaignId,
      callLogId: input.callLogId,
      scheduledAt: new Date(input.scheduledAt),
      title: input.title,
      notes: input.notes
    });
    if (input.meetingLink) await prisma.appointment.update({ where: { id: appointment.id }, data: { meetingLink: input.meetingLink } });
    return responseFor(request, { appointment }, "/dashboard/appointments?toast=Appointment booked", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
