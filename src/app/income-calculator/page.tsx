import Link from "next/link";
import { usd } from "@/lib/income-planner";

export default async function PublicIncomeCalculatorPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const incomeTarget = Number(params.incomeTarget || 100000);
  const profitPerSale = Number(params.profitPerSale || 5000);
  const conversion = Number(params.conversion || 10);
  const costPerLead = Number(params.costPerLead || 80);
  const workingDays = 26;
  const requiredSales = incomeTarget / Math.max(profitPerSale, 1);
  const requiredCalls = requiredSales / Math.max(conversion / 100, 0.001);
  const requiredLeads = requiredCalls / 0.6;
  const monthlyAdBudget = requiredLeads * costPerLead;
  const dailyCalls = requiredCalls / workingDays;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm font-semibold text-gold">HB9 AI</Link>
        <div className="mt-6 grid gap-6 lg:grid-cols-[420px_1fr]">
          <form className="rounded-2xl bg-white p-6 shadow-premium">
            <h1 className="text-3xl font-bold text-slate-950">Income Goal Calculator</h1>
            <p className="mt-2 text-sm text-slate-500">No login required. Estimate your ad + call plan before starting.</p>
            <input name="incomeTarget" type="number" defaultValue={incomeTarget} placeholder="Monthly income target in USD" className="mt-5 w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="profitPerSale" type="number" defaultValue={profitPerSale} placeholder="Profit per sale ($)" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="conversion" type="number" defaultValue={conversion} placeholder="Call-to-sale conversion %" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="costPerLead" type="number" defaultValue={costPerLead} placeholder="Cost per lead ($)" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Calculate</button>
          </form>
          <section className="rounded-2xl bg-white p-6 shadow-premium">
            <h2 className="text-2xl font-bold text-slate-950">Your estimated roadmap</h2>
            <p className="mt-2 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">These are estimates, not income guarantees. Actual results depend on offer, audience, ad quality, sales conversion, and compliance.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Card label="Monthly ad budget ($)" value={usd(monthlyAdBudget)} />
              <Card label="Required leads" value={Math.ceil(requiredLeads).toLocaleString("en-US")} />
              <Card label="Required calls" value={Math.ceil(requiredCalls).toLocaleString("en-US")} />
              <Card label="Daily call target" value={Math.ceil(dailyCalls).toLocaleString("en-US")} />
            </div>
            <Link href="/register" className="mt-6 inline-flex rounded-2xl bg-gold px-5 py-3 text-sm font-semibold text-ink">Start with HB9 AI</Link>
          </section>
        </div>
      </section>
    </main>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
