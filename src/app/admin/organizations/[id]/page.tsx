import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatCard, StatusBadge } from "@/components/ui";
import { paidPlanTypes, providerModes } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function AdminOrganizationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const { id } = await params;
  const [org, plansDb] = await Promise.all([
    prisma.organization.findUnique({ where: { id }, include: { subscriptionPlan: true, users: true, campaigns: true } }),
    prisma.subscriptionPlan.findMany()
  ]);
  if (!org) redirect("/admin/organizations");
  const calls = await prisma.callLog.count({ where: { campaign: { organizationId: org.id } } });
  const providerBadge = org.providerMode === "bring_your_own_keys" ? "Powered by Your APIs" : "Powered by HB9 Managed APIs";

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">{org.name}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {org.licenseStatus === "active" ? "HB9 AI Premium License" : "Pending license"} - {providerBadge} - <StatusBadge tone={org.isActive ? "green" : "red"}>{org.isActive ? "active" : "suspended"}</StatusBadge>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {org.isActive && (
            <form action="/api/agency/switch" method="post">
              <input type="hidden" name="organizationId" value={org.id} />
              <button className="rounded-2xl bg-gold px-4 py-2 text-sm font-semibold text-ink">View as organization</button>
            </form>
          )}
          <form action={`/api/admin/organizations/${org.id}/status`} method="post">
            <input type="hidden" name="action" value={org.isActive ? "suspend" : "activate"} />
            <button className="rounded-2xl border bg-white px-4 py-2 text-sm font-semibold">{org.isActive ? "Suspend" : "Activate"}</button>
          </form>
          <form action={`/api/admin/organizations/${org.id}/reset-usage`} method="post">
            <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Reset usage</button>
          </form>
        </div>
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Users" value={org.users.length} />
        <StatCard label="Campaigns" value={org.campaigns.length} />
        <StatCard label="Calls" value={calls} />
        <StatCard label="Usage" value={org.providerMode === "bring_your_own_keys" ? `${org.totalCallsUsed}/unlimited AI calls` : `${org.totalCallsUsed}/${org.monthlyLimit}`} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Change plan</p>
        <form action={`/api/admin/organizations/${org.id}/plan`} method="post" className="mt-3 flex flex-col gap-3 sm:flex-row">
          <select name="plan" defaultValue={org.planType} className="rounded-2xl border px-4 py-3 text-sm">
            {paidPlanTypes.map((plan) => <option key={plan} value={plan}>{plan[0].toUpperCase() + plan.slice(1)}</option>)}
          </select>
          <select name="providerMode" defaultValue={org.providerMode} className="rounded-2xl border px-4 py-3 text-sm">
            {providerModes.map((mode) => <option key={mode.key} value={mode.key}>{mode.label}</option>)}
          </select>
          <button className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Update plan</button>
        </form>
        {plansDb.length > 0 && <p className="mt-3 text-xs text-slate-500">Stored plans: {plansDb.map((plan) => plan.name).join(", ")}</p>}
      </section>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Users</p>
        <div className="mt-3 divide-y divide-slate-100">
          {org.users.map((user) => (
            <div key={user.id} className="flex justify-between py-3 text-sm">
              <span>{user.email}</span>
              <span>{user.role}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
