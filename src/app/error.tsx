"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("[app.error]", error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <section className="max-w-md rounded-2xl bg-white p-6 text-center shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Service temporarily unavailable</p>
        <p className="mt-2 text-sm text-slate-500">The application could not load its data. Check the database connection and try again.</p>
        <button onClick={reset} className="mt-5 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white">Try again</button>
      </section>
    </main>
  );
}
