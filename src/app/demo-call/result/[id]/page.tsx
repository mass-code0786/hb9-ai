import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { maskPhone } from "@/lib/security/mask";

export default async function DemoCallResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const call = await prisma.callLog.findUnique({ where: { id }, include: { lead: true, campaign: { include: { aiAgent: true } } } });
  if (!call) notFound();
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-premium">
        <p className="text-2xl font-bold">Demo call result</p>
        <p className="mt-2 text-sm text-slate-500">{call.lead.name} - {maskPhone(call.phone)}</p>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Status:</strong> {call.status}</div>
          <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Outcome:</strong> {call.outcome || "-"}</div>
          <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Agent:</strong> {call.campaign.aiAgent.name}</div>
        </div>
        <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">{call.aiSummary || "No summary available"}</div>
        <pre className="mt-5 whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 text-sm text-slate-100">{call.transcriptText || "No transcript generated"}</pre>
        <div className="mt-5 rounded-2xl bg-slate-50 p-5">
          <p className="font-bold text-slate-950">Want to earn $50,000/month?</p>
          <p className="mt-2 text-sm text-slate-600">Calculate your ad + call plan and see how many leads and calls you need.</p>
          <a href="/income-calculator?incomeTarget=50000" className="mt-4 inline-flex rounded-2xl bg-gold px-5 py-3 text-sm font-semibold text-ink">Calculate plan</a>
        </div>
      </section>
    </main>
  );
}
