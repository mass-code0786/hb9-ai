import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { maskPhone } from "@/lib/security/mask";

export const dynamic = "force-dynamic";

export default async function RetargetingPage() {
  const { organizationId } = await requireOrganization();
  const [coldLeads, audiences] = await Promise.all([
    prisma.lead.findMany({
      where: { organizationId, leadTemperature: "cold", status: { in: ["new", "not_interested", "no_answer", "failed"] } },
      orderBy: { updatedAt: "desc" },
      take: 100
    }),
    prisma.retargetAudience.findMany({ where: { organizationId }, include: { leads: { include: { lead: true } } }, orderBy: { createdAt: "desc" } })
  ]);
  const exported = audiences.reduce((sum, audience) => sum + audience.leads.filter((item) => item.exported).length, 0);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Smart Retargeting</h1>
          <p className="mt-2 text-sm text-slate-500">Build cold lead audiences for ad retargeting and mark exported records.</p>
        </div>
        <form action="/api/retargeting/export" method="post">
          <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Create retarget audience</button>
        </form>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Cold leads ready" value={coldLeads.length} />
        <StatCard label="Audiences" value={audiences.length} />
        <StatCard label="Exported leads" value={exported} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Cold leads</p>
          <div className="mt-4 divide-y divide-slate-100">
            {coldLeads.length === 0 ? <EmptyState title="No cold leads" text="Cold or no-answer leads will be available for retargeting." /> : coldLeads.map((lead) => (
              <div key={lead.id} className="flex justify-between gap-4 py-3 text-sm">
                <div><p className="font-semibold">{lead.name}</p><p className="text-slate-500">{maskPhone(lead.phone)} - {lead.source}</p></div>
                <StatusBadge>{lead.status}</StatusBadge>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Retarget audiences</p>
          <div className="mt-4 space-y-4">
            {audiences.length === 0 ? <EmptyState title="No audiences" text="Create an audience to export cold leads for ads." /> : audiences.map((audience) => (
              <article key={audience.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex justify-between gap-3">
                  <div><p className="font-semibold">{audience.name}</p><p className="text-sm text-slate-500">{audience.leads.length} leads</p></div>
                  <StatusBadge tone={audience.exportedAt ? "green" : "gold"}>{audience.exportedAt ? "Exported" : "Ready"}</StatusBadge>
                </div>
                <a href={`/api/retargeting/export?audienceId=${audience.id}`} className="mt-4 inline-flex rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold">Download CSV</a>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
