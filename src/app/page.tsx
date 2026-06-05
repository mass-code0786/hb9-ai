import { Bot, CheckCircle2, FileAudio, Megaphone, MessageSquare, ShieldCheck, Users, BarChart3 } from "lucide-react";
import { ButtonLink } from "@/components/ui";
import { LeadCapturePopup } from "@/components/lead-capture-popup";
import { LandingNavbar } from "@/components/landing-navbar";

const features = [
  { title: "AI Calling Agent", icon: Bot },
  { title: "Lead CRM", icon: Users },
  { title: "Campaign Automation", icon: Megaphone },
  { title: "WhatsApp/SMS Follow-up", icon: MessageSquare },
  { title: "Call Recording & Transcript", icon: FileAudio },
  { title: "Analytics Dashboard", icon: BarChart3 },
  { title: "Compliance & Consent", icon: ShieldCheck }
];
const industries = ["MLM", "Real Estate", "Coaching", "Insurance", "E-commerce"];
const benefits = ["Call only consented leads", "Reduce manual follow-up work", "Give managers transcripts and summaries", "Track usage, plans, and ROI", "Bring your own Twilio and OpenAI keys"];

export default async function LandingPage() {
  return (
    <main className="bg-ink text-white">
      <LandingNavbar />
      <LeadCapturePopup />
      <div className="fixed bottom-5 right-5 z-40 hidden md:block">
        <ButtonLink href="/demo">Live AI Call Demo</ButtonLink>
      </div>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(213,166,66,0.20),transparent_30%),linear-gradient(135deg,#07111f,#0b1220_55%,#111827)]" />
        <div className="relative mx-auto grid min-h-[92vh] max-w-7xl items-center gap-10 px-6 py-20 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-gold/30 bg-gold/10 px-4 py-2 text-sm font-semibold text-champagne">
              HB9 AI – Your 24/7 AI Sales Agent
            </p>
            <h1 className="max-w-4xl text-5xl font-bold leading-tight tracking-normal md:text-7xl">Turn Every Lead Into a Customer Automatically With AI</h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              HB9 AI helps businesses automate calls, lead follow-ups, customer engagement, AI agents, and sales conversion from a single platform.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register?plan=premium">Buy License</ButtonLink>
              <ButtonLink href="/demo" variant="secondary">Request Demo</ButtonLink>
              <ButtonLink href="/pricing" variant="secondary">View Features</ButtonLink>
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/10 p-5 shadow-premium backdrop-blur">
            <div className="rounded-2xl bg-white p-5 text-ink">
              <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-sm text-slate-500">Live campaign</p>
                  <p className="text-xl font-bold">Consent Leads - April</p>
                </div>
                <ShieldCheck className="h-9 w-9 text-gold" />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                {["246 Calls", "88 Interested", "0 DND Called"].map((item) => (
                  <div key={item} className="rounded-2xl bg-slate-50 p-4 text-sm font-semibold">{item}</div>
                ))}
              </div>
              <div className="mt-5 space-y-3">
                {["Consent verified before queueing", "Transcript saved", "WhatsApp follow-up pending"].map((item) => (
                  <p key={item} className="flex items-center gap-2 text-sm text-slate-600">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {item}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white px-6 py-20 text-ink lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-16 grid gap-4 md:grid-cols-3">
            {["Secure", "Compliant", "Scalable"].map((badge) => (
              <div key={badge} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-center font-bold">{badge}</div>
            ))}
          </div>
          <section className="mb-16 rounded-2xl bg-slate-950 p-8 text-white">
            <p className="text-sm font-semibold text-champagne">Video/demo</p>
            <h2 className="mt-3 text-3xl font-bold">See HB9 AI call, qualify, and follow up</h2>
            <div className="mt-6 grid min-h-64 place-items-center rounded-2xl border border-white/10 bg-white/10 text-slate-300">Product video placeholder</div>
          </section>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <feature.icon className="h-6 w-6 text-gold" />
                <p className="mt-4 font-semibold">{feature.title}</p>
              </div>
            ))}
          </div>
          <div className="mt-16 rounded-2xl border border-royal/25 bg-slate-50 p-8 text-center">
            <p className="text-lg font-bold">HB9 AI Premium License</p>
            <p className="mt-3 text-4xl font-bold">$500 One-Time Payment</p>
            <p className="mt-3 text-royal">Buy Once. Use Forever.</p>
            <div className="mt-6"><ButtonLink href="/register?plan=premium">Buy License</ButtonLink></div>
          </div>
          <section className="mt-16 rounded-2xl border border-slate-200 bg-slate-50 p-8">
            <h2 className="text-3xl font-bold">Live AI Call Demo</h2>
            <p className="mt-3 max-w-2xl text-slate-600">Enter your number and watch the simulated sales call move from dialing to transcript and result.</p>
            <div className="mt-6"><ButtonLink href="/demo">Try Live AI Call</ButtonLink></div>
          </section>
          <section className="mt-16 rounded-2xl bg-white p-8 shadow-sm">
            <h2 className="text-3xl font-bold">Set Your Income Target</h2>
            <p className="mt-3 max-w-2xl text-slate-600">Enter your monthly goal and HB9 AI Platform estimates the ads budget, required leads, required calls, and sales roadmap.</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-2xl font-bold">$50,000/month</p>
                <p className="mt-2 text-sm text-slate-600">AI calculates ads budget, leads, and calls.</p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-5">
                <p className="text-2xl font-bold">$100,000/month</p>
                <p className="mt-2 text-sm text-slate-600">AI builds a sales roadmap for campaigns and follow-ups.</p>
              </div>
            </div>
            <div className="mt-6"><ButtonLink href="/income-calculator">Plan My Income Goal</ButtonLink></div>
          </section>
          <section className="mt-16">
            <h2 className="text-3xl font-bold">Loved by growth teams</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ["Real Estate Agency", "We called every consented inquiry within minutes and saw faster callbacks."],
                ["Coaching Business", "The Hindi and Hinglish scripts helped us follow up at scale."],
                ["Insurance Team", "DND and audit logs made compliance reviews easier."]
              ].map(([name, quote]) => (
                <article key={name} className="rounded-2xl bg-white p-5 shadow-sm">
                  <p className="text-sm text-slate-600">"{quote}"</p>
                  <p className="mt-4 font-semibold">{name}</p>
                </article>
              ))}
            </div>
          </section>
          <div className="mt-16 grid gap-8 lg:grid-cols-3">
            <section className="lg:col-span-1">
              <h2 className="text-3xl font-bold">Built for high-intent sales teams</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">Run outbound conversations only where consent exists, then measure every call from queue to follow-up.</p>
            </section>
            <section className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
              {industries.map((industry) => <div key={industry} className="rounded-2xl border border-slate-200 bg-slate-50 p-5 font-semibold">{industry}</div>)}
            </section>
          </div>
          <div className="mt-16 grid gap-4 md:grid-cols-2">
            {benefits.map((benefit) => <div key={benefit} className="rounded-2xl border border-slate-200 bg-white p-5 text-sm font-semibold shadow-sm">{benefit}</div>)}
          </div>
          <section className="mt-16 rounded-2xl bg-ink p-8 text-white">
            <h2 className="text-3xl font-bold">Compliance-first by design</h2>
            <p className="mt-3 max-w-3xl text-slate-300">Every campaign requires consent confirmation, DND numbers are excluded from queues, opt-outs update lead status, and admin actions are audit logged.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink href="/demo">Try Live AI Call</ButtonLink>
              <ButtonLink href="/pricing" variant="secondary">See pricing</ButtonLink>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
