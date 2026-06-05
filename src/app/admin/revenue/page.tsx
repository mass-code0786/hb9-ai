import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { StatCard, StatusBadge } from "@/components/ui";
import { percent } from "@/lib/enterprise";

export const dynamic = "force-dynamic";

function usd(cents: number) {
  return `$${Math.round(cents / 100).toLocaleString()}`;
}

function modeLabel(providerMode?: string | null) {
  return providerMode === "bring_your_own_keys" ? "BYOK" : "HB9 Managed";
}

export default async function AdminRevenuePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");

  const [invoices, organizations] = await Promise.all([
    prisma.billingInvoice.findMany({ where: { status: "paid" }, include: { organization: true }, orderBy: { paidAt: "desc" } }),
    prisma.organization.findMany({ include: { subscriptionPlan: true, users: true, campaigns: true, leads: true } })
  ]);
  const totalRevenue = invoices.reduce((sum, invoice) => sum + invoice.amountCents, 0);
  const revenueByMode = invoices.reduce<Record<string, number>>((acc, invoice) => {
    acc[invoice.providerMode] = (acc[invoice.providerMode] || 0) + invoice.amountCents;
    return acc;
  }, {});
  const topClients = Object.values(invoices.reduce<Record<string, { name: string; revenue: number; providerMode: string }>>((acc, invoice) => {
    acc[invoice.organizationId] ||= { name: invoice.organization.name, revenue: 0, providerMode: invoice.providerMode };
    acc[invoice.organizationId].revenue += invoice.amountCents;
    return acc;
  }, {})).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
  const churnRisk = organizations
    .map((org) => ({
      org,
      usage: org.providerMode === "bring_your_own_keys" ? 0 : percent(org.totalCallsUsed, org.monthlyLimit),
      hasRecentCampaigns: org.campaigns.length > 0,
      leadCount: org.leads.length
    }))
    .filter((item) => item.org.providerMode === "bring_your_own_keys" ? (!item.hasRecentCampaigns || item.leadCount < 5) : (item.usage < 10 || !item.hasRecentCampaigns || item.leadCount < 5))
    .slice(0, 10);

  return (
    <DashboardShell>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Admin Revenue</h1>
        <p className="mt-2 text-sm text-slate-500">Revenue, top clients, churn risk, and upgrade suggestions.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Total revenue" value={usd(totalRevenue)} />
          <StatCard label="Managed revenue" value={usd(revenueByMode.zenith_managed || 0)} />
          <StatCard label="BYOK revenue" value={usd(revenueByMode.bring_your_own_keys || 0)} />
          <StatCard label="Paid invoices" value={invoices.length} />
          <StatCard label="Churn risk clients" value={churnRisk.length} />
        </div>
        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">Top paying clients</p>
            <div className="mt-4 divide-y divide-slate-100">
              {topClients.map((client) => (
                <div key={client.name} className="flex justify-between py-3 text-sm">
                  <span className="font-semibold">{client.name} <span className="font-normal text-slate-500">({modeLabel(client.providerMode)})</span></span>
                  <span>{usd(client.revenue)}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">Churn prevention</p>
            <div className="mt-4 space-y-3">
              {churnRisk.map(({ org, usage, hasRecentCampaigns, leadCount }) => (
                <article key={org.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                  <div className="flex justify-between gap-3">
                    <p className="font-semibold">{org.name}</p>
                    <StatusBadge tone="gold">{org.providerMode === "bring_your_own_keys" ? "BYOK risk" : `Risk ${usage}% usage`}</StatusBadge>
                  </div>
                  <p className="mt-2 text-slate-500">{leadCount} leads - {hasRecentCampaigns ? "campaign created" : "no campaign"} - {modeLabel(org.providerMode)}</p>
                  <p className="mt-2">Suggestion: {org.providerMode === "bring_your_own_keys" ? "verify provider keys and drive campaign activation" : usage > 80 ? "move to higher managed call plan" : "run campaign, improve script, and increase ads"}.</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
