import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatusBadge, StatCard } from "@/components/ui";
import { premiumFeatures } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function LicenseWalletPage() {
  const { organizationId } = await requireOrganization();
  const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">License & Managed API Wallet</h1>
      <p className="mt-2 text-sm text-slate-500">One-time premium license and pay-as-you-use managed APIs.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <StatCard label="License Status" value={organization?.licenseStatus || "pending"} />
        <StatCard label="Managed API Wallet" value={`$${((organization?.managedApiWalletCents || 0) / 100).toFixed(2)}`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div><p className="text-xl font-bold">HB9 AI Premium License</p><p className="mt-2 text-3xl font-bold text-royal">$500 One-Time Payment</p><p className="mt-2 text-sm text-slate-500">Buy Once. Use Forever. Pay with USDT on BEP20 via NOWPayments. Admin verification activates the license.</p></div>
          <StatusBadge tone={organization?.licenseStatus === "active" ? "green" : "gold"}>{organization?.licenseStatus || "pending"}</StatusBadge>
        </div>
        {organization?.licenseStatus !== "active" && <form action="/api/subscription/create" method="post" className="mt-5"><input type="hidden" name="plan" value="premium" /><input type="hidden" name="providerMode" value={organization?.providerMode || "bring_your_own_keys"} /><button className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white">Buy License with USDT BEP20</button></form>}
        <ul className="mt-6 grid gap-2 text-sm text-slate-600 sm:grid-cols-2">{premiumFeatures.map((feature) => <li key={feature}>• {feature}</li>)}</ul>
      </section>
      <section className="mt-6 rounded-2xl bg-white p-6 shadow-sm">
        <p className="font-semibold">Recharge Managed API Wallet</p>
        <p className="mt-1 text-sm text-slate-500">Usage is deducted from this wallet when Platform Managed APIs mode is selected.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[10, 50, 100].map((amount) => <form key={amount} action="/api/wallet/recharge" method="post"><input type="hidden" name="amount" value={amount} /><button className="w-full rounded-2xl border border-royal px-4 py-3 text-sm font-semibold text-royal">${amount}</button></form>)}
          <form action="/api/wallet/recharge" method="post" className="flex gap-2"><input name="amount" type="number" min="10" required placeholder="Custom" className="min-w-0 flex-1 rounded-2xl border px-3 py-2 text-sm" /><button className="rounded-2xl bg-royal px-4 text-sm font-semibold text-white">Pay</button></form>
        </div>
      </section>
    </div>
  );
}
