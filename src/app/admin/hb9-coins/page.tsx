import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatCard } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminHb9CoinsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const { q = "" } = await searchParams;
  const organizations = await prisma.organization.findMany({
    where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { companyName: { contains: q, mode: "insensitive" } }, { users: { some: { email: { contains: q, mode: "insensitive" } } } }] } : {},
    include: { users: { take: 1 } },
    orderBy: { name: "asc" },
    take: 100
  });
  const transactions = await prisma.hb9CoinTransaction.findMany({ include: { organization: true, creator: true }, orderBy: { createdAt: "desc" }, take: 100 });
  const total = organizations.reduce((sum, organization) => sum + organization.hb9CoinBalance, 0);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">HB9 Coins</h1>
      <p className="mt-2 text-sm text-slate-500">Super admin reward controls and transaction history.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2"><StatCard label="Visible organizations" value={organizations.length} /><StatCard label="Visible coin balance" value={`${total} HB9`} /></div>
      <form className="mt-6 flex gap-2"><input name="q" defaultValue={q} placeholder="Search organization or user email" className="w-full rounded-2xl border px-4 py-3 text-sm" /><button className="rounded-2xl bg-ink px-5 text-sm font-semibold text-white">Search</button></form>
      <form action="/api/admin/hb9-coins" method="post" className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Credit, debit, or bulk reward</p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <select name="type" className="rounded-2xl border px-4 py-3 text-sm"><option value="credit">Credit coins</option><option value="debit">Debit coins</option></select>
          <input name="amount" type="number" min="1" required placeholder="Amount" className="rounded-2xl border px-4 py-3 text-sm" />
          <input name="note" required placeholder="Reward note" className="rounded-2xl border px-4 py-3 text-sm" />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {organizations.map((organization) => (
            <label key={organization.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm">
              <input type="checkbox" name="organizationIds" value={organization.id} />
              <span><strong>{organization.companyName || organization.name}</strong><br /><span className="text-slate-500">{organization.hb9CoinBalance} HB9 · {organization.users[0]?.email || "No user"}</span></span>
            </label>
          ))}
        </div>
        <button className="mt-4 rounded-2xl bg-royal px-5 py-3 text-sm font-semibold text-white">Apply Reward</button>
      </form>
      <section className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[760px] w-full text-left text-sm"><thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Organization</th><th>Type</th><th>Amount</th><th>Note</th><th>Created by</th><th>Date</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{transactions.map((transaction) => <tr key={transaction.id}><td className="py-3 font-medium">{transaction.organization.name}</td><td className="capitalize">{transaction.type}</td><td>{transaction.amount} HB9</td><td>{transaction.note}</td><td>{transaction.creator.email}</td><td>{transaction.createdAt.toLocaleString()}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
