import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatCard, StatusBadge } from "@/components/ui";
import { StartCampaignButton } from "@/components/start-campaign-button";
import { TranscriptModal } from "@/components/transcript-modal";
import { maskPhone } from "@/lib/security/mask";

export const dynamic = "force-dynamic";

type SkippedSummary = {
  totalSelectedLeads?: number;
  consentLeads?: number;
  dndSkipped?: number;
  duplicateSkipped?: number;
  queuedLeads?: number;
  skippedLeads?: Array<{ leadId: string; name: string; phone: string; reason: string }>;
};

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { organizationId } = await requireOrganization();
  const { id } = await params;
  const campaign = await prisma.campaign.findFirst({
    where: { id, organizationId },
    include: {
      aiAgent: true,
      campaignLeads: { include: { lead: true } },
      callLogs: { include: { lead: true, campaign: { include: { aiAgent: true } } }, orderBy: { createdAt: "desc" } }
    }
  });

  if (!campaign) notFound();

  const progress = campaign.queuedCount ? Math.round((campaign.completedCount / campaign.queuedCount) * 100) : 0;
  const skipped = (campaign.skippedSummary || {}) as SkippedSummary;

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link href="/dashboard/campaigns" className="text-sm font-semibold text-gold">Back to campaigns</Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-950">{campaign.name}</h1>
          <p className="mt-2 text-sm text-slate-500">{campaign.timezone} - {campaign.callWindowStart} to {campaign.callWindowEnd}</p>
        </div>
        <div className="flex gap-2">
          <StartCampaignButton campaignId={campaign.id} compact />
          <form action={`/api/campaigns/${campaign.id}/pause`} method="post"><button className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold">Pause</button></form>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Selected leads" value={campaign.totalLeads || campaign.campaignLeads.length} />
        <StatCard label="Queued" value={campaign.queuedCount} />
        <StatCard label="Completed" value={campaign.completedCount} />
        <StatCard label="Failed" value={campaign.failedCount} />
        <StatCard label="Interested" value={campaign.interestedCount} />
        <StatCard label="Callbacks" value={campaign.callbackCount} />
        <StatCard label="Not interested" value={campaign.notInterestedCount} />
        <StatCard label="Progress" value={`${progress}%`} />
      </div>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-semibold">Campaign information</p>
            <p className="mt-1 text-sm text-slate-500">AI agent: {campaign.aiAgent.name} ({campaign.aiAgent.language})</p>
          </div>
          <StatusBadge tone={campaign.status === "running" ? "green" : campaign.status === "paused" ? "gold" : "slate"}>{campaign.status}</StatusBadge>
        </div>
        <div className="mt-4 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gold" style={{ width: `${Math.min(progress, 100)}%` }} /></div>
        <div className="mt-4 grid gap-3 text-sm md:grid-cols-5">
          <div className="rounded-2xl bg-slate-50 p-3">Consent leads: {skipped.consentLeads ?? "-"}</div>
          <div className="rounded-2xl bg-slate-50 p-3">DND skipped: {skipped.dndSkipped ?? "-"}</div>
          <div className="rounded-2xl bg-slate-50 p-3">Duplicate skipped: {skipped.duplicateSkipped ?? "-"}</div>
          <div className="rounded-2xl bg-slate-50 p-3">Queued leads: {skipped.queuedLeads ?? campaign.queuedCount}</div>
          <div className="rounded-2xl bg-slate-50 p-3">Compliance: {campaign.complianceConfirmed ? "Confirmed" : "Missing"}</div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Skipped leads reason</p>
        <div className="mt-3 divide-y divide-slate-100">
          {(skipped.skippedLeads || []).length === 0 ? (
            <p className="py-3 text-sm text-slate-500">No skipped leads recorded yet.</p>
          ) : skipped.skippedLeads?.map((lead) => (
            <div key={`${lead.leadId}-${lead.reason}`} className="flex flex-col justify-between gap-1 py-3 text-sm sm:flex-row">
              <span className="font-medium">{lead.name} - {maskPhone(lead.phone)}</span>
              <span className="text-slate-500">{lead.reason}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Call logs for this campaign</p>
        <div className="table-scroll mt-3">
          <table className="min-w-[820px] w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Lead</th><th>Status</th><th>Outcome</th><th>Next action</th><th>Transcript</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {campaign.callLogs.length === 0 ? (
                <tr><td colSpan={5} className="py-5 text-center text-slate-500">No calls have been processed.</td></tr>
              ) : campaign.callLogs.map((call) => (
                <tr key={call.id}>
                  <td className="py-3 font-medium">{call.lead.name}<p className="text-xs text-slate-500">{maskPhone(call.phone)}</p></td>
                  <td><StatusBadge>{call.status}</StatusBadge></td>
                  <td>{call.outcome || "-"}</td>
                  <td>{call.nextAction || "-"}</td>
                  <td><TranscriptModal call={call} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
