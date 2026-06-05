import Link from "next/link";
import { premiumFeatures } from "@/lib/plans";

export function PricingSelector() {
  return (
    <section className="mx-auto max-w-4xl px-6 py-12">
      <article className="zenith-card border-royal/30 p-8 shadow-premium">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-royal">Buy Once. Use Forever.</p>
        <h2 className="mt-3 text-3xl font-bold text-ink">HB9 AI Premium License</h2>
        <p className="mt-4 text-4xl font-bold text-ink">$500 One-Time Payment</p>
        <p className="mt-3 text-sm text-slate-600">Pay securely through NOWPayments using USDT on BEP20 only. Choose BYOK or the managed API wallet after activation.</p>
        <ul className="mt-6 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
          {premiumFeatures.map((feature) => <li key={feature} className="rounded-xl bg-slate-50 px-4 py-3">• {feature}</li>)}
        </ul>
        <Link href="/register?plan=premium" className="zenith-button mt-8 w-full">Buy License</Link>
      </article>
    </section>
  );
}
