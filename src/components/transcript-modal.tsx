"use client";

import { useState } from "react";
import { maskPhone } from "@/lib/security/mask";

export type TranscriptCall = {
  id: string;
  phone: string;
  status: string;
  outcome: string | null;
  nextAction: string | null;
  aiSummary: string | null;
  transcriptText: string | null;
  lead: { name: string; email: string | null; source: string };
  campaign: { name: string; aiAgent?: { name: string } };
};

export function TranscriptModal({ call }: { call: TranscriptCall }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-gold">
        View Transcript
      </button>
      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4">
          <section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl bg-white p-6 shadow-premium">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xl font-bold text-slate-950">{call.lead.name}</p>
                <p className="mt-1 text-sm text-slate-500">{maskPhone(call.phone)} - {call.lead.email || call.lead.source}</p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-xl border px-3 py-1 text-sm">Close</button>
            </div>
            <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-2xl bg-slate-50 p-4"><strong>Campaign:</strong> {call.campaign.name}</div>
              <div className="rounded-2xl bg-slate-50 p-4"><strong>Agent:</strong> {call.campaign.aiAgent?.name || "Unknown"}</div>
              <div className="rounded-2xl bg-slate-50 p-4"><strong>Outcome:</strong> {call.outcome || call.status}</div>
              <div className="rounded-2xl bg-slate-50 p-4"><strong>Next action:</strong> {call.nextAction || "-"}</div>
            </div>
            <div className="mt-5 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
              <strong>AI summary:</strong> {call.aiSummary || "No summary available"}
            </div>
            <pre className="mt-5 whitespace-pre-wrap rounded-2xl bg-slate-950 p-4 text-sm leading-6 text-slate-100">{call.transcriptText || "No transcript available"}</pre>
          </section>
        </div>
      )}
    </>
  );
}
