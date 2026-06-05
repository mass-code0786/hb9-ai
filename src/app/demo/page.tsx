import Link from "next/link";
import { DemoFlow } from "@/components/demo-flow";

export default function SalesDemoPage() {
  return (
    <main className="min-h-screen bg-ink text-white">
      <section className="mx-auto grid min-h-screen max-w-6xl items-center gap-8 px-6 py-12 lg:grid-cols-[1fr_440px]">
        <div>
          <Link href="/" className="text-sm font-semibold text-champagne">HB9 AI</Link>
          <h1 className="mt-6 text-5xl font-bold leading-tight md:text-7xl">Try a live AI sales call</h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Experience a consent-based AI caller that introduces your offer, handles objections, summarizes the call, and creates follow-up actions.
          </p>
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/10 p-5">
            <p className="font-semibold text-champagne">Demo status</p>
            <p className="mt-2 text-sm text-slate-300">After submitting the form, the AI Agent is calling you now status appears while the demo call runs and the result page shows a sample transcript.</p>
          </div>
          <div className="mt-6">
            <DemoFlow />
          </div>
        </div>
        <form action="/api/demo-call" method="post" className="rounded-2xl bg-white p-6 text-ink shadow-premium">
          <p className="text-2xl font-bold">Start demo call</p>
          <input name="name" required placeholder="Name" className="mt-5 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="phone" required placeholder="Phone" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="businessType" required className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="">Business type</option>
            <option>MLM</option><option>Real Estate</option><option>Coaching</option><option>Insurance</option><option>E-commerce</option>
          </select>
          <label className="mt-4 flex items-start gap-2 text-sm text-slate-600">
            <input name="consentGiven" type="checkbox" value="true" required className="mt-1" />
            I consent to receive this AI demo call and follow-up.
          </label>
          <button className="mt-5 w-full rounded-2xl bg-gold px-5 py-3 font-semibold text-ink">AI Agent is calling you now</button>
          <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <p className="font-semibold text-slate-900">Sample transcript</p>
            <p className="mt-2">AI: Hi, this is HB9 AI. You requested a demo. Is this a good time?</p>
            <p className="mt-1">Lead: Yes, tell me more.</p>
            <p className="mt-1">AI: I can call consented leads, save transcripts, and send follow-ups.</p>
          </div>
        </form>
      </section>
    </main>
  );
}
