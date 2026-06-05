import type { Lead, Organization } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getMessagingProvider } from "@/lib/messaging/providerFactory";
import { sendMockEmail } from "@/lib/email";
import { createNotification } from "@/lib/notifications";
import { createHandoff } from "@/lib/team-inbox/handoffService";
import { addInboxMessage } from "@/lib/inbox/omnichannelInbox";

type AppointmentInput = {
  organization: Organization;
  lead: Lead;
  campaignId?: string | null;
  callLogId?: string | null;
  scheduledAt?: Date;
  title?: string;
  notes?: string | null;
};

export async function getAvailableSlots(organizationId: string, days = 7) {
  const org = await prisma.organization.findUnique({ where: { id: organizationId } });
  if (!org) return [];
  const appointments = await prisma.appointment.findMany({
    where: { organizationId, status: "scheduled", scheduledAt: { gte: new Date() } },
    select: { scheduledAt: true }
  });
  const booked = new Set(appointments.map((item) => item.scheduledAt.toISOString()));
  const slots: Date[] = [];
  const [startHour, startMinute] = org.workingHoursStart.split(":").map(Number);
  const [endHour, endMinute] = org.workingHoursEnd.split(":").map(Number);
  const duration = org.appointmentDuration || 30;

  for (let day = 0; day < days; day += 1) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    if (!org.workingDays.includes(String(date.getDay()))) continue;
    date.setHours(startHour || 9, startMinute || 0, 0, 0);
    const end = new Date(date);
    end.setHours(endHour || 18, endMinute || 0, 0, 0);
    while (date < end) {
      const slot = new Date(date);
      if (slot > new Date() && !booked.has(slot.toISOString())) slots.push(slot);
      date.setMinutes(date.getMinutes() + duration);
    }
  }
  return slots.slice(0, 20);
}

export async function suggestAvailableTime(organizationId: string) {
  return (await getAvailableSlots(organizationId, 14))[0] || new Date(Date.now() + 24 * 60 * 60_000);
}

export async function bookAppointment(input: AppointmentInput) {
  const scheduledAt = input.scheduledAt || await suggestAvailableTime(input.organization.id);
  const appointment = await prisma.appointment.create({
    data: {
      organizationId: input.organization.id,
      leadId: input.lead.id,
      campaignId: input.campaignId || undefined,
      callLogId: input.callLogId || undefined,
      title: input.title || `Demo meeting with ${input.lead.name}`,
      scheduledAt,
      durationMinutes: input.organization.appointmentDuration,
      meetingLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/demo/${input.organization.slug || input.organization.id}`,
      notes: input.notes || "Booked by HB9 AI."
    }
  });
  await notifyAppointmentBooked(appointment.id);
  return appointment;
}

export async function notifyAppointmentBooked(appointmentId: string) {
  const appointment = await prisma.appointment.findUnique({ where: { id: appointmentId }, include: { lead: true, organization: true } });
  if (!appointment) return null;
  const message = `Your demo meeting is scheduled for ${appointment.scheduledAt.toLocaleString("en-US")}. Link: ${appointment.meetingLink || "shared soon"}`;
  await (await getMessagingProvider(appointment.organizationId)).sendMessage(appointment.lead.phone, message);
  await addInboxMessage({
    organizationId: appointment.organizationId,
    leadId: appointment.leadId,
    channel: "whatsapp",
    senderType: "team",
    messageText: message,
    status: "pending",
    metadata: { appointmentId: appointment.id, source: "appointment_booked" }
  });
  if (appointment.lead.email) await sendMockEmail(appointment.lead.email, "Your demo meeting is scheduled", message, appointment.organizationId, appointment.leadId);
  await createNotification(appointment.organizationId, "appointment_booked", "Appointment booked", `${appointment.lead.name} booked a demo meeting.`);
  return appointment;
}

export async function updateAppointmentStatus(id: string, status: "scheduled" | "completed" | "cancelled" | "no_show") {
  const appointment = await prisma.appointment.update({ where: { id }, data: { status }, include: { lead: true } });
  if (status === "no_show") {
    await createNotification(appointment.organizationId, "appointment_no_show", "Appointment missed", `${appointment.lead.name} missed the scheduled appointment.`);
    await createHandoff({
      organizationId: appointment.organizationId,
      leadId: appointment.leadId,
      callLogId: appointment.callLogId,
      source: "appointment",
      priority: "high",
      title: `No-show: ${appointment.lead.name}`,
      summary: `${appointment.lead.name} missed ${appointment.title}.`,
      nextAction: "Contact lead and reschedule or mark closed."
    });
  }
  if (status === "scheduled") {
    await createNotification(appointment.organizationId, "appointment_reminder", "Appointment reminder", `${appointment.lead.name} has an upcoming appointment.`);
  }
  return appointment;
}

export async function autoBookIfEnabled(input: Omit<AppointmentInput, "scheduledAt">) {
  if (!input.organization.autoBookForHotLeads) {
    const scheduledAt = await suggestAvailableTime(input.organization.id);
    await createNotification(input.organization.id, "appointment_suggested", "Appointment suggested", `${input.lead.name} can be booked for ${scheduledAt.toLocaleString("en-US")}.`);
    return null;
  }
  return bookAppointment(input);
}
