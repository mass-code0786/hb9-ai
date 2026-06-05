import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

function tone(status: string): "green" | "red" | "gold" | "slate" {
  if (status === "confirmed" || status === "finished") return "green";
  if (status === "failed" || status === "expired") return "red";
  if (status === "waiting" || status === "confirming") return "gold";
  return "slate";
}

export default async function AdminPaymentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const params = await searchParams;
  const payments = await prisma.paymentHistory.findMany({
    where: params.status ? { status: params.status } : {},
    include: { organization: true },
    orderBy: { createdAt: "desc" },
    take: 200
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Admin Payments</h1>
      <p className="mt-2 text-sm text-slate-500">NOWPayments USDT BEP20 license and wallet payments. Super admin verifies license activation.</p>
      <form className="mt-6 flex gap-2">
        <select name="status" defaultValue={params.status || ""} className="rounded-2xl border px-4 py-2 text-sm">
          <option value="">All statuses</option>
          {["waiting", "confirming", "confirmed", "finished", "failed", "expired"].map((status) => <option key={status} value={status}>{status}</option>)}
        </select>
        <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </form>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[980px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Order</th><th>Organization</th><th>Type</th><th>Amount</th><th>Network</th><th>Address</th><th>Status</th><th>Action</th><th>Created</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td className="py-3 font-medium">{payment.orderId}</td>
                <td>{payment.organization.name}</td>
                <td>{payment.paymentType === "wallet_recharge" ? "Wallet recharge" : "Premium license"}</td>
                <td>{payment.payAmount ? `${payment.payAmount} USDT` : `$${payment.amountUsdCents / 100}`}</td>
                <td>{payment.payCurrency.toUpperCase()} {payment.network}</td>
                <td className="max-w-56 truncate">{payment.depositAddress || "pending"}</td>
                <td><StatusBadge tone={tone(payment.status)}>{payment.status}</StatusBadge></td>
                <td>{payment.paymentType === "license" && (payment.status === "confirmed" || payment.status === "finished") ? <form action={`/api/admin/payments/${payment.id}/activate-license`} method="post"><button className="rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">Activate License</button></form> : "—"}</td>
                <td>{payment.createdAt.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
