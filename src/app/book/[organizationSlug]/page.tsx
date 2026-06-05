import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAvailableSlots } from "@/lib/appointments/appointmentService";

export const dynamic = "force-dynamic";

export default async function PublicBookingPage({ params }: { params: Promise<{ organizationSlug: string }> }) {
  const { organizationSlug } = await params;
  const org = await prisma.organization.findUnique({ where: { slug: organizationSlug } });
  if (!org || !org.isActive) notFound();
  const slots = await getAvailableSlots(org.id);

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-2xl rounded-2xl bg-white p-6 shadow-premium">
        <p className="text-sm font-semibold text-slate-500">{org.companyName || org.name}</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Book a demo meeting</h1>
        <p className="mt-2 text-sm text-slate-500">Choose an available slot and confirm consent for follow-up.</p>
        <form action="/api/public-booking" method="post" className="mt-6 grid gap-3">
          <input type="hidden" name="organizationSlug" value={organizationSlug} />
          <input name="name" required placeholder="Name" className="rounded-2xl border px-4 py-3 text-sm" />
          <input name="phone" required placeholder="Phone" className="rounded-2xl border px-4 py-3 text-sm" />
          <input name="email" placeholder="Email optional" className="rounded-2xl border px-4 py-3 text-sm" />
          <select name="scheduledAt" required className="rounded-2xl border px-4 py-3 text-sm">
            <option value="">Choose available slot</option>
            {slots.map((slot) => <option key={slot.toISOString()} value={slot.toISOString()}>{slot.toLocaleString()}</option>)}
          </select>
          <label className="flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <input name="consentGiven" type="checkbox" required className="mt-1" />
            <span>I agree to receive a call and meeting confirmation from this business.</span>
          </label>
          <button className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Book meeting</button>
        </form>
      </section>
    </main>
  );
}
