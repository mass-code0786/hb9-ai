"use client";

import { useEffect, useState } from "react";

const content: Record<string, string[]> = {
  dashboard: ["Review usage and referrals.", "Watch campaign outcomes.", "Use Launch to verify production readiness."],
  leads: ["Upload consent-based leads.", "Check consent badges.", "Mark opt-outs as DND."],
  campaigns: ["Create a campaign.", "Confirm consent before starting.", "Review progress and skipped leads."],
  funnels: ["Connect ads to lead capture.", "Route leads into AI calls.", "Review WhatsApp sequences and conversion."]
};

export function GuidedTour({ page }: { page: keyof typeof content }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!window.localStorage.getItem(`tour_${page}`)) setOpen(true);
  }, [page]);
  if (!open) return null;
  return (
    <section className="mb-6 rounded-2xl border border-gold/30 bg-amber-50 p-4 text-sm text-amber-950">
      <div className="flex justify-between gap-3">
        <p className="font-bold">Quick tour</p>
        <button
          onClick={() => {
            window.localStorage.setItem(`tour_${page}`, "done");
            setOpen(false);
          }}
          className="rounded-xl border border-amber-200 px-3 py-1 text-xs"
        >
          Got it
        </button>
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-3">
        {content[page].map((item) => <div key={item} className="rounded-xl bg-white/70 p-3">{item}</div>)}
      </div>
    </section>
  );
}
