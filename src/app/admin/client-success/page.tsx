import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";
import { formatMoney, getClientSuccessMetrics } from "@/lib/success/clientSuccess";

export const dynamic = "force-dynamic";

const riskTone = { low: "green", medium: "gold", high: "red" } as const;

export default async function AdminClientSuccessPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin" && session.role !== "owner") redirect("/dashboard");

  const organizations = await prisma.organization.findMany({
    where: { isActive: true },
    include: { subscriptionPlan: true },
    orderBy: { createdAt: "desc" },
    take: 100
  });
  const rows = await Promise.all(organizations.map(async (org) => {
    const metrics = await getClientSuccessMetrics(org.id);
    return { org, metrics };
  }));

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Client Success</h1>
          <p className="mt-2 text-sm text-slate-500">Usage, ROI, churn risk, and upgrade opportunity across active clients.</p>
        </div>
        <Link href="/admin" className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold">Admin home</Link>
      </div>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[1100px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="py-3">Client</th>
              <th>Plan</th>
              <th>Usage</th>
              <th>Leads</th>
              <th>Hot</th>
              <th>Revenue</th>
              <th>ROI</th>
              <th>Churn risk</th>
              <th>Upgrade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(({ org, metrics }) => (
              <tr key={org.id}>
                <td className="py-3 font-medium">
                  {org.companyName || org.name}
                  <p className="text-xs text-slate-500">{org.email || org.slug || org.id}</p>
                </td>
                <td>{org.licenseStatus === "active" ? "HB9 AI Premium License" : "Pending license"}</td>
                <td>{org.totalCallsUsed}/{org.monthlyLimit}</td>
                <td>{metrics.totalLeads}</td>
                <td>{metrics.hotLeads}</td>
                <td>{formatMoney(metrics.estimatedRevenueCents)}</td>
                <td>{metrics.roiPercentage}%</td>
                <td><StatusBadge tone={riskTone[metrics.churnRisk]}>{metrics.churnRisk}</StatusBadge></td>
                <td><StatusBadge tone={metrics.upgradeOpportunity ? "green" : "slate"}>{metrics.upgradeOpportunity ? "Yes" : "Watch"}</StatusBadge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
