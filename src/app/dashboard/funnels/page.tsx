import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { funnelSuggestion, defaultSequenceSteps } from "@/lib/funnels";
import { GuidedTour } from "@/components/guided-tour";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

type Optimization = { ctr?: number };

export default async function FunnelsPage({ searchParams }: { searchParams: Promise<{ dailyBudget?: string; expectedLeads?: string; target?: string }> }) {
  const { funnels, ads, agents, campaigns, params } = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      const params = await searchParams;
      const [funnels, ads, agents, campaigns] = await Promise.all([
        prisma.funnel.findMany({
          where: { organizationId },
          include: {
            adCreative: true,
            aiAgent: true,
            campaign: { include: { callLogs: true } },
            leads: true,
            sequences: true
          },
          orderBy: { createdAt: "desc" }
        }),
        prisma.adCreative.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
        prisma.aiAgent.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
        prisma.campaign.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } })
      ]);

      return { funnels, ads, agents, campaigns, params };
    },
    () => ({ funnels: [], ads: [], agents: [], campaigns: [], params: {} })
  );

  const totalLeads = funnels.reduce((sum, funnel) => sum + funnel.leads.length, 0);
  const totalCalls = funnels.reduce((sum, funnel) => sum + (funnel.campaign?.callLogs.filter((call) => call.status === "completed").length || 0), 0);
  const totalInterested = funnels.reduce((sum, funnel) => sum + funnel.leads.filter((lead) => lead.status === "interested").length, 0);
  const conversionRate = totalLeads ? Math.round((totalInterested / totalLeads) * 100) : 0;

  return (
    <div>
      <GuidedTour page="funnels" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Funnel Builder</h1>
          <p className="mt-2 text-sm text-slate-500">Connect ads, lead capture, AI calls, WhatsApp sequences, and conversion tracking. Ads remain manual approval only.</p>
        </div>
        <StatusBadge tone="gold">No auto-publishing</StatusBadge>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Demo leads" value={totalLeads} />
        <StatCard label="Calls completed" value={totalCalls} />
        <StatCard label="Interested leads" value={totalInterested} />
        <StatCard label="Conversion rate" value={`${conversionRate}%`} />
        <StatCard label="AI suggestion" value={funnelSuggestion({ ctr: 1.8, conversionRate, interested: totalInterested })} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[420px_1fr]">
        <form action="/api/funnels" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create funnel</p>
          <input name="name" required placeholder="Funnel name" defaultValue={params.target ? `Income target ${params.target} funnel` : ""} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="adCreativeId" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select ad creative</option>
            {ads.map((ad) => <option key={ad.id} value={ad.id}>{ad.headline}</option>)}
          </select>
          <select name="landingPage" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="/demo">Live demo page</option>
            <option value="/demo-call">Simple demo call page</option>
            <option value="/">Landing page popup</option>
          </select>
          <select name="aiAgentId" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select AI calling agent</option>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
          </select>
          <select name="campaignId" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select campaign</option>
            {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
          </select>
          <textarea name="followUpTemplate" required placeholder="WhatsApp follow-up template with {{name}}" defaultValue={params.target ? `Hi {{name}}, thanks for your interest. This funnel was planned for monthly income target $${params.target}, expected leads ${params.expectedLeads}, and daily ad budget $${params.dailyBudget}.` : ""} className="mt-3 min-h-24 w-full rounded-2xl border px-4 py-3 text-sm" />
          <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            Flow: Ads → Lead → Call → Follow-up → Conversion
          </div>
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Create funnel</button>
        </form>

        <section className="space-y-4">
          {funnels.length === 0 ? (
            <EmptyState title="No funnels yet" text="Create a funnel to connect ads, captured leads, calls, and WhatsApp follow-ups." />
          ) : funnels.map((funnel) => {
            const leads = funnel.leads.length;
            const calls = funnel.campaign?.callLogs.filter((call) => call.status === "completed").length || 0;
            const interested = funnel.leads.filter((lead) => lead.status === "interested").length;
            const converted = funnel.leads.filter((lead) => lead.status === "converted").length;
            const rate = leads ? Math.round((interested / leads) * 100) : 0;
            const ctr = ((funnel.adCreative?.optimization || {}) as Optimization).ctr || 1.7;
            const suggestion = funnelSuggestion({ ctr, conversionRate: rate, interested });
            return (
              <article key={funnel.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-lg font-bold">{funnel.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{funnel.adCreative?.headline || "No ad selected"} - {funnel.aiAgent?.name || "No agent selected"}</p>
                  </div>
                  <StatusBadge tone={funnel.requiresAdApproval ? "gold" : "green"}>{funnel.requiresAdApproval ? "Manual ad approval" : "Approved"}</StatusBadge>
                </div>
                <div className="mt-5 grid gap-2 text-center text-xs font-semibold sm:grid-cols-5">
                  {["Ads", "Lead", "Call", "Follow-up", "Conversion"].map((item) => (
                    <div key={item} className="rounded-2xl bg-slate-100 px-3 py-3">{item}</div>
                  ))}
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
                  <StatMini label="Visits" value={funnel.visits} />
                  <StatMini label="Leads" value={leads} />
                  <StatMini label="Calls" value={calls} />
                  <StatMini label="Interested" value={interested} />
                  <StatMini label="Converted" value={converted} />
                  <StatMini label="Conversion" value={`${rate}%`} />
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm">Cost per lead: ${funnel.costPerLeadCents / 100 || "placeholder"}</div>
                  <div className="rounded-2xl bg-slate-50 p-4 text-sm">Cost per conversion: ${funnel.costPerConversionCents / 100 || "placeholder"}</div>
                  <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">AI suggestion: {suggestion}</div>
                </div>
                <div className="mt-4 rounded-2xl border border-slate-200 p-4">
                  <p className="font-semibold">WhatsApp sequence</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-4">
                    {defaultSequenceSteps.map((step) => <div key={step.key} className="rounded-xl bg-slate-50 p-3 text-xs">{step.label}</div>)}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-slate-200 p-3 text-sm">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 font-bold">{value}</p>
    </div>
  );
}
