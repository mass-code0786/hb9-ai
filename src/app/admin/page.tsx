import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatCard } from "@/components/ui";
import { DashboardShell } from "@/components/dashboard-shell";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");

  const [organizations, users, calls, campaigns, logs, plans] = await Promise.all([
    prisma.organization.count(),
    prisma.user.count(),
    prisma.callLog.count(),
    prisma.campaign.count(),
    prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { user: true, organization: true } }),
    prisma.subscriptionPlan.findMany({ orderBy: { priceCents: "asc" } })
  ]);

  return (
    <DashboardShell>
      <div>
        <h1 className="text-2xl font-bold text-slate-950">Admin</h1>
        <p className="mt-2 text-sm text-slate-500">Super admin control plane.</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Organizations" value={organizations} />
          <StatCard label="Users" value={users} />
          <StatCard label="Calls" value={calls} />
          <StatCard label="Campaigns" value={campaigns} />
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-4">
          {[
            ["/admin/organizations", "Organizations"],
            ["/admin/users", "Users"],
            ["/admin/billing", "Billing"],
            ["/admin/payments", "Payments"],
            ["/admin/subscriptions", "Licenses"],
            ["/admin/analytics", "Analytics"],
            ["/admin/revenue", "Revenue"],
            ["/admin/client-success", "Client Success"]
            ,["/admin/hb9-coins", "HB9 Coins"]
            ,["/admin/provider-settings", "Provider Settings"]
          ].map(([href, label]) => (
            <Link key={href} href={href} className="zenith-card p-5 font-semibold text-ink transition hover:-translate-y-0.5 hover:border-royal/40 hover:text-royal hover:shadow-blue">
              {label}
            </Link>
          ))}
        </div>
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section className="zenith-card p-5">
            <p className="font-semibold">License products</p>
            <div className="mt-3 divide-y divide-slate-100">{plans.map((plan) => <div key={plan.id} className="flex justify-between py-3 text-sm"><span>{plan.name}</span><span>${plan.priceCents / 100}</span></div>)}</div>
          </section>
          <section className="zenith-card p-5">
            <p className="font-semibold">Recent audit logs</p>
            <div className="mt-3 divide-y divide-slate-100">{logs.map((log) => <div key={log.id} className="py-3 text-sm"><p className="font-medium">{log.action} · {log.entityType}</p><p className="text-slate-500">{log.user?.email || "system"} · {log.organization?.name || "global"}</p></div>)}</div>
          </section>
        </div>
      </div>
    </DashboardShell>
  );
}
