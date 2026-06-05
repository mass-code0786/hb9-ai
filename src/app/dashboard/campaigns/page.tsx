import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";
import { StartCampaignButton } from "@/components/start-campaign-button";
import { maskPhone } from "@/lib/security/mask";
import { GuidedTour } from "@/components/guided-tour";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const { agents, leads, campaigns } = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      const [agents, leads, campaigns] = await Promise.all([
        prisma.aiAgent.findMany({ where: { organizationId } }),
        prisma.lead.findMany({ where: { organizationId, consentGiven: true, status: { not: "dnd" } }, take: 50 }),
        prisma.campaign.findMany({
          where: { organizationId },
          include: { aiAgent: true, campaignLeads: true, callLogs: true },
          orderBy: { createdAt: "desc" }
        })
      ]);

      return { agents, leads, campaigns };
    },
    () => ({ agents: [], leads: [], campaigns: [] }),
    "dashboard.campaigns"
  );

  return (
    <div>
      <GuidedTour page="campaigns" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Campaigns</h1>
          <p className="mt-2 text-sm text-slate-500">Campaigns require consent confirmation before any queue starts.</p>
        </div>
        <form action="/api/demo/run" method="post">
          <button className="rounded-2xl bg-gold px-4 py-2 text-sm font-semibold text-ink">Run Demo Campaign</button>
        </form>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[420px_1fr]">
        <form action="/api/campaigns" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create campaign</p>
          <input name="name" required placeholder="Campaign name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="aiAgentId" required className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select AI agent</option>
            {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
          </select>
          <input name="dailyCallLimit" type="number" min="1" defaultValue="25" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input name="callWindowStart" type="time" defaultValue="09:00" className="rounded-2xl border px-4 py-3 text-sm" />
            <input name="callWindowEnd" type="time" defaultValue="18:00" className="rounded-2xl border px-4 py-3 text-sm" />
          </div>
          <input name="timezone" defaultValue="Asia/Kolkata" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <div className="mt-4 max-h-44 overflow-auto rounded-2xl border border-slate-200 p-3">
            {leads.length === 0 ? (
              <p className="text-sm text-slate-500">No consented non-DND leads available.</p>
            ) : leads.map((lead) => (
              <label key={lead.id} className="flex items-center gap-2 py-1 text-sm">
                <input type="checkbox" name="leadIds" value={lead.id} />
                {lead.name} - {maskPhone(lead.phone)}
              </label>
            ))}
          </div>
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-600">
            <input name="complianceConfirmed" type="checkbox" value="true" required className="mt-1" />
            I confirm these leads have given consent to receive calls.
          </label>
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Create campaign</button>
        </form>

        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 shadow-sm">No campaigns created</div>
          ) : campaigns.map((campaign) => {
            const progress = campaign.queuedCount ? Math.round((campaign.completedCount / campaign.queuedCount) * 100) : 0;
            return (
              <article key={campaign.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <Link href={`/dashboard/campaigns/${campaign.id}`} className="font-semibold hover:text-gold">{campaign.name}</Link>
                    <p className="text-sm text-slate-500">{campaign.aiAgent?.name || "No AI agent"}</p>
                  </div>
                  <StatusBadge tone={campaign.status === "running" ? "green" : campaign.status === "paused" ? "gold" : "slate"}>{campaign.status}</StatusBadge>
                </div>
                <div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gold" style={{ width: `${Math.min(progress, 100)}%` }} /></div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-500 sm:grid-cols-6">
                  <span>Total {campaign.totalLeads}</span>
                  <span>Queued {campaign.queuedCount}</span>
                  <span>Done {campaign.completedCount}</span>
                  <span>Failed {campaign.failedCount}</span>
                  <span>Interested {campaign.interestedCount}</span>
                  <span>Callbacks {campaign.callbackCount}</span>
                </div>
                <div className="mt-4 flex gap-2">
                  <StartCampaignButton campaignId={campaign.id} compact />
                  <form action={`/api/campaigns/${campaign.id}/pause`} method="post"><button className="rounded-2xl border px-4 py-2 text-sm font-semibold">Pause</button></form>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
