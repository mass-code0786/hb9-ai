import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function WhiteLabelDemoPage({ params }: { params: Promise<{ organizationSlug: string }> }) {
  const { organizationSlug } = await params;
  const org = await prisma.organization.findFirst({ where: { slug: organizationSlug, isActive: true } });
  if (!org) notFound();
  const color = org.primaryColor || "#d5a642";
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4 py-10">
      <form action="/api/demo/white-label" method="post" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-premium">
        <input type="hidden" name="organizationSlug" value={organizationSlug} />
        {org.logoUrl && <img src={org.logoUrl} alt="" className="mb-5 h-12 max-w-48 object-contain" />}
        <p className="text-2xl font-bold text-slate-950">{org.companyName || org.name} AI Demo</p>
        <p className="mt-2 text-sm text-slate-500">Enter your details for a consent-based AI demo call.</p>
        <input name="name" required placeholder="Name" className="mt-5 w-full rounded-2xl border px-4 py-3 text-sm" />
        <input name="phone" required placeholder="Phone" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
        <input name="businessType" required placeholder="Business type" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
        <label className="mt-4 flex items-start gap-2 text-sm text-slate-600"><input name="consentGiven" value="true" type="checkbox" required className="mt-1" />I consent to receive this AI demo call and follow-up.</label>
        <button style={{ backgroundColor: color }} className="mt-5 w-full rounded-2xl px-5 py-3 font-semibold text-white">Start demo call</button>
      </form>
    </main>
  );
}
