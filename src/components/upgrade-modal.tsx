"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";

export function UpgradeModal() {
  const params = useSearchParams();
  const limit = params.get("limit");
  if (limit !== "reached") return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4">
      <section className="max-w-md rounded-2xl bg-white p-6 text-center shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Your AI has used all calls</p>
        <p className="mt-2 text-sm text-slate-500">Upgrade your HB9 Managed API plan or switch to BYOK to remove AI call limits while keeping platform limits.</p>
        <Link href="/pricing" className="mt-5 inline-flex rounded-2xl bg-gold px-5 py-3 text-sm font-semibold text-ink">Upgrade to continue</Link>
      </section>
    </div>
  );
}
