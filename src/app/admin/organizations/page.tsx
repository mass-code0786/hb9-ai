import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminOrganizationsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const orgs = await prisma.organization.findMany({
    include: { subscriptionPlan: true, users: true, campaigns: true },
    orderBy: { createdAt: "desc" }
  });
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Organizations</h1>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[900px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Organization</th><th>Plan</th><th>Usage</th><th>Users</th><th>Campaigns</th><th>Status</th><th></th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {orgs.map((org) => (
              <tr key={org.id}>
                <td className="py-3 font-medium">{org.name}</td>
                <td>{org.licenseStatus === "active" ? "HB9 AI Premium License" : "Pending license"}</td>
                <td>{org.totalCallsUsed}/{org.monthlyLimit}</td>
                <td>{org.users.length}</td>
                <td>{org.campaigns.length}</td>
                <td><StatusBadge tone={org.isActive ? "green" : "red"}>{org.isActive ? "active" : "suspended"}</StatusBadge></td>
                <td><Link href={`/admin/organizations/${org.id}`} className="font-semibold text-gold">View</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
