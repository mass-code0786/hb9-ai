import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard } from "@/components/ui";
import { money, roi } from "@/lib/enterprise";

export const dynamic = "force-dynamic";

export default async function RevenuePage() {
  const { organizationId } = await requireOrganization();
  const [sales, campaigns] = await Promise.all([
    prisma.saleAttribution.findMany({
      where: { organizationId },
      include: { lead: true, campaign: true, funnel: true, adCreative: true, callLog: true },
      orderBy: { createdAt: "desc" }
    }),
    prisma.campaign.findMany({ where: { organizationId }, include: { callLogs: true, campaignLeads: { include: { lead: true } }, funnels: true } })
  ]);

  const fallbackSales = campaigns.flatMap((campaign) => campaign.campaignLeads.filter((item) => item.lead.status === "converted").map((item) => ({
    id: `${campaign.id}-${item.leadId}`,
    campaign: campaign.name,
    funnel: campaign.funnels[0]?.name || "Direct",
    ad: "Tracked from lead source",
    call: campaign.callLogs.find((call) => call.leadId === item.leadId)?.id || "No call",
    lead: item.lead.name,
    amountCents: 500000,
    costCents: campaign.funnels[0]?.costPerConversionCents || 75000
  })));
  const rows = sales.length ? sales.map((sale) => ({
    id: sale.id,
    campaign: sale.campaign?.name || "Direct",
    funnel: sale.funnel?.name || "No funnel",
    ad: sale.adCreative?.headline || "No ad",
    call: sale.callLogId || "Manual",
    lead: sale.lead.name,
    amountCents: sale.amountCents,
    costCents: sale.costCents
  })) : fallbackSales;
  const revenue = rows.reduce((sum, row) => sum + row.amountCents, 0);
  const cost = rows.reduce((sum, row) => sum + row.costCents, 0);
  const byCampaign = Object.values(rows.reduce<Record<string, { name: string; revenue: number; cost: number; sales: number }>>((acc, row) => {
    acc[row.campaign] ||= { name: row.campaign, revenue: 0, cost: 0, sales: 0 };
    acc[row.campaign].revenue += row.amountCents;
    acc[row.campaign].cost += row.costCents;
    acc[row.campaign].sales += 1;
    return acc;
  }, {})).sort((a, b) => b.revenue - a.revenue);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Revenue Attribution</h1>
      <p className="mt-2 text-sm text-slate-500">Track which funnel, ad, and call generated each sale.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Attributed revenue" value={money(revenue)} />
        <StatCard label="Tracked cost" value={money(cost)} />
        <StatCard label="ROI" value={`${roi(revenue, cost)}%`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Revenue per campaign</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {byCampaign.map((item) => (
            <div key={item.name} className="rounded-2xl bg-slate-50 p-4 text-sm">
              <p className="font-semibold">{item.name}</p>
              <p className="mt-2 text-2xl font-bold">{money(item.revenue)}</p>
              <p className="text-slate-500">{item.sales} sales - ROI {roi(item.revenue, item.cost)}%</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Sale path</p>
        <div className="mt-4 divide-y divide-slate-100">
          {rows.length === 0 ? <EmptyState title="No attributed sales" text="Converted leads or sale attribution records will appear here." /> : rows.map((row) => (
            <div key={row.id} className="grid gap-2 py-3 text-sm md:grid-cols-5">
              <p className="font-semibold">{row.lead}</p>
              <p>{row.campaign}</p>
              <p>{row.funnel}</p>
              <p>{row.ad}</p>
              <p className="font-semibold">{money(row.amountCents)}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
