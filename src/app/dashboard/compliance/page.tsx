import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CompliancePage() {
  const { organizationId } = await requireOrganization();
  const [org, dndCount, logs] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.dndNumber.count({ where: { organizationId } }),
    prisma.auditLog.findMany({ where: { organizationId, OR: [{ entityType: "Campaign" }, { entityType: "DndNumber" }, { entityType: "Lead" }] }, orderBy: { createdAt: "desc" }, take: 20, include: { user: true } })
  ]);

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Compliance Center</h1>
          <p className="mt-2 text-sm text-slate-500">Consent, DND, opt-out rules, and campaign compliance logs.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/compliance/export" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold">Audit report</a>
          <a href="/api/compliance/consent-proof" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold">Consent proof</a>
          <a href="/api/compliance/dnd-proof" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold">DND proof</a>
          <a href="/api/compliance/campaign-logs" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold">Campaign logs</a>
        </div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-semibold">Consent policy</p><p className="mt-2 text-sm text-slate-600">{org?.complianceNote || "Every lead must include explicit consent text and timestamp before calling."}</p></section>
        <section className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-semibold">DND list</p><p className="mt-2 text-3xl font-bold">{dndCount}</p><p className="text-sm text-slate-500">Numbers excluded from campaign queues.</p></section>
        <section className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-semibold">Opt-out rules</p><p className="mt-2 text-sm text-slate-600">Any opt-out or DND request immediately blocks future calls and updates matching leads.</p></section>
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Campaign compliance logs</p>
        <div className="mt-3 divide-y divide-slate-100">
          {logs.map((log) => (
            <div key={log.id} className="py-3 text-sm">
              <p className="font-medium">{log.action} - {log.entityType}</p>
              <p className="text-slate-500">{log.user?.email || "system"} - {log.createdAt.toLocaleString()}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
