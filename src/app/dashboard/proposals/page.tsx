import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

const tones = {
  generated: "gold",
  sent: "green",
  viewed: "slate",
  accepted: "green"
} as const;

export default async function ProposalsPage() {
  const proposals = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      return prisma.proposal.findMany({
        where: { organizationId },
        include: { lead: true, campaign: true, paymentLinks: { orderBy: { createdAt: "desc" }, take: 1 } },
        orderBy: { createdAt: "desc" },
        take: 100
      });
    },
    () => []
  );
  const totalValue = proposals.reduce((sum, proposal) => sum + proposal.price, 0);
  const sent = proposals.filter((proposal) => proposal.status === "sent" || proposal.status === "viewed" || proposal.status === "accepted").length;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Sales Proposals</h1>
      <p className="mt-2 text-sm text-slate-500">Professional proposals generated after hot or interested AI calls. No payment links are auto-created.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Proposals" value={proposals.length} />
        <StatCard label="Sent" value={sent} />
        <StatCard label="Pipeline value" value={`$${Math.round(totalValue).toLocaleString("en-US")}`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {proposals.length === 0 ? <EmptyState title="No proposals" text="Hot or interested calls will generate proposals automatically." /> : (
          <div className="table-scroll">
            <table className="min-w-[980px] w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-500">
                <tr><th className="py-3">Client</th><th>Campaign</th><th>Product</th><th>Plan</th><th>Price</th><th>Status</th><th>Payment</th><th>PDF</th><th>Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {proposals.map((proposal) => (
                  <tr key={proposal.id}>
                    <td className="py-3 font-medium">{proposal.clientName}<p className="text-xs text-slate-500">{proposal.email || proposal.phone}</p></td>
                    <td>{proposal.campaign?.name || "Unknown campaign"}</td>
                    <td>{proposal.productName}</td>
                    <td>{proposal.planName}</td>
                    <td>${proposal.price.toLocaleString("en-US")}</td>
                    <td><StatusBadge tone={tones[proposal.status]}>{proposal.status}</StatusBadge></td>
                    <td>
                      {proposal.paymentLinks[0] ? (
                        <a href={proposal.paymentLinks[0].paymentUrl} className="text-gold">{proposal.paymentLinks[0].status}</a>
                      ) : (
                        <form action="/api/payment-links/create" method="post">
                          <input type="hidden" name="leadId" value={proposal.leadId} />
                          <input type="hidden" name="proposalId" value={proposal.id} />
                          <input type="hidden" name="callLogId" value={proposal.callLogId || ""} />
                          <input type="hidden" name="amount" value={proposal.price} />
                          <input type="hidden" name="description" value={`${proposal.planName} for ${proposal.clientName}`} />
                          <button className="rounded-xl bg-ink px-3 py-1 text-xs font-semibold text-white">Create Payment Link</button>
                        </form>
                      )}
                    </td>
                    <td><a href={proposal.pdfUrl} className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold text-gold">Download PDF</a></td>
                    <td>
                      <form action={`/api/proposals/${proposal.id}`} method="post">
                        <button className="rounded-xl bg-ink px-3 py-1 text-xs font-semibold text-white">Resend</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
