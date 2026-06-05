import Link from "next/link";
import { PricingSelector } from "@/components/pricing-selector";

const faqs = [
  ["Is it legal?", "HB9 AI is built for consent-based calling only, with DND, opt-out handling, and audit logs."],
  ["Can I use my own provider keys?", "Yes. Choose BYOK and add your provider credentials in Settings."],
  ["Can I use managed APIs?", "Yes. Recharge your managed API wallet and usage is deducted from its balance."],
  ["Does it support Hindi?", "Yes. AI agents support Hindi, English, and Hinglish."]
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,#ffffff,#f8fafc_46%,#eef2f7)]">
      <section className="bg-gradient-to-br from-ink via-[#0f3f94] to-royal px-6 py-16 text-white">
        <div className="mx-auto max-w-6xl">
          <Link href="/" className="text-sm font-semibold text-white/80">HB9 AI</Link>
          <h1 className="mt-6 text-4xl font-bold md:text-6xl">HB9 AI Premium License</h1>
          <p className="mt-4 max-w-2xl text-slate-300">$500 one-time payment. Buy once. Use forever.</p>
        </div>
      </section>
      <PricingSelector />
      <section className="mx-auto max-w-4xl px-6 pb-16">
        <h2 className="text-2xl font-bold">FAQ</h2>
        <div className="zenith-card mt-6 divide-y divide-slate-200 p-6">
          {faqs.map(([question, answer]) => (
            <div key={question} className="py-4">
              <p className="font-semibold">{question}</p>
              <p className="mt-1 text-sm text-slate-600">{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
