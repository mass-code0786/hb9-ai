import type { TeamInboxPriority, TeamInboxSource, TeamInboxStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

const priorityTone = { low: "slate", medium: "gold", high: "red", urgent: "red" } as const;
const statusTone = { open: "gold", assigned: "green", resolved: "green", closed: "slate" } as const;

export default async function TeamInboxPage({ searchParams }: { searchParams: Promise<{ source?: string; status?: string; priority?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const [items, users] = await Promise.all([
    prisma.teamInboxItem.findMany({
      where: {
        organizationId,
        ...(params.source ? { source: params.source as TeamInboxSource } : {}),
        ...(params.status ? { status: params.status as TeamInboxStatus } : {}),
        ...(params.priority ? { priority: params.priority as TeamInboxPriority } : {})
      },
      include: { lead: true, callLog: true, chatConversation: true, assignedToUser: true },
      orderBy: [{ createdAt: "desc" }],
      take: 100
    }),
    prisma.user.findMany({ where: { organizationId, isActive: true }, orderBy: { createdAt: "desc" } })
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Team Inbox</h1>
      <p className="mt-2 text-sm text-slate-500">Human handoffs from calls, chat, appointments, and proposals.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <StatCard label="Open" value={items.filter((item) => item.status === "open").length} />
        <StatCard label="Assigned" value={items.filter((item) => item.status === "assigned").length} />
        <StatCard label="High/Urgent" value={items.filter((item) => item.priority === "high" || item.priority === "urgent").length} />
        <StatCard label="Resolved" value={items.filter((item) => item.status === "resolved").length} />
      </div>
      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <form className="mb-4 grid gap-2 md:grid-cols-4">
          <Select name="source" value={params.source} values={["", "call", "chat", "appointment", "proposal"]} />
          <Select name="status" value={params.status} values={["", "open", "assigned", "resolved", "closed"]} />
          <Select name="priority" value={params.priority} values={["", "low", "medium", "high", "urgent"]} />
          <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
        </form>
        {items.length === 0 ? <EmptyState title="No inbox items" text="AI handoffs will appear here when human help is needed." /> : (
          <div className="space-y-4">
            {items.map((item) => {
              const chatMessages = (item.chatConversation?.messages as Array<{ role: string; text: string }> | null) || [];
              return (
                <article key={item.id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-col justify-between gap-3 lg:flex-row">
                    <div>
                      <p className="font-semibold">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-500">{item.lead?.name || item.chatConversation?.visitorName || "No lead linked"} - {item.source}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge tone={priorityTone[item.priority]}>{item.priority}</StatusBadge>
                      <StatusBadge tone={statusTone[item.status]}>{item.status}</StatusBadge>
                    </div>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl bg-slate-50 p-4 text-sm"><strong>Summary:</strong> {item.summary}</div>
                    <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-950"><strong>Next action:</strong> {item.nextAction}</div>
                  </div>
                  {chatMessages.length > 0 && (
                    <div className="mt-3 grid gap-2 md:grid-cols-2">
                      {chatMessages.slice(-4).map((message, index) => <p key={index} className="rounded-2xl bg-slate-50 p-3 text-sm"><strong>{message.role}:</strong> {message.text}</p>)}
                    </div>
                  )}
                  {item.callLog?.aiSummary && <p className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm"><strong>Call:</strong> {item.callLog.aiSummary}</p>}
                  {item.notes && <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-slate-950 p-3 text-xs text-slate-100">{item.notes}</pre>}
                  <div className="mt-4 grid gap-3 lg:grid-cols-3">
                    <form action={`/api/team-inbox/${item.id}/assign`} method="post" className="flex gap-2">
                      <select name="assignedToUserId" defaultValue={item.assignedToUserId || ""} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs">
                        <option value="">Unassigned</option>
                        {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                      </select>
                      <button className="rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">Assign</button>
                    </form>
                    <form action={`/api/team-inbox/${item.id}/status`} method="post" className="flex gap-2">
                      <select name="status" defaultValue={item.status} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs">
                        {["open", "assigned", "resolved", "closed"].map((status) => <option key={status} value={status}>{status}</option>)}
                      </select>
                      <button className="rounded-xl border px-3 py-2 text-xs font-semibold">Update</button>
                    </form>
                    <form action={`/api/team-inbox/${item.id}/note`} method="post" className="flex gap-2">
                      <input name="note" placeholder="Add note" className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs" />
                      <button className="rounded-xl border px-3 py-2 text-xs font-semibold">Add</button>
                    </form>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function Select({ name, value, values }: { name: string; value?: string; values: string[] }) {
  return (
    <select name={name} defaultValue={value || ""} className="rounded-2xl border px-4 py-2 text-sm">
      {values.map((item) => <option key={item || "all"} value={item}>{item || `all ${name}`}</option>)}
    </select>
  );
}
