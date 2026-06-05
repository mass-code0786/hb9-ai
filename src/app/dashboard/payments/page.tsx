import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

function tone(status: string): "green" | "red" | "gold" | "slate" {
  if (status === "confirmed" || status === "finished") return "green";
  if (status === "failed" || status === "expired") return "red";
  if (status === "confirming" || status === "waiting") return "gold";
  return "slate";
}

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<{ paymentId?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const [payments, selected] = await Promise.all([
    prisma.paymentHistory.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 50 }),
    params.paymentId ? prisma.paymentHistory.findFirst({ where: { id: params.paymentId, organizationId } }) : null
  ]);
  const active = selected || payments[0] || null;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Payments</h1>
      <p className="mt-2 text-sm text-slate-500">NOWPayments license and wallet payment history. USDT BEP20 is the only accepted currency/network.</p>
      {active && (
        <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div>
              <p className="text-lg font-semibold text-slate-950">{active.paymentType === "wallet_recharge" ? "Managed API Wallet Recharge" : "HB9 AI Premium License"}</p>
              <p className="mt-1 text-sm text-slate-500">Order {active.orderId}</p>
            </div>
            <StatusBadge tone={tone(active.status)}>{active.status}</StatusBadge>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-[1fr_240px]">
            <div className="space-y-3 text-sm">
              <Row label="Payment amount" value={active.payAmount ? `${active.payAmount} USDT` : `$${active.amountUsdCents / 100}`} />
              <Row label="Currency" value="USDT" />
              <Row label="Network" value="BEP20" />
              <Row label="Deposit address" value={active.depositAddress || "Waiting for NOWPayments address"} />
              <Row label="NOWPayments ID" value={active.nowPaymentsPaymentId || "Pending"} />
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-center">
              {active.qrCodeUrl ? <img src={active.qrCodeUrl} alt="USDT BEP20 payment QR code" className="mx-auto h-52 w-52" /> : <div className="grid h-52 place-items-center text-sm text-slate-500">QR code pending</div>}
              <p className="mt-2 text-xs text-slate-500">Scan to pay USDT BEP20</p>
            </div>
          </div>
          <form action={`/api/subscription/payments/${active.id}/status`} method="post" className="mt-5">
            <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Refresh payment status</button>
          </form>
        </section>
      )}
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {payments.length === 0 ? <EmptyState title="No payments" text="License and wallet payments will appear here after checkout." /> : (
          <div className="divide-y divide-slate-100">
            {payments.map((payment) => (
              <a key={payment.id} href={`/dashboard/payments?paymentId=${payment.id}`} className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row">
                <span className="font-medium">{payment.orderId}</span>
                <span className="text-slate-500">{payment.planType} - ${payment.amountUsdCents / 100} - {payment.network}</span>
                <StatusBadge tone={tone(payment.status)}>{payment.status}</StatusBadge>
              </a>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase text-slate-500">{label}</p>
      <p className="mt-1 break-all text-slate-950">{value}</p>
    </div>
  );
}
