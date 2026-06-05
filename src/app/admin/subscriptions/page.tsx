import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

function tone(status: string): "green" | "red" | "gold" | "slate" {
  if (status === "active") return "green";
  if (status === "expired" || status === "past_due") return "red";
  if (status === "trial") return "gold";
  return "slate";
}

export default async function AdminSubscriptionsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");

  const organizations = await prisma.organization.findMany({
    include: { subscriptionPlan: true, paymentHistory: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: { createdAt: "desc" }
  });
  const active = organizations.filter((org) => org.subscriptionStatus === "active").length;
  const expiring = organizations.filter((org) => {
    if (!org.subscriptionExpiresAt) return false;
    const diff = org.subscriptionExpiresAt.getTime() - Date.now();
    return diff > 0 && diff <= 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Admin Licenses</h1>
          <p className="mt-2 text-sm text-slate-500">Permanent license status and latest NOWPayments payment.</p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Organizations" value={organizations.length} />
        <StatCard label="Active licenses" value={active} />
        <StatCard label="Expiring licenses" value={expiring} />
      </div>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[920px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Organization</th><th>License</th><th>Mode</th><th>Status</th><th>Activated</th><th>Latest payment</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {organizations.map((org) => (
              <tr key={org.id}>
                <td className="py-3 font-medium">{org.name}</td>
                <td>{org.subscriptionPlan?.name || org.planType}</td>
                <td>{org.providerMode === "bring_your_own_keys" ? "BYOK" : "Managed"}</td>
                <td><StatusBadge tone={tone(org.licenseStatus)}>{org.licenseStatus}</StatusBadge></td>
                <td>{org.licenseActivatedAt?.toLocaleDateString() || "-"}</td>
                <td>{org.paymentHistory[0]?.status || "none"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
