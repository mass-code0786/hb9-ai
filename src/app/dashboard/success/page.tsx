import Link from "next/link";
import { requireOrganization } from "@/lib/auth";
import { StatCard, StatusBadge } from "@/components/ui";
import { formatMoney, getClientSuccessMetrics } from "@/lib/success/clientSuccess";

export const dynamic = "force-dynamic";

const riskTone = { low: "green", medium: "gold", high: "red" } as const;

export default async function SuccessPage() {
  const { organizationId } = await requireOrganization();
  const metrics = await getClientSuccessMetrics(organizationId);
  const hasLowUsage = metrics.churnRisk !== "low";

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Client Success</h1>
          <p className="mt-2 text-sm text-slate-500">Proof of leads, calls, revenue, ROI, and follow-up impact from HB9 AI.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/success/report.pdf" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Export PDF placeholder</a>
          <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Share report link</button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total leads generated" value={metrics.totalLeads} />
        <StatCard label="Calls completed" value={metrics.totalCallsCompleted} />
        <StatCard label="Hot leads found" value={metrics.hotLeads} />
        <StatCard label="Proposals sent" value={metrics.proposalsSent} />
        <StatCard label="Payments collected" value={metrics.paymentsCollected} />
        <StatCard label="Appointments booked" value={metrics.appointmentsBooked} />
        <StatCard label="Estimated revenue ($)" value={formatMoney(metrics.estimatedRevenueCents)} />
        <StatCard label="ROI" value={`${metrics.roiPercentage}%`} />
      </div>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">ROI proof report</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <Proof label="Before AI conversion" value={`${metrics.beforeAfter.beforeConversion}%`} />
          <Proof label="After AI conversion" value={`${metrics.beforeAfter.afterConversion}%`} />
          <Proof label="Saved working hours" value={`${metrics.beforeAfter.savedWorkingHours} hrs`} />
          <Proof label="Follow-up speed" value={`${metrics.beforeAfter.afterFollowUpMinutes} min`} />
          <Proof label="Revenue attribution" value={formatMoney(metrics.beforeAfter.revenueAttributionCents)} />
        </div>
        <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
          Before AI baseline assumes 24 hour manual follow-up and 5% conversion. Current proof uses actual leads, calls, proposals,
          appointments, paid links, and revenue attribution in this workspace.
        </p>
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Success milestones</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {metrics.milestones.map((badge) => (
            <div key={badge.label} className={`rounded-2xl border p-4 text-sm ${badge.reached ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-slate-50 text-slate-500"}`}>
              <p className="font-semibold">{badge.label}</p>
              <p className="mt-2 text-xs">{badge.reached ? "Unlocked" : "In progress"}</p>
            </div>
          ))}
        </div>
      </section>

      {hasLowUsage && (
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold">Churn prevention checklist</p>
              <p className="mt-1 text-sm text-slate-500">Complete these setup actions to start seeing stronger ROI proof.</p>
            </div>
            <StatusBadge tone={riskTone[metrics.churnRisk]}>Risk {metrics.churnRisk}</StatusBadge>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {metrics.actionChecklist.map((item) => (
              <Link key={item.label} href={item.href} className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm hover:bg-slate-50">
                <span className="font-semibold">{item.label}</span>
                <StatusBadge tone={item.done ? "green" : "gold"}>{item.done ? "Done" : "Next"}</StatusBadge>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Proof({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
