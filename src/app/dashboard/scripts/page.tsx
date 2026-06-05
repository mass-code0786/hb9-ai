import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { percent } from "@/lib/enterprise";

export const dynamic = "force-dynamic";

export default async function ScriptsPage() {
  const { organizationId } = await requireOrganization();
  const [agents, campaigns, variants] = await Promise.all([
    prisma.aiAgent.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    prisma.campaign.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    prisma.aiScriptVariant.findMany({
      where: { organizationId },
      include: { aiAgent: true, campaign: true, campaignLeads: { include: { lead: true } }, callLogs: true },
      orderBy: { createdAt: "desc" }
    })
  ]);

  const ranked = variants.map((variant) => {
    const leads = variant.campaignLeads.length;
    const converted = variant.campaignLeads.filter((item) => item.lead.status === "converted").length;
    const interested = variant.campaignLeads.filter((item) => item.lead.status === "interested").length;
    const conversion = percent(converted || interested, leads || variant.callLogs.length);
    return { variant, leads, converted, interested, conversion };
  }).sort((a, b) => b.conversion - a.conversion);
  const best = ranked[0];

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Script A/B Testing</h1>
      <p className="mt-2 text-sm text-slate-500">Create multiple scripts per AI agent, split leads, and compare conversion by variant.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Active variants" value={variants.filter((item) => item.isActive).length} />
        <StatCard label="Best script" value={best?.variant.name || "Pending"} />
        <StatCard label="Best conversion" value={`${best?.conversion || 0}%`} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-[420px_1fr]">
        <form action="/api/ai-scripts" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create script variant</p>
          <select name="aiAgentId" required className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select AI agent</option>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
          </select>
          <select name="campaignId" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Optional campaign split</option>
            {campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.name}</option>)}
          </select>
          <input name="name" required placeholder="Variant name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="trafficWeight" type="number" min="1" max="100" defaultValue="50" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="introScript" required placeholder="Intro script" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="objectionHandlingScript" required placeholder="Objection handling" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="closingScript" required placeholder="Closing script" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="followUpTemplate" required placeholder="Follow-up template" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save variant</button>
        </form>
        <section className="space-y-4">
          {ranked.length === 0 ? <EmptyState title="No script tests" text="Add variants to start measuring conversion per script." /> : ranked.map(({ variant, leads, converted, interested, conversion }, index) => (
            <article key={variant.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row">
                <div>
                  <p className="font-semibold">{variant.name}</p>
                  <p className="text-sm text-slate-500">{variant.aiAgent.name} - {variant.campaign?.name || "All campaigns"}</p>
                </div>
                <StatusBadge tone={index === 0 ? "green" : "slate"}>{index === 0 ? "Auto suggested best" : `${variant.trafficWeight}% split`}</StatusBadge>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-4">
                <StatMini label="Leads" value={leads} />
                <StatMini label="Interested" value={interested} />
                <StatMini label="Converted" value={converted} />
                <StatMini label="Conversion" value={`${conversion}%`} />
              </div>
              <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{variant.introScript}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string | number }) {
  return <div className="rounded-2xl border border-slate-200 p-3 text-sm"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 font-bold">{value}</p></div>;
}
