import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

function modeLabel(providerMode?: string | null) {
  return providerMode === "bring_your_own_keys" ? "BYOK" : "HB9 Managed APIs";
}

export default async function AdminAnalyticsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const [paid, callsUsed, activeOrganizations, interested, totalLeads, planDistribution, providerDistribution] = await Promise.all([
    prisma.billingInvoice.aggregate({ where: { status: "paid" }, _sum: { amountCents: true } }),
    prisma.organization.aggregate({ _sum: { totalCallsUsed: true } }),
    prisma.organization.count({ where: { isActive: true } }),
    prisma.lead.count({ where: { status: "interested" } }),
    prisma.lead.count(),
    prisma.organization.groupBy({ by: ["planType", "providerMode"], _count: { _all: true } }),
    prisma.organization.groupBy({ by: ["providerMode"], _count: { _all: true } })
  ]);
  const revenue = (paid._sum.amountCents || 0) / 100;
  const conversion = totalLeads ? Math.round((interested / totalLeads) * 100) : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Admin Analytics</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total revenue" value={`$${revenue.toLocaleString()}`} />
        <StatCard label="MRR" value={`$${revenue.toLocaleString()}`} />
        <StatCard label="Total calls used" value={callsUsed._sum.totalCallsUsed || 0} />
        <StatCard label="Active organizations" value={activeOrganizations} />
        <StatCard label="Conversion" value={`${conversion}%`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Plan distribution</p>
        <div className="mt-4 space-y-3">
          {planDistribution.map((item) => (
            <div key={`${item.planType}-${item.providerMode}`}>
              <div className="flex justify-between text-sm"><span>{item.planType} - {modeLabel(item.providerMode)}</span><span>{item._count._all}</span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gold" style={{ width: `${Math.max(8, item._count._all * 12)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Provider mode distribution</p>
        <div className="mt-4 space-y-3">
          {providerDistribution.map((item) => (
            <div key={item.providerMode}>
              <div className="flex justify-between text-sm"><span>{modeLabel(item.providerMode)}</span><span>{item._count._all}</span></div>
              <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-ink" style={{ width: `${Math.max(8, item._count._all * 12)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
