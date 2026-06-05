import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Hb9CoinsPage() {
  const { organizationId } = await requireOrganization();
  const [organization, transactions] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, select: { hb9CoinBalance: true } }),
    prisma.hb9CoinTransaction.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 200 })
  ]);
  const credits = transactions.filter((item) => item.type === "credit").reduce((sum, item) => sum + item.amount, 0);
  const debits = transactions.filter((item) => item.type === "debit").reduce((sum, item) => sum + item.amount, 0);
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">HB9 Coins</h1>
      <p className="mt-2 text-sm text-slate-500">Your reward balance and transaction history.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3"><StatCard label="HB9 Coin Balance" value={`${organization?.hb9CoinBalance || 0} HB9`} /><StatCard label="Credits" value={`${credits} HB9`} /><StatCard label="Debits" value={`${debits} HB9`} /></div>
      <section className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[680px] w-full text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Type</th><th>Amount</th><th>Reward Notes</th><th>Date</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{transactions.map((transaction) => <tr key={transaction.id}><td className="py-3 capitalize">{transaction.type}</td><td>{transaction.amount} HB9</td><td>{transaction.note}</td><td>{transaction.createdAt.toLocaleString()}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
