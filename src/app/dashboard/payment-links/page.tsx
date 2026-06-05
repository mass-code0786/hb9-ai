import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { CopyButton } from "@/components/copy-button";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

const tones = {
  created: "gold",
  sent: "green",
  paid: "green",
  failed: "red",
  expired: "red"
} as const;

export default async function PaymentLinksPage() {
  const paymentLinks = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      return prisma.paymentLink.findMany({
        where: { organizationId },
        include: { lead: true, proposal: true },
        orderBy: { createdAt: "desc" },
        take: 100
      });
    },
    () => []
  );
  const paid = paymentLinks.filter((link) => link.status === "paid");
  const paidValue = paid.reduce((sum, link) => sum + link.amount, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Payment Links</h1>
      <p className="mt-2 text-sm text-slate-500">Send payment links after proposal approval. Links do not auto-charge customers.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Payment links" value={paymentLinks.length} />
        <StatCard label="Paid links" value={paid.length} />
        <StatCard label="Paid value" value={`$${Math.round(paidValue).toLocaleString("en-US")}`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {paymentLinks.length === 0 ? <EmptyState title="No payment links" text="Create payment links from proposal rows or after hot lead proposals." /> : (
          <>
          <div className="space-y-3 md:hidden">
            {paymentLinks.map((link) => (
              <article key={link.id} className="rounded-2xl border border-slate-200 p-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{link.lead?.name || "Unknown lead"}</p>
                    <p className="text-xs text-slate-500">{link.lead?.email || link.lead?.phone || "No contact"}</p>
                  </div>
                  <StatusBadge tone={tones[link.status]}>{link.status}</StatusBadge>
                </div>
                <p className="mt-3 text-lg font-bold text-slate-950">${link.amount.toLocaleString("en-US")}</p>
                <p className="text-xs text-slate-500">{link.proposal?.planName || link.description}</p>
                <div className="mt-3 flex items-center gap-2">
                  <a href={link.paymentUrl} className="min-w-0 flex-1 truncate rounded-xl bg-slate-50 px-3 py-2 text-xs text-gold">{link.paymentUrl}</a>
                  <CopyButton text={link.paymentUrl} />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <form action={`/api/payment-links/${link.id}/send`} method="post">
                    <button className="w-full rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">Send</button>
                  </form>
                  <form action={`/api/payment-links/${link.id}/mark-paid`} method="post">
                    <button className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold">Mark paid</button>
                  </form>
                </div>
              </article>
            ))}
          </div>
          <div className="table-scroll hidden md:block">
            <table className="min-w-[1100px] w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="py-3">Lead</th><th>Proposal</th><th>Amount</th><th>Status</th><th>URL</th><th>Send</th><th>Mark paid</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paymentLinks.map((link) => (
                  <tr key={link.id}>
                    <td className="py-3 font-medium">{link.lead?.name || "Unknown lead"}<p className="text-xs text-slate-500">{link.lead?.email || link.lead?.phone || "No contact"}</p></td>
                    <td>{link.proposal?.planName || "-"}</td>
                    <td>${link.amount.toLocaleString("en-US")}</td>
                    <td><StatusBadge tone={tones[link.status]}>{link.status}</StatusBadge></td>
                    <td className="max-w-xs truncate">
                      <a href={link.paymentUrl} className="text-gold">{link.paymentUrl}</a>
                      <span className="ml-2"><CopyButton text={link.paymentUrl} /></span>
                    </td>
                    <td>
                      <form action={`/api/payment-links/${link.id}/send`} method="post">
                        <button className="rounded-xl bg-ink px-3 py-1 text-xs font-semibold text-white">Send</button>
                      </form>
                    </td>
                    <td>
                      <form action={`/api/payment-links/${link.id}/mark-paid`} method="post">
                        <button className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold">Mark paid</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>
    </div>
  );
}
