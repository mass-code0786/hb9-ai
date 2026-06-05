import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";
import { routeLeadToFunnel } from "@/lib/funnels";
import { bookAppointment } from "@/lib/appointments/appointmentService";

const schema = z.object({
  organizationSlug: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(6),
  email: z.string().optional(),
  scheduledAt: z.string().min(1),
  consentGiven: z.boolean()
});

export async function POST(request: Request) {
  try {
    const { data } = await readRequestData(request);
    const input = schema.parse({
      organizationSlug: asString(data.organizationSlug),
      name: asString(data.name),
      phone: asString(data.phone),
      email: asString(data.email) || undefined,
      scheduledAt: asString(data.scheduledAt),
      consentGiven: asString(data.consentGiven) === "on" || asString(data.consentGiven) === "true"
    });
    if (!input.consentGiven) return Response.json({ error: "Consent required" }, { status: 400 });
    const organization = await prisma.organization.findUnique({ where: { slug: input.organizationSlug } });
    if (!organization) return Response.json({ error: "Organization not found" }, { status: 404 });
    const lead = await prisma.lead.upsert({
      where: { organizationId_phone: { organizationId: organization.id, phone: input.phone } },
      update: {
        name: input.name,
        email: input.email,
        source: "Public booking page",
        consentGiven: true,
        consentText: "Lead consented on public booking page.",
        consentAt: new Date()
      },
      create: {
        organizationId: organization.id,
        name: input.name,
        phone: input.phone,
        email: input.email,
        source: "Public booking page",
        consentGiven: true,
        consentText: "Lead consented on public booking page.",
        consentAt: new Date()
      }
    });
    await routeLeadToFunnel(lead.id, organization.id, undefined, false);
    await bookAppointment({ organization, lead, scheduledAt: new Date(input.scheduledAt), title: `Demo meeting with ${lead.name}`, notes: "Booked from public booking page." });
    return responseFor(request, { ok: true }, `/book/${input.organizationSlug}?toast=Appointment booked`);
  } catch (error) {
    return errorResponse(error);
  }
}
