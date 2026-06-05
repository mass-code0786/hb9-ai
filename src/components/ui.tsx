import Link from "next/link";
import { clsx } from "clsx";

export function ButtonLink({
  href,
  children,
  variant = "primary"
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex min-h-11 items-center justify-center rounded-2xl px-5 text-sm font-semibold transition",
        variant === "primary"
          ? "bg-gradient-to-r from-royal to-ink text-white shadow-blue hover:-translate-y-0.5 hover:shadow-premium"
          : "border border-silver/50 bg-white/10 text-white hover:border-white/50 hover:bg-white/15"
      )}
    >
      {children}
    </Link>
  );
}

export function StatusBadge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "green" | "red" | "gold" | "slate" }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    red: "bg-red-50 text-red-700 ring-red-200",
    gold: "bg-blue-50 text-royal ring-blue-200",
    slate: "bg-slate-100 text-slate-700 ring-slate-200"
  };
  return (
    <span className={clsx("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1", tones[tone])}>
      {children}
    </span>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-silver bg-white/90 p-8 text-center shadow-glass">
      <p className="text-base font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-sm text-slate-500">{text}</p>
    </div>
  );
}

export function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="zenith-card-metal p-5">
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-ink">{value}</p>
      <div className="mt-4 h-1 rounded-full bg-gradient-to-r from-silver via-light-silver to-royal" />
    </div>
  );
}
