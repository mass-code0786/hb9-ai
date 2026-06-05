import { notFound } from "next/navigation";
import { requireOrganization } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLeadTimeline } from "@/lib/leads/timeline";
import { normalizedRole } from "@/lib/permissions";
import { StatusBadge } from "@/components/ui";
import { maskPhone } from "@/lib/security/mask";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { session, organizationId } = await requireOrganization();
  const { id } = await params;
  if (normalizedRole(session.role) === "sales_agent") {
    const assigned = await prisma.conversationThread.findFirst({ where: { organizationId, leadId: id, assignedToUserId: session.id } })
      || await prisma.followUpTask.findFirst({ where: { organizationId, leadId: id, assignedToId: session.id } });
    if (!assigned) {
      return <PermissionBlocked />;
    }
  }
  const timeline = await getLeadTimeline(organizationId, id);
  if (!timeline) notFound();
  const { lead, items } = timeline;

  return (
    <div>
      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <h1 className="text-2xl font-bold text-slate-950">{lead.name}</h1>
            <p className="mt-1 text-sm text-slate-500">{maskPhone(lead.phone)} {lead.email ? `- ${lead.email}` : ""}</p>
            <p className="mt-2 text-sm text-slate-600">{lead.source}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge>{lead.status}</StatusBadge>
            <StatusBadge tone={lead.leadTemperature === "hot" ? "red" : lead.leadTemperature === "warm" ? "gold" : "slate"}>{lead.leadTemperature}</StatusBadge>
            <StatusBadge tone={lead.consentGiven ? "green" : "red"}>{lead.consentGiven ? "Consent" : "No consent"}</StatusBadge>
          </div>
        </div>
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Activity Timeline</p>
        <div className="mt-5 space-y-4">
          {items.map((item) => (
            <article key={item.id} className="relative border-l-2 border-slate-200 pl-5">
              <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-gold" />
              <div className="flex flex-col justify-between gap-2 sm:flex-row">
                <div>
                  <p className="font-semibold text-slate-950">{item.title}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{item.description}</p>
                </div>
                <p className="shrink-0 text-xs text-slate-400">{item.at.toLocaleString()}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function PermissionBlocked() {
  return (
    <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
      <p className="text-lg font-semibold text-slate-950">You don't have permission</p>
      <p className="mt-2 text-sm text-slate-500">Sales agents can only view leads assigned to them.</p>
    </div>
  );
}
