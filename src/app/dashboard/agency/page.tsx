import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function AgencyDashboardPage() {
  const { isAgencyAdmin, clients, calls, totalRevenue } = await safeDashboardLoad(
    async () => {
      const { session, organizationId } = await requireOrganization();
      if (session.role !== "agency_admin" && session.role !== "super_admin") {
        return { isAgencyAdmin: false, clients: [], calls: [], totalRevenue: 0 };
      }
      const clients = await prisma.organization.findMany({
        where: { agencyId: organizationId },
        include: { leads: true, campaigns: true, invoices: true },
        orderBy: { createdAt: "desc" }
      });
      const calls = await prisma.callLog.groupBy({
        by: ["campaignId"],
        where: { campaign: { organizationId: { in: clients.map((client) => client.id) } } },
        _count: { id: true }
      });
      const totalRevenue = clients.reduce((sum, client) => sum + client.invoices.filter((invoice) => invoice.status === "paid").reduce((inner, invoice) => inner + invoice.amountCents, 0), 0);
      return { isAgencyAdmin: true, clients, calls, totalRevenue };
    },
    () => ({ isAgencyAdmin: true, clients: [], calls: [], totalRevenue: 0 }),
    "dashboard.agency"
  );
  if (!isAgencyAdmin) {
    return <div className="rounded-2xl bg-white p-6 shadow-sm">Agency dashboard is available for agency admins.</div>;
  }
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Agency Dashboard</h1>
      <p className="mt-2 text-sm text-slate-500">Manage client organizations and monitor operations.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Clients" value={clients.length} />
        <StatCard label="Leads" value={clients.reduce((sum, client) => sum + client.leads.length, 0)} />
        <StatCard label="Campaigns" value={clients.reduce((sum, client) => sum + client.campaigns.length, 0)} />
        <StatCard label="Revenue" value={`$${Math.round(totalRevenue / 100).toLocaleString("en-US")}`} />
      </div>
      <form action="/api/agency/clients" method="post" className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Create client organization</p>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          <input name="name" required placeholder="Client organization name" className="rounded-2xl border px-4 py-3 text-sm" />
          <input name="adminEmail" type="email" placeholder="Client admin email" className="rounded-2xl border px-4 py-3 text-sm" />
          <button className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Create client</button>
        </div>
      </form>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Clients</p>
        {clients.length === 0 ? <div className="mt-3"><EmptyState title="No agency clients found" text="Create a client organization to start monitoring agency operations." /></div> : <div className="table-scroll mt-3">
          <table className="min-w-[900px] w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">Client</th><th>Usage</th><th>Leads</th><th>Campaigns</th><th>Calls</th><th>Status</th><th>Switch</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {clients.map((client) => (
                <tr key={client.id}>
                  <td className="py-3 font-medium">{client.name}</td>
                  <td>{client.totalCallsUsed}/{client.monthlyLimit}</td>
                  <td>{client.leads.length}</td>
                  <td>{client.campaigns.length}</td>
                  <td>{calls.reduce((sum, item) => sum + (client.campaigns.some((campaign) => campaign.id === item.campaignId) ? item._count.id : 0), 0)}</td>
                  <td><StatusBadge tone={client.isActive ? "green" : "red"}>{client.isActive ? "active" : "suspended"}</StatusBadge></td>
                  <td><form action="/api/agency/switch" method="post"><input type="hidden" name="organizationId" value={client.id} /><button className="rounded-xl border px-3 py-1 text-xs">Open</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </section>
    </div>
  );
}
