import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { maskPhone } from "@/lib/security/mask";
import { GuidedTour } from "@/components/guided-tour";
import { hasPermission } from "@/lib/permissions";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { leads, canCreate, canDelete, q } = await safeDashboardLoad(
    async () => {
      const { session, organizationId } = await requireOrganization();
      const params = await searchParams;
      const q = params.q?.trim();
      const leads = await prisma.lead.findMany({
        where: {
          organizationId,
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q } }
                ]
              }
            : {})
        },
        orderBy: { createdAt: "desc" },
        take: 100
      });

      return {
        leads,
        canCreate: hasPermission(session, "leads.create"),
        canDelete: hasPermission(session, "leads.delete"),
        q
      };
    },
    () => ({ leads: [], canCreate: false, canDelete: false, q: "" }),
    "dashboard.leads"
  );

  return (
    <div>
      <GuidedTour page="leads" />
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Leads</h1>
          <p className="mt-2 text-sm text-slate-500">Only consent-based leads can enter campaigns.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/sample-leads.csv" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">CSV sample</a>
          <a href="/api/leads/export" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Export CSV</a>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[360px_1fr]">
        {canCreate ? <form action="/api/leads" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Add lead</p>
          {["name", "phone", "email", "source"].map((field) => (
            <input key={field} name={field} placeholder={field} required={field !== "email"} className="mt-3 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-gold" />
          ))}
          <textarea name="consentText" required placeholder="Consent text/source note" className="mt-3 min-h-24 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-gold" />
          <label className="mt-3 flex items-start gap-2 text-sm text-slate-600">
            <input name="consentGiven" type="checkbox" value="true" className="mt-1" required />
            Consent received for sales calls and follow-ups.
          </label>
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Add lead</button>
        </form> : <PermissionCard />}
        {canCreate ? <form action="/api/leads/import" method="post" encType="multipart/form-data" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Upload CSV</p>
          <p className="mt-1 text-sm text-slate-500">Required columns: name, phone, email, source, consentGiven, consentText.</p>
          <input name="file" type="file" accept=".csv,text/csv" required className="mt-4 w-full rounded-2xl border border-dashed border-slate-300 p-4 text-sm" />
          <button className="mt-4 w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm font-semibold">Import leads</button>
        </form> : null}

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <form className="mb-4">
            <input name="q" placeholder="Search by name or phone" defaultValue={q} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-gold" />
          </form>
          {leads.length === 0 ? (
            <EmptyState title="No leads found" text="Add a consent-based lead manually or import a CSV." />
          ) : (
            <div className="table-scroll">
              <table className="min-w-[760px] w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-500">
                  <tr><th className="py-3">Lead</th><th>Phone</th><th>Consent</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((lead) => (
                    <tr key={lead.id}>
                      <td className="py-3 font-medium"><a href={`/dashboard/leads/${lead.id}`} className="text-slate-950 hover:text-gold">{lead.name}</a><p className="text-xs text-slate-500">{lead.source}</p></td>
                      <td>{maskPhone(lead.phone)}</td>
                      <td><StatusBadge tone={lead.consentGiven ? "green" : "red"}>{lead.consentGiven ? "Consent" : "Missing"}</StatusBadge></td>
                      <td><StatusBadge>{lead.status}</StatusBadge></td>
                      <td className="flex gap-2 py-3">
                        <a href={`/dashboard/leads/${lead.id}`} className="rounded-xl border px-3 py-1 text-xs">Timeline</a>
                        {canDelete && <form action={`/api/dnd`} method="post"><input type="hidden" name="phone" value={lead.phone} /><input type="hidden" name="reason" value="Lead marked DND" /><button className="rounded-xl border px-3 py-1 text-xs">Mark DND</button></form>}
                        {canDelete && <form action={`/api/leads/${lead.id}`} method="post"><input type="hidden" name="_method" value="DELETE" /><button className="rounded-xl border px-3 py-1 text-xs text-red-600">Delete</button></form>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PermissionCard() {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <p className="font-semibold text-slate-950">You don't have permission</p>
      <p className="mt-2 text-sm text-slate-500">Your role can view leads, but cannot create or import them.</p>
    </div>
  );
}
