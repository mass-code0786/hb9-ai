import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { parseReview } from "@/lib/call-review/callReviewService";

export const dynamic = "force-dynamic";

const sentimentTone = { positive: "green", neutral: "slate", negative: "red" } as const;

export default async function CallReviewPage() {
  const { organizationId } = await requireOrganization();
  const calls = await prisma.callLog.findMany({
    where: { campaign: { organizationId }, status: "completed" },
    include: { lead: true, campaign: { include: { aiAgent: true } }, transcript: true },
    orderBy: [{ qualityScore: "asc" }, { createdAt: "desc" }],
    take: 100
  });
  const lowQuality = calls.filter((call) => call.qualityScore < 60);
  const positive = calls.filter((call) => call.sentiment === "positive");
  const objections = calls.filter((call) => call.objectionDetected);
  const average = calls.length ? Math.round(calls.reduce((sum, call) => sum + call.qualityScore, 0) / calls.length) : 0;
  const scriptTips = unique(calls.flatMap((call) => {
    const review = parseReview(call.coachingTips);
    return Object.values(review?.recommendedScriptChanges || {}).filter(Boolean) as string[];
  })).slice(0, 8);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Call Review</h1>
      <p className="mt-2 text-sm text-slate-500">Quality scoring, objections, coaching tips, and script improvements from recent AI calls.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <StatCard label="Reviewed calls" value={calls.length} />
        <StatCard label="Average quality" value={average} />
        <StatCard label="Low quality" value={lowQuality.length} />
        <StatCard label="Objections" value={objections.length} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Recommended script improvements</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {scriptTips.length === 0 ? <p className="text-sm text-slate-500">No script improvements yet. Completed calls will populate this area.</p> : scriptTips.map((tip) => (
            <p key={tip} className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-950">{tip}</p>
          ))}
        </div>
      </section>
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <ReviewList title="Low quality calls" calls={lowQuality} />
        <ReviewList title="Positive calls" calls={positive} />
        <ReviewList title="Objection calls" calls={objections} />
      </div>
    </div>
  );
}

function ReviewList({ title, calls }: { title: string; calls: Awaited<ReturnType<typeof prisma.callLog.findMany>> }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="font-semibold">{title}</p>
      <div className="mt-4 space-y-3">
        {calls.length === 0 ? <EmptyState title="No calls" text="Matching calls will appear here after reviews run." /> : calls.slice(0, 12).map((call: any) => {
          const review = parseReview(call.coachingTips);
          return (
            <article key={call.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{call.lead.name}</p>
                  <p className="text-xs text-slate-500">{call.campaign.name} - {call.campaign.aiAgent.name}</p>
                </div>
                <StatusBadge tone={call.qualityScore < 50 ? "red" : call.qualityScore >= 75 ? "green" : "gold"}>{call.qualityScore}</StatusBadge>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge tone={sentimentTone[call.sentiment as keyof typeof sentimentTone]}>{call.sentiment}</StatusBadge>
                {call.objectionDetected && <StatusBadge tone="red">{call.objectionType || "objection"}</StatusBadge>}
              </div>
              <p className="mt-3 text-slate-600">{call.aiSummary || "No summary available."}</p>
              <div className="mt-3 space-y-2">
                {(review?.coachingTips || []).slice(0, 3).map((tip) => (
                  <p key={tip} className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">{tip}</p>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function unique(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))];
}
