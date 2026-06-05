import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { maskPhone } from "@/lib/security/mask";

export const dynamic = "force-dynamic";

export default async function HotLeadsPage() {
  const { organizationId } = await requireOrganization();
  const [leads, users, tasks] = await Promise.all([
    prisma.lead.findMany({
      where: { organizationId, leadTemperature: "hot" },
      include: { callLogs: { orderBy: { createdAt: "desc" }, take: 1 }, tasks: { orderBy: { createdAt: "desc" }, take: 3, include: { assignedTo: true } } },
      orderBy: [{ leadScore: "desc" }, { updatedAt: "desc" }]
    }),
    prisma.user.findMany({ where: { organizationId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.followUpTask.findMany({ where: { organizationId, status: { in: ["pending", "overdue"] } }, include: { lead: true, assignedTo: true }, orderBy: { dueAt: "asc" }, take: 20 })
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Hot Lead Inbox</h1>
      <p className="mt-2 text-sm text-slate-500">Prioritize high-score leads, callbacks, and SLA tasks.</p>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">SLA reminders</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {tasks.length === 0 ? <p className="text-sm text-slate-500">No pending hot lead or callback tasks.</p> : tasks.map((task) => (
            <div key={task.id} className="rounded-2xl bg-amber-50 p-4 text-sm">
              <div className="flex justify-between gap-2"><strong>{task.title}</strong><StatusBadge tone={task.status === "overdue" ? "red" : "gold"}>{task.status}</StatusBadge></div>
              <p className="mt-1 text-amber-900">{task.lead?.name || "No lead"} - {task.dueAt?.toLocaleString() || "No due date"}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mt-6 space-y-4">
        {leads.length === 0 ? <EmptyState title="No hot leads yet" text="Sales Brain will score leads after calls and show hot leads here." /> : leads.map((lead) => {
          const latestCall = lead.callLogs[0];
          const task = lead.tasks[0];
          return (
            <article key={lead.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-lg font-bold">{lead.name}</p>
                  <p className="text-sm text-slate-500">{maskPhone(lead.phone)} - Score {lead.leadScore}</p>
                </div>
                <StatusBadge tone="red">hot</StatusBadge>
              </div>
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Call summary</strong><p className="mt-2">{latestCall?.aiSummary || "No summary yet"}</p></div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Next action</strong><p className="mt-2">{latestCall?.nextAction || task?.title || "Call back"}</p></div>
                <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>WhatsApp</strong><p className="mt-2">Placeholder button for manual WhatsApp follow-up.</p><button className="mt-3 rounded-xl border px-3 py-1 text-xs">Open WhatsApp</button></div>
              </div>
              {task && (
                <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                  <form action={`/api/tasks/${task.id}/assign`} method="post" className="flex gap-2">
                    <select name="assignedToId" defaultValue={task.assignedToId || ""} className="rounded-xl border px-3 py-2 text-sm">
                      <option value="">Assign</option>
                      {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                    <button className="rounded-xl border px-3 py-2 text-sm">Assign</button>
                  </form>
                  <form action={`/api/tasks/${task.id}/status`} method="post"><input type="hidden" name="status" value="done" /><button className="rounded-xl bg-ink px-3 py-2 text-sm font-semibold text-white">Mark done</button></form>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
