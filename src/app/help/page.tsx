import Link from "next/link";

const topics = [
  ["getting-started", "Getting started"],
  ["upload-leads", "Upload leads"],
  ["create-ai-agent", "Create AI agent"],
  ["run-campaign", "Run campaign"],
  ["create-ai-ads", "Create AI ads"],
  ["build-funnel", "Build funnel"],
  ["billing", "Billing"],
  ["compliance", "Compliance"]
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <section className="mx-auto max-w-5xl">
        <h1 className="text-4xl font-bold text-slate-950">Help Center</h1>
        <p className="mt-3 text-slate-600">Client-ready guides for launching HB9 AI.</p>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {topics.map(([slug, title]) => (
            <Link key={slug} href={`/help/${slug}`} className="rounded-2xl bg-white p-5 font-semibold shadow-sm hover:text-gold">{title}</Link>
          ))}
        </div>
      </section>
    </main>
  );
}
