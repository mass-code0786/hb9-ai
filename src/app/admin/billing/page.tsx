import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

function modeLabel(providerMode?: string | null) {
  return providerMode === "bring_your_own_keys" ? "BYOK" : "HB9 Managed APIs";
}

export default async function AdminBillingPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const params = await searchParams;
  const invoices = await prisma.billingInvoice.findMany({
    where: params.status ? { status: params.status } : {},
    include: { organization: true },
    orderBy: { createdAt: "desc" }
  });
  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><h1 className="text-2xl font-bold text-slate-950">Admin Billing</h1><p className="mt-2 text-sm text-slate-500">Invoices, plan types, provider modes, payment status, and exports.</p></div>
        <a href="/api/admin/billing/export" className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold">Export invoices CSV</a>
      </div>
      <form className="mt-6 flex gap-2">
        <select name="status" className="rounded-2xl border px-4 py-2 text-sm"><option value="">All</option><option value="paid">Paid</option><option value="draft">Unpaid</option></select>
        <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </form>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[900px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Invoice</th><th>Organization</th><th>Plan</th><th>Provider mode</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map((invoice) => (
              <tr key={invoice.id}>
                <td className="py-3 font-medium">{invoice.invoiceNumber}</td>
                <td>{invoice.organization.name}</td>
                <td className="capitalize">{invoice.planType}</td>
                <td>{modeLabel(invoice.providerMode)}</td>
                <td>${invoice.amountCents / 100}</td>
                <td><StatusBadge tone={invoice.status === "paid" ? "green" : "gold"}>{invoice.status}</StatusBadge></td>
                <td>{invoice.status !== "paid" && <form action={`/api/admin/billing/${invoice.id}/mark-paid`} method="post"><button className="rounded-xl border px-3 py-1 text-xs">Mark paid</button></form>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
