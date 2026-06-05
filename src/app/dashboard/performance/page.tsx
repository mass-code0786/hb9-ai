import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatCard } from "@/components/ui";
import { percent, performanceScore, scoreLabel } from "@/lib/enterprise";

export const dynamic = "force-dynamic";

export default async function PerformancePage() {
  const { organizationId } = await requireOrganization();
  const [leads, calls, followUps] = await Promise.all([
    prisma.lead.findMany({ where: { organizationId } }),
    prisma.callLog.findMany({ where: { campaign: { organizationId } } }),
    prisma.followUpMessage.findMany({ where: { organizationId } })
  ]);
  const qualified = leads.filter((lead) => lead.leadTemperature === "hot" || lead.leadTemperature === "warm").length;
  const converted = leads.filter((lead) => lead.status === "converted" || lead.status === "interested").length;
  const sentFast = followUps.filter((message) => message.sentAt && message.scheduledAt && message.sentAt.getTime() <= message.scheduledAt.getTime() + 10 * 60_000).length;
  const leadQuality = percent(qualified, leads.length);
  const conversionRate = percent(converted, calls.filter((call) => call.status === "completed").length || leads.length);
  const followUpSpeed = percent(sentFast, followUps.length);
  const score = performanceScore({ leadQuality, conversionRate, followUpSpeed });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Client Performance Score</h1>
      <p className="mt-2 text-sm text-slate-500">Score based on lead quality, conversion rate, and follow-up speed.</p>
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-500">Performance Score</p>
            <p className="mt-2 text-6xl font-bold text-slate-950">{score}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-5 text-amber-950">
            <p className="font-semibold">{scoreLabel(score)}</p>
            <p className="mt-2 text-sm">Suggested next step: {score < 60 ? "improve script and increase retargeting" : "increase ads and protect follow-up speed"}.</p>
          </div>
        </div>
      </section>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Lead quality" value={`${leadQuality}%`} />
        <StatCard label="Conversion rate" value={`${conversionRate}%`} />
        <StatCard label="Follow-up speed" value={`${followUpSpeed}%`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Churn prevention actions</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {["Run campaign", "Improve script", "Increase ads"].map((item) => (
            <div key={item} className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold">{item}</div>
          ))}
        </div>
      </section>
    </div>
  );
}
