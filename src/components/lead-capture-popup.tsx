"use client";

import { useEffect, useState } from "react";

export function LeadCapturePopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const seen = window.localStorage.getItem("zenith_lead_popup_seen");
    const timer = window.setTimeout(() => {
      if (!seen) setOpen(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-ink shadow-premium">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold">Want AI to call your leads?</p>
          <p className="mt-1 text-sm text-slate-500">Share your details and we’ll create a demo lead.</p>
        </div>
        <button
          onClick={() => {
            window.localStorage.setItem("zenith_lead_popup_seen", "true");
            setOpen(false);
          }}
          className="rounded-xl border px-2 py-1 text-xs"
        >
          Close
        </button>
      </div>
      <form action="/api/lead-capture" method="post" className="mt-4 grid gap-2">
        <input name="name" required placeholder="Name" className="rounded-2xl border px-4 py-3 text-sm" />
        <input name="phone" required placeholder="Phone" className="rounded-2xl border px-4 py-3 text-sm" />
        <input name="business" required placeholder="Business" className="rounded-2xl border px-4 py-3 text-sm" />
        <button className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Request AI call</button>
      </form>
    </div>
  );
}
