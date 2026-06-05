import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { TranscriptModal } from "@/components/transcript-modal";
import { maskPhone } from "@/lib/security/mask";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function CallLogsPage() {
  const calls = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      return prisma.callLog.findMany({
        where: { campaign: { organizationId } },
        include: { lead: true, campaign: { include: { aiAgent: true } }, proposal: true },
        orderBy: { createdAt: "desc" },
        take: 100
      });
    },
    () => []
  );

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Call Logs</h1>
          <p className="mt-2 text-sm text-slate-500">Review call status, transcripts, AI summaries, and outcomes.</p>
        </div>
        <a href="/api/call-logs/export" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Export CSV</a>
      </div>
      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {calls.length === 0 ? <EmptyState title="No call logs available" text="Run the demo campaign or start a compliant campaign to create call logs." /> : (
          <>
          <div className="space-y-3 md:hidden">
            {calls.map((call) => (
              <article key={call.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{call.lead?.name || "Unknown lead"}</p>
                    <p className="text-xs text-slate-500">{maskPhone(call.phone)} - {call.campaign?.name || "Unknown campaign"}</p>
                  </div>
                  <StatusBadge>{call.status}</StatusBadge>
                </div>
                <p className="mt-3 text-xs font-semibold uppercase text-slate-400">Outcome</p>
                <p className="text-slate-700">{call.outcome || "-"}</p>
                <p className="mt-3 text-xs font-semibold uppercase text-slate-400">Summary</p>
                <p className="text-slate-700">{call.aiSummary || "-"}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <TranscriptModal call={call} />
                  {call.proposal ? (
                    <a href={call.proposal.pdfUrl} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-gold">View Proposal</a>
                  ) : (
                    <form action="/api/proposals/generate" method="post">
                      <input type="hidden" name="leadId" value={call.leadId} />
                      <input type="hidden" name="campaignId" value={call.campaignId} />
                      <input type="hidden" name="callLogId" value={call.id} />
                      <button className="rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">View Proposal</button>
                    </form>
                  )}
                </div>
              </article>
            ))}
          </div>
          <div className="table-scroll hidden md:block">
            <table className="min-w-[900px] w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Lead</th><th>Campaign</th><th>Status</th><th>Outcome</th><th>Summary</th><th>Transcript</th><th>Proposal</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {calls.map((call) => (
                  <tr key={call.id}>
                    <td className="py-3 font-medium">{call.lead?.name || "Unknown lead"}<p className="text-xs text-slate-500">{maskPhone(call.phone)}</p></td>
                    <td>{call.campaign?.name || "Unknown campaign"}</td>
                    <td><StatusBadge>{call.status}</StatusBadge></td>
                    <td>{call.outcome || "-"}</td>
                    <td className="max-w-xs text-slate-600">{call.aiSummary || "-"}</td>
                    <td><TranscriptModal call={call} /></td>
                    <td>
                      {call.proposal ? (
                        <a href={call.proposal.pdfUrl} className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-gold">View Proposal</a>
                      ) : (
                        <form action="/api/proposals/generate" method="post">
                          <input type="hidden" name="leadId" value={call.leadId} />
                          <input type="hidden" name="campaignId" value={call.campaignId} />
                          <input type="hidden" name="callLogId" value={call.id} />
                          <button className="rounded-xl bg-ink px-3 py-1 text-xs font-semibold text-white">View Proposal</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
