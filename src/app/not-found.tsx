import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <section className="max-w-md rounded-2xl bg-white p-6 text-center shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Page not found</p>
        <p className="mt-2 text-sm text-slate-500">The page or workspace item does not exist.</p>
        <Link href="/dashboard" className="mt-5 inline-flex rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white">Go to dashboard</Link>
      </section>
    </main>
  );
}
