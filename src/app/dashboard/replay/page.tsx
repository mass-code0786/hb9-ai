import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { highlightTranscriptLines, replayExplanation } from "@/lib/enterprise";
import { parseReview } from "@/lib/call-review/callReviewService";

export const dynamic = "force-dynamic";

export default async function ReplayPage() {
  const { organizationId } = await requireOrganization();
  const calls = await prisma.callLog.findMany({
    where: { campaign: { organizationId }, status: "completed" },
    include: { lead: true, campaign: true, transcript: true, scriptVariant: true },
    orderBy: [{ createdAt: "desc" }],
    take: 80
  });

  const scored = calls.map((call) => ({ call, score: call.qualityScore }));
  const best = [...scored].sort((a, b) => b.score - a.score).slice(0, 5);
  const worst = [...scored].sort((a, b) => a.score - b.score).slice(0, 5);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">AI Sales Replay</h1>
      <p className="mt-2 text-sm text-slate-500">Review best and worst calls with transcript highlights and AI coaching notes.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Completed calls" value={calls.length} />
        <StatCard label="Best replay score" value={best[0]?.score || 0} />
        <StatCard label="Worst replay score" value={worst[0]?.score || 0} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <ReplayList title="Best performing calls" items={best} tone="green" />
        <ReplayList title="Worst performing calls" items={worst} tone="red" />
      </div>
    </div>
  );
}

function ReplayList({ title, items, tone }: { title: string; items: Array<{ call: any; score: number }>; tone: "green" | "red" }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="font-semibold">{title}</p>
      <div className="mt-4 space-y-4">
        {items.length === 0 ? <EmptyState title="No calls yet" text="Completed calls will appear here." /> : items.map(({ call, score }) => {
          const transcript = call.transcript?.text || call.transcriptText;
          return (
            <article key={call.id} className="rounded-2xl border border-slate-200 p-4">
              <div className="flex flex-col justify-between gap-2 sm:flex-row">
                <div>
                  <p className="font-semibold">{call.lead.name}</p>
                  <p className="text-sm text-slate-500">{call.campaign.name} - {call.scriptVariant?.name || "Default script"}</p>
                </div>
                <StatusBadge tone={tone}>Score {score}</StatusBadge>
              </div>
              <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">{replayExplanation(call.outcome, transcript)}</p>
              {parseReview(call.coachingTips)?.coachingTips.length ? (
                <div className="mt-3 grid gap-2">
                  {parseReview(call.coachingTips)?.coachingTips.slice(0, 3).map((tip) => (
                    <p key={tip} className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950">{tip}</p>
                  ))}
                </div>
              ) : null}
              <div className="mt-3 space-y-2">
                {highlightTranscriptLines(transcript).map((line) => (
                  <p key={line} className="border-l-4 border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">{line}</p>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
