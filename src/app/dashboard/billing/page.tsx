import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge, StatCard } from "@/components/ui";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function BillingPage() {
  const { invoices, organization } = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      const [invoices, organization] = await Promise.all([
        prisma.billingInvoice.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
        prisma.organization.findUnique({ where: { id: organizationId } })
      ]);
      return { invoices, organization };
    },
    () => ({ invoices: [], organization: null }),
    "dashboard.billing"
  );
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Billing</h1>
      <p className="mt-2 text-sm text-slate-500">HB9 AI Premium License and managed API wallet billing.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2"><StatCard label="License" value={organization?.licenseStatus || "pending"} /><StatCard label="Managed API Wallet" value={`$${((organization?.managedApiWalletCents || 0) / 100).toFixed(2)}`} /></div>
      <div className="mt-6 flex gap-3"><Link href="/dashboard/subscription" className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white">License & Wallet</Link><Link href="/dashboard/payments" className="rounded-2xl border px-5 py-3 text-sm font-semibold">Payment History</Link></div>
      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {invoices.length === 0 ? <EmptyState title="No invoices" text="License invoices will appear here after activation." /> : invoices.map((invoice) => (
          <div key={invoice.id} className="flex flex-col justify-between gap-2 border-b py-3 text-sm sm:flex-row"><span><span className="font-medium">{invoice.invoiceNumber}</span><span className="ml-2 text-slate-500">Premium license · ${invoice.amountCents / 100}</span></span><StatusBadge>{invoice.status}</StatusBadge></div>
        ))}
      </div>
    </div>
  );
}
