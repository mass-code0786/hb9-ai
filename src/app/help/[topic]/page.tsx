import Link from "next/link";
import { notFound } from "next/navigation";

const docs: Record<string, { title: string; body: string[] }> = {
  "getting-started": { title: "Getting started", body: ["Register your workspace.", "Complete onboarding.", "Connect providers or use mock mode.", "Run a demo campaign."] },
  "upload-leads": { title: "Upload leads", body: ["Use CSV columns: name, phone, email, source, consentGiven, consentText.", "Only consented leads are eligible for campaigns.", "DND numbers are always skipped."] },
  "create-ai-agent": { title: "Create AI agent", body: ["Choose Hindi, English, or Hinglish.", "Add intro, objection handling, closing, and follow-up scripts.", "Preview sample conversation before use."] },
  "run-campaign": { title: "Run campaign", body: ["Select an AI agent and consented leads.", "Confirm compliance.", "Start campaign and review skipped lead summary."] },
  "create-ai-ads": { title: "Create AI ads", body: ["Use AI Ads Agent to generate copy and creative ideas.", "Ads are assist-only and require manual publishing approval.", "Review mock optimization suggestions."] },
  "build-funnel": { title: "Build funnel", body: ["Connect ad creative, demo page, AI calling agent, campaign, and WhatsApp template.", "Captured leads can route into a selected funnel.", "Review funnel analytics."] },
  billing: { title: "Billing", body: ["HB9 AI uses a $500 one-time premium license.", "Managed API usage is paid from the wallet.", "Invoices are visible in Billing."] },
  compliance: { title: "Compliance", body: ["Use consent-based leads only.", "Maintain DND list.", "Export compliance reports.", "Audit logs track sensitive changes."] }
};

export default async function HelpTopicPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const doc = docs[topic];
  if (!doc) notFound();
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <article className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-sm">
        <Link href="/help" className="text-sm font-semibold text-gold">Help Center</Link>
        <h1 className="mt-4 text-4xl font-bold text-slate-950">{doc.title}</h1>
        <div className="mt-6 space-y-4">
          {doc.body.map((item) => <p key={item} className="rounded-2xl bg-slate-50 p-4 text-slate-700">{item}</p>)}
        </div>
      </article>
    </main>
  );
}
