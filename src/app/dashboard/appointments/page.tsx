import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import type { AppointmentStatus } from "@prisma/client";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

const tones = { scheduled: "gold", completed: "green", cancelled: "red", no_show: "red" } as const;

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { appointments, leads, campaigns } = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      const params = await searchParams;
      const status = ["scheduled", "completed", "cancelled", "no_show"].includes(params.status || "") ? params.status as AppointmentStatus : undefined;
      const [appointments, leads, campaigns] = await Promise.all([
        prisma.appointment.findMany({
          where: { organizationId, ...(status ? { status } : {}) },
          include: { lead: true, campaign: true },
          orderBy: { scheduledAt: "asc" },
          take: 100
        }),
        prisma.lead.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 100 }),
        prisma.campaign.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 50 })
      ]);
      return { appointments, leads, campaigns };
    },
    () => ({ appointments: [], leads: [], campaigns: [] }),
    "dashboard.appointments"
  );
  const scheduled = appointments.filter((item) => item.status === "scheduled").length;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Appointments</h1>
      <p className="mt-2 text-sm text-slate-500">Schedule demo meetings for hot and callback leads.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Appointments" value={appointments.length} />
        <StatCard label="Scheduled" value={scheduled} />
        <StatCard label="Public booking" value="/book/[slug]" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[380px_1fr]">
        <form action="/api/appointments" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create appointment</p>
          <select name="leadId" required className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select lead</option>
            {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name} - {lead.phone}</option>)}
          </select>
          <select name="campaignId" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Optional campaign</option>
            {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
          </select>
          <input name="title" required defaultValue="Demo meeting" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="scheduledAt" type="datetime-local" required className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="durationMinutes" type="number" min="15" defaultValue="30" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="meetingLink" placeholder="Meeting link optional" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="notes" placeholder="Notes" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Book appointment</button>
        </form>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <form className="mb-4 flex flex-wrap gap-2">
            {["", "scheduled", "completed", "no_show", "cancelled"].map((item) => (
              <button key={item || "all"} name="status" value={item} className="rounded-2xl border px-4 py-2 text-sm font-semibold">{item || "all"}</button>
            ))}
          </form>
          {appointments.length === 0 ? <EmptyState title="No appointments" text="Book a demo meeting manually or enable auto-booking for hot leads." /> : (
            <div className="space-y-3">
              {appointments.map((appointment) => (
                <article key={appointment.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row">
                    <div>
                      <p className="font-semibold">{appointment.title}</p>
                      <p className="text-sm text-slate-500">{appointment.lead.name} - {appointment.scheduledAt.toLocaleString()}</p>
                      {appointment.meetingLink && <a href={appointment.meetingLink} className="text-sm text-gold">{appointment.meetingLink}</a>}
                    </div>
                    <StatusBadge tone={tones[appointment.status]}>{appointment.status}</StatusBadge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {["scheduled", "completed", "no_show", "cancelled"].map((next) => (
                      <form key={next} action={`/api/appointments/${appointment.id}/status`} method="post">
                        <input type="hidden" name="status" value={next} />
                        <button className="rounded-xl border px-3 py-1 text-xs">{next}</button>
                      </form>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
