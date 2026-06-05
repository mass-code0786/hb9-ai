import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard } from "@/components/ui";
import { usd, type PlannerRecommendation } from "@/lib/income-planner";

export const dynamic = "force-dynamic";

const presets = [50000, 100000, 500000, 1000000];

export default async function IncomePlannerPage({ searchParams }: { searchParams: Promise<{ planId?: string; preset?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const history = await prisma.incomePlan.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 20 });
  const selected = params.planId
    ? await prisma.incomePlan.findFirst({ where: { id: params.planId, organizationId } })
    : history[0] || null;
  const presetTarget = Number(params.preset || selected?.incomeTarget || 100000);
  const recommendation = (selected?.aiRecommendation || null) as PlannerRecommendation | null;
  const expectedRoi = selected && selected.monthlyAdBudget > 0 ? selected.incomeTarget / selected.monthlyAdBudget : 0;

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Income Goal Planner</h1>
          <p className="mt-2 text-sm text-slate-500">Estimate ads budget, leads, calls, conversions, and a plan recommendation from your monthly income target in USD.</p>
        </div>
        {selected && (
          <Link
            href={`/dashboard/funnels?incomePlanId=${selected.id}&dailyBudget=${Math.ceil(selected.dailyAdBudget)}&expectedLeads=${Math.ceil(selected.requiredLeads)}&target=${Math.ceil(selected.incomeTarget)}`}
            className="rounded-2xl bg-gold px-4 py-2 text-sm font-semibold text-ink"
          >
            Create Funnel From This Plan
          </Link>
        )}
      </div>

      <p className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        These are estimates. Actual income depends on offer, audience, ad quality, sales conversion, and compliance. HB9 AI does not guarantee income.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-[420px_1fr]">
        <form action="/api/income-planner/calculate" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Set income target</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {presets.map((preset) => (
              <a key={preset} href={`/dashboard/income-planner?preset=${preset}`} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">
                {usd(preset)}/month
              </a>
            ))}
          </div>
          <input name="incomeTarget" required type="number" defaultValue={presetTarget} placeholder="Monthly income target in USD" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="productPrice" required type="number" defaultValue={selected?.productPrice || 10000} placeholder="Average product/service price ($)" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="profitPerSale" required type="number" defaultValue={selected?.profitPerSale || 5000} placeholder="Expected profit per sale ($)" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input name="leadToCallRate" required type="number" defaultValue={selected?.leadToCallRate || 60} placeholder="Lead-to-call %" className="rounded-2xl border px-4 py-3 text-sm" />
            <input name="callToSaleRate" required type="number" defaultValue={selected?.callToSaleRate || 10} placeholder="Call-to-sale %" className="rounded-2xl border px-4 py-3 text-sm" />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input name="costPerLead" required type="number" defaultValue={selected?.costPerLead || 80} placeholder="Ad cost per lead ($)" className="rounded-2xl border px-4 py-3 text-sm" />
            <input name="workingDays" required type="number" defaultValue={selected?.workingDays || 26} placeholder="Working days" className="rounded-2xl border px-4 py-3 text-sm" />
          </div>
          <select name="preferredPlatform" defaultValue={selected?.preferredPlatform || "Meta"} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option>Meta</option>
            <option>Google</option>
            <option>Both</option>
          </select>
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Calculate plan</button>
        </form>

        <section>
          {!selected ? (
            <EmptyState title="No income plans yet" text="Enter your target and assumptions to calculate your first plan." />
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Monthly target (USD)" value={usd(selected.incomeTarget)} />
                <StatCard label="Required sales" value={Math.ceil(selected.requiredSales)} />
                <StatCard label="Required leads" value={Math.ceil(selected.requiredLeads)} />
                <StatCard label="Required calls" value={Math.ceil(selected.requiredCalls)} />
                <StatCard label="Monthly ads budget ($)" value={usd(selected.monthlyAdBudget)} />
                <StatCard label="Daily ads budget ($)" value={usd(selected.dailyAdBudget)} />
                <StatCard label="Daily calls needed" value={Math.ceil(selected.dailyCalls)} />
                <StatCard label="Suggested plan" value={selected.recommendedPlan} />
                <StatCard label="Expected ROI" value={`${expectedRoi.toFixed(1)}x`} />
              </div>
              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="font-semibold">AI Recommendation</p>
                {recommendation && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <Info title="Best ad strategy" text={recommendation.bestAdStrategy} />
                    <Info title="Suggested audience" text={recommendation.suggestedAudience} />
                    <Info title="Calling script improvement" text={recommendation.callingScriptImprovement} />
                    <Info title="Follow-up frequency" text={recommendation.followUpFrequency} />
                    <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 md:col-span-2"><strong>Risk warning:</strong> {recommendation.riskWarning}</div>
                  </div>
                )}
              </section>
              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <p className="font-semibold">Volume chart</p>
                <div className="mt-4 space-y-3">
                  <Bar label="Leads" value={selected.requiredLeads} max={Math.max(selected.requiredLeads, selected.requiredCalls, selected.requiredSales)} />
                  <Bar label="Calls" value={selected.requiredCalls} max={Math.max(selected.requiredLeads, selected.requiredCalls, selected.requiredSales)} />
                  <Bar label="Sales" value={selected.requiredSales} max={Math.max(selected.requiredLeads, selected.requiredCalls, selected.requiredSales)} />
                </div>
              </section>
            </div>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">History</p>
        {history.length === 0 ? <p className="mt-3 text-sm text-slate-500">No saved plans yet.</p> : (
          <div className="mt-3 divide-y divide-slate-100">
            {history.map((plan) => (
              <Link key={plan.id} href={`/dashboard/income-planner?planId=${plan.id}`} className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row">
                <span className="font-medium">{usd(plan.incomeTarget)} target - {plan.recommendedPlan}</span>
                <span className="text-slate-500">{plan.createdAt.toLocaleString()}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Info({ title, text }: { title: string; text: string }) {
  return <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>{title}</strong><p className="mt-2 text-slate-600">{text}</p></div>;
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const width = max ? Math.max(6, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><span>{Math.ceil(value)}</span></div>
      <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-gold" style={{ width: `${width}%` }} /></div>
    </div>
  );
}
