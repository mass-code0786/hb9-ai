"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[dashboard.error]", error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <p className="text-lg font-semibold text-slate-950">Dashboard data is temporarily unavailable.</p>
      <p className="mt-2 text-sm text-slate-500">The page can be retried without losing your session.</p>
      <div className="mt-5 flex justify-center gap-3">
        <button onClick={reset} className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Try again</button>
        <Link href="/dashboard" className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-semibold text-ink">Dashboard home</Link>
      </div>
    </div>
  );
}
