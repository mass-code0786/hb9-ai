import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatCard } from "@/components/ui";
import { optimizeFunnel } from "@/lib/sales-brain";

export const dynamic = "force-dynamic";

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const period = params.period === "monthly" ? "monthly" : "weekly";
  const from = new Date(Date.now() - (period === "monthly" ? 30 : 7) * 24 * 60 * 60_000);
  const [callsCompleted, hot, warm, cold, interested, leads, ads] = await Promise.all([
    prisma.callLog.count({ where: { campaign: { organizationId }, status: "completed", createdAt: { gte: from } } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "hot", updatedAt: { gte: from } } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "warm", updatedAt: { gte: from } } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "cold", updatedAt: { gte: from } } }),
    prisma.lead.count({ where: { organizationId, status: "interested", updatedAt: { gte: from } } }),
    prisma.lead.count({ where: { organizationId, createdAt: { gte: from } } }),
    prisma.adCreative.findMany({ where: { organizationId }, take: 5, orderBy: { createdAt: "desc" } })
  ]);
  const conversion = leads ? Math.round((interested / leads) * 100) : 0;
  const avgCtr = ads.length ? ads.reduce((sum, ad) => sum + Number(((ad.optimization || {}) as { ctr?: number }).ctr || 0), 0) / ads.length : 0;
  const suggestions = optimizeFunnel({ adCtr: avgCtr, callConversion: callsCompleted ? (interested / callsCompleted) * 100 : 0, followUpResponse: 8 });
  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Client Reports</h1>
          <p className="mt-2 text-sm text-slate-500">Weekly/monthly operations report for calls, lead quality, and conversion.</p>
        </div>
        <a href="/api/compliance/export" className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold">Export PDF placeholder</a>
      </div>
      <form className="mt-6 flex gap-2">
        <select name="period" defaultValue={period} className="rounded-2xl border px-4 py-2 text-sm"><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select>
        <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Apply</button>
      </form>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Calls completed" value={callsCompleted} />
        <StatCard label="Hot leads" value={hot} />
        <StatCard label="Warm leads" value={warm} />
        <StatCard label="Cold leads" value={cold} />
        <StatCard label="Conversion rate" value={`${conversion}%`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Ad suggestions</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {suggestions.map((suggestion) => <div key={suggestion} className="rounded-2xl bg-slate-50 p-4 text-sm capitalize">{suggestion}</div>)}
        </div>
      </section>
    </div>
  );
}
