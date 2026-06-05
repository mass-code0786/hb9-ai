import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatCard } from "@/components/ui";
import { GuidedTour } from "@/components/guided-tour";
import { optimizeFunnel } from "@/lib/sales-brain";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { organizationId } = await requireOrganization();
  const [organization, leads, consentLeads, dndLeads, campaigns, runningCampaigns, completedCalls, interestedLeads, followUps, outcomes, hotLeads, warmLeads, coldLeads, convertedLeads, ads] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.lead.count({ where: { organizationId } }),
    prisma.lead.count({ where: { organizationId, consentGiven: true } }),
    prisma.lead.count({ where: { organizationId, status: "dnd" } }),
    prisma.campaign.count({ where: { organizationId } }),
    prisma.campaign.count({ where: { organizationId, status: "running" } }),
    prisma.callLog.count({ where: { campaign: { organizationId }, status: "completed" } }),
    prisma.lead.count({ where: { organizationId, status: "interested" } }),
    prisma.followUpMessage.count({ where: { organizationId, status: "pending" } }),
    prisma.callLog.groupBy({
      by: ["outcome"],
      where: { campaign: { organizationId }, outcome: { not: null } },
      _count: { outcome: true }
    }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "hot" } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "warm" } }),
    prisma.lead.count({ where: { organizationId, leadTemperature: "cold" } }),
    prisma.lead.count({ where: { organizationId, status: "converted" } }),
    prisma.adCreative.findMany({ where: { organizationId }, take: 5, orderBy: { createdAt: "desc" } })
  ]);
  const conversion = leads ? Math.round((interestedLeads / leads) * 100) : 0;
  const avgCtr = ads.length
    ? ads.reduce((sum, ad) => sum + Number(((ad.optimization || {}) as { ctr?: number }).ctr || 0), 0) / ads.length
    : 0;
  const suggestions = optimizeFunnel({
    adCtr: avgCtr,
    callConversion: completedCalls ? (interestedLeads / completedCalls) * 100 : 0,
    followUpResponse: followUps ? 5 : 12
  });

  return (
    <div>
      <GuidedTour page="dashboard" />
      <h1 className="text-2xl font-bold text-slate-950">Overview</h1>
      <p className="mt-2 text-sm text-slate-500">Campaign health, consent coverage, and follow-up workload.</p>
      {organization && organization.providerMode !== "bring_your_own_keys" && organization.managedApiWalletCents <= 0 && (
        <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          Managed API wallet is empty. Recharge your wallet or switch to BYOK before starting more campaigns.
        </div>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total leads" value={leads} />
        <StatCard label="Consent leads" value={consentLeads} />
        <StatCard label="DND leads" value={dndLeads} />
        <StatCard label="Total campaigns" value={campaigns} />
        <StatCard label="Running campaigns" value={runningCampaigns} />
        <StatCard label="Completed calls" value={completedCalls} />
        <StatCard label="Interested leads" value={interestedLeads} />
        <StatCard label="Conversion" value={`${conversion}%`} />
        <StatCard label="API Usage" value={organization?.providerMode === "bring_your_own_keys" ? `${organization.totalCallsUsed} AI calls · BYOK` : `$${((organization?.managedApiWalletCents || 0) / 100).toFixed(2)} wallet`} />
        <StatCard label="Pending follow-ups" value={followUps} />
        <StatCard label="Referrals" value={organization?.referralCount || 0} />
        <StatCard label="HB9 Coin Balance" value={`${organization?.hb9CoinBalance || 0} HB9`} />
      </div>
      {organization?.referralCode && (
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Referral program</p>
          <p className="mt-2 text-sm text-slate-500">Share code <span className="font-bold text-ink">{organization.referralCode}</span> with new clients. Referrals tracked: {organization.referralCount}</p>
        </section>
      )}
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold text-slate-950">Recent call outcomes</p>
        <div className="mt-4 space-y-3">
          {outcomes.length === 0 ? (
            <p className="text-sm text-slate-500">No call outcomes yet. Run a demo campaign to populate this chart.</p>
          ) : (
            outcomes.map((item) => {
              const count = item._count.outcome;
              const width = completedCalls ? Math.max(8, Math.round((count / completedCalls) * 100)) : 8;
              return (
                <div key={item.outcome || "unknown"}>
                  <div className="flex justify-between text-sm">
                    <span className="capitalize">{(item.outcome || "unknown").replaceAll("_", " ")}</span>
                    <span>{count}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-gold" style={{ width: `${width}%` }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold text-slate-950">Lead heatmap</p>
          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-red-50 p-4"><p className="text-2xl font-bold text-red-700">{hotLeads}</p><p className="text-xs text-red-600">Hot</p></div>
            <div className="rounded-2xl bg-amber-50 p-4"><p className="text-2xl font-bold text-amber-700">{warmLeads}</p><p className="text-xs text-amber-600">Warm</p></div>
            <div className="rounded-2xl bg-slate-50 p-4"><p className="text-2xl font-bold text-slate-700">{coldLeads}</p><p className="text-xs text-slate-500">Cold</p></div>
          </div>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold text-slate-950">Conversion funnel</p>
          <div className="mt-4 space-y-3">
            <FunnelBar label="Leads" value={leads} max={Math.max(leads, 1)} />
            <FunnelBar label="Calls" value={completedCalls} max={Math.max(leads, 1)} />
            <FunnelBar label="Interested" value={interestedLeads} max={Math.max(leads, 1)} />
            <FunnelBar label="Converted" value={convertedLeads} max={Math.max(leads, 1)} />
          </div>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold text-slate-950">AI suggestions</p>
          <div className="mt-4 space-y-2">
            {suggestions.map((suggestion) => <p key={suggestion} className="rounded-2xl bg-slate-50 p-3 text-sm capitalize">{suggestion}</p>)}
          </div>
        </section>
      </div>
    </div>
  );
}

function FunnelBar({ label, value, max }: { label: string; value: number; max: number }) {
  const width = Math.max(4, Math.round((value / max) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><span>{value}</span></div>
      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gold" style={{ width: `${width}%` }} /></div>
    </div>
  );
}
