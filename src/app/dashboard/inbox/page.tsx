import type { ConversationChannel, ConversationThreadStatus } from "@prisma/client";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { getAiReplySuggestion } from "@/lib/inbox/omnichannelInbox";
import { hasPermission } from "@/lib/permissions";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

const channels = ["", "call", "chat", "whatsapp", "sms", "email"];
const statuses = ["", "open", "pending", "closed"];
const channelTone = { call: "slate", chat: "green", whatsapp: "green", sms: "gold", email: "slate" } as const;
const statusTone = { open: "green", pending: "gold", closed: "slate" } as const;

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ channel?: string; status?: string; threadId?: string }> }) {
  const { threads, users, selected, suggestion, canReply, canAssign, params } = await safeDashboardLoad(
    async () => {
      const { session, organizationId } = await requireOrganization();
      const params = await searchParams;
      const channel = channels.includes(params.channel || "") && params.channel ? params.channel as ConversationChannel : undefined;
      const status = statuses.includes(params.status || "") && params.status ? params.status as ConversationThreadStatus : undefined;
      const [threads, users] = await Promise.all([
        prisma.conversationThread.findMany({
          where: { organizationId, ...(channel ? { channel } : {}), ...(status ? { status } : {}) },
          include: { lead: true, assignedToUser: true, messages: { orderBy: { createdAt: "desc" }, take: 1 } },
          orderBy: { lastMessageAt: "desc" },
          take: 100
        }),
        prisma.user.findMany({ where: { organizationId, isActive: true }, orderBy: { name: "asc" } })
      ]);
      const selectedId = params.threadId || threads[0]?.id;
      const selected = selectedId
        ? await prisma.conversationThread.findFirst({
            where: { id: selectedId, organizationId },
            include: { lead: true, assignedToUser: true, messages: { orderBy: { createdAt: "asc" } } }
          })
        : null;
      const suggestion = selected?.status === "open" ? await getAiReplySuggestion(selected.id, organizationId) : "";

      return {
        threads,
        users,
        selected,
        suggestion,
        params,
        canReply: hasPermission(session, "inbox.reply"),
        canAssign: hasPermission(session, "inbox.assign")
      };
    },
    () => ({ threads: [], users: [], selected: null, suggestion: "", canReply: false, canAssign: false, params: {} })
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Omnichannel Inbox</h1>
      <p className="mt-2 text-sm text-slate-500">WhatsApp, SMS, Email, Chat, and Call conversations in one team inbox.</p>
      <form className="mt-6 grid gap-2 sm:grid-cols-[180px_180px_120px]">
        <Select name="channel" value={params.channel} values={channels} />
        <Select name="status" value={params.status} values={statuses} />
        <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </form>
      <div className="mt-6 grid min-h-[70vh] gap-4 lg:grid-cols-[360px_1fr]">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          {threads.length === 0 ? <div className="p-4"><EmptyState title="No threads" text="Customer conversations will appear here." /></div> : (
            <div className="divide-y divide-slate-100">
              {threads.map((thread) => {
                const last = thread.messages[0];
                const active = selected?.id === thread.id;
                const href = `/dashboard/inbox?${new URLSearchParams({ ...(params.channel ? { channel: params.channel } : {}), ...(params.status ? { status: params.status } : {}), threadId: thread.id }).toString()}`;
                return (
                  <Link key={thread.id} href={href} className={`block p-4 transition ${active ? "bg-amber-50" : "hover:bg-slate-50"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-950">{thread.lead?.name || "Unknown customer"}</p>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{last?.messageText || "No messages yet"}</p>
                      </div>
                      <StatusBadge tone={channelTone[thread.channel]}>{thread.channel}</StatusBadge>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-400">
                      <span>{thread.assignedToUser?.name || "Unassigned"}</span>
                      <span>{thread.lastMessageAt.toLocaleString()}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
        <section className="flex min-h-[70vh] flex-col overflow-hidden rounded-2xl bg-white shadow-sm">
          {!selected ? <div className="p-4"><EmptyState title="Select a thread" text="Choose a customer conversation to reply." /></div> : (
            <>
              <div className="border-b border-slate-100 p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="font-semibold text-slate-950">{selected.lead?.name || "Unknown customer"}</p>
                    <p className="text-sm text-slate-500">{selected.lead?.phone || selected.lead?.email || "No lead linked"}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge tone={channelTone[selected.channel]}>{selected.channel}</StatusBadge>
                    <StatusBadge tone={statusTone[selected.status]}>{selected.status}</StatusBadge>
                  </div>
                </div>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {canAssign ? <form action={`/api/inbox/threads/${selected.id}/assign`} method="post" className="flex gap-2">
                    <select name="assignedToUserId" defaultValue={selected.assignedToUserId || ""} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs">
                      <option value="">Unassigned</option>
                      {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                    </select>
                    <button className="rounded-xl border px-3 py-2 text-xs font-semibold">Assign</button>
                  </form> : <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">You don't have permission to assign.</p>}
                  <form action={`/api/inbox/threads/${selected.id}/status`} method="post" className="flex gap-2">
                    <select name="status" defaultValue={selected.status} className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs">
                      {["open", "pending", "closed"].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                    <button className="rounded-xl border px-3 py-2 text-xs font-semibold">Update</button>
                  </form>
                </div>
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4">
                {selected.messages.map((message) => {
                  const mine = message.senderType === "team" || message.senderType === "ai" || message.senderType === "system";
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm shadow-sm ${mine ? "bg-ink text-white" : "bg-white text-slate-800"}`}>
                        <p className="whitespace-pre-wrap">{message.messageText}</p>
                        <p className={`mt-2 text-[11px] ${mine ? "text-slate-300" : "text-slate-400"}`}>{message.senderType} - {message.createdAt.toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="border-t border-slate-100 p-4">
                {suggestion && (
                  <div className="mb-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-950">
                    <p className="text-xs font-semibold uppercase text-amber-700">AI suggested reply</p>
                    <p className="mt-1" id="ai-suggestion">{suggestion}</p>
                  </div>
                )}
                {canReply ? <form action={`/api/inbox/threads/${selected.id}/reply`} method="post" className="flex gap-2">
                  <textarea name="messageText" defaultValue={suggestion || ""} placeholder="Type a reply..." className="min-h-12 flex-1 rounded-2xl border px-4 py-3 text-sm" />
                  <button className="self-end rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white">Send</button>
                </form> : <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">You don't have permission to reply.</p>}
              </div>
            </>
          )}
        </section>
      </div>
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
