import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { maskPhone } from "@/lib/security/mask";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage() {
  const { organizationId } = await requireOrganization();
  const [messages, funnels, sequences] = await Promise.all([
    prisma.followUpMessage.findMany({
      where: { organizationId },
      include: { lead: true, campaign: true, callLog: true },
      orderBy: { createdAt: "desc" }
    }),
    prisma.funnel.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    prisma.followUpSequence.findMany({ where: { organizationId }, include: { funnel: true }, orderBy: { createdAt: "desc" } })
  ]);
  const callbacks = messages.filter((message) => message.callLog?.outcome === "callback");

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Follow-ups</h1>
          <p className="mt-2 text-sm text-slate-500">Mock WhatsApp/SMS messages generated after interested or callback outcomes.</p>
        </div>
        <a href="/api/follow-ups/export" className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Export CSV</a>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">WhatsApp sequence builder</p>
        <form action="/api/whatsapp-sequences" method="post" className="mt-4 grid gap-3 lg:grid-cols-2">
          <select name="funnelId" required className="rounded-2xl border px-4 py-3 text-sm">
            <option value="">Select funnel</option>
            {funnels.map((funnel) => <option key={funnel.id} value={funnel.id}>{funnel.name}</option>)}
          </select>
          <input name="name" required placeholder="Sequence name" className="rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="intro" required defaultValue="Hi {{name}}, thanks for your interest. Can I share the next step?" className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="demo" required defaultValue="Here is your demo link: {{demoLink}}. Reply YES and we will help you set it up." className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="reminder" required defaultValue="Quick reminder, {{name}}. Your AI sales demo is ready when you are." className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="urgency" required defaultValue="Last follow-up for this slot. Reply START if you want faster lead calls this week." className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <button className="rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white lg:col-span-2">Save WhatsApp sequence</button>
        </form>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          {["intro", "demo link", "reminder", "urgency message"].map((template) => <div key={template} className="rounded-2xl bg-slate-50 p-3 text-sm font-semibold capitalize">{template}</div>)}
        </div>
        {sequences.length > 0 && (
          <div className="mt-4 divide-y divide-slate-100">
            {sequences.slice(0, 4).map((sequence) => <p key={sequence.id} className="py-3 text-sm"><strong>{sequence.name}</strong> - {sequence.funnel.name}</p>)}
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Callback list</p>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {callbacks.length === 0 ? (
            <p className="text-sm text-slate-500">No callbacks scheduled yet.</p>
          ) : callbacks.map((message) => (
            <div key={message.id} className="rounded-2xl bg-slate-50 p-4 text-sm">
              <p className="font-semibold">{message.lead.name}</p>
              <p className="text-slate-500">{maskPhone(message.lead.phone)}</p>
              <p className="mt-2">Callback: {message.callLog?.scheduledCallbackAt?.toLocaleString() || "Pending schedule"}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-6 space-y-4">
        {messages.length === 0 ? <EmptyState title="No follow-ups" text="Qualified conversations will create pending messages here." /> : messages.map((message) => (
          <article key={message.id} className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="font-semibold">{message.lead.name}</p><p className="text-sm text-slate-500">{message.channel.toUpperCase()} - {message.campaign?.name || "No campaign"}</p></div>
              <StatusBadge tone={message.status === "sent" ? "green" : message.status === "failed" ? "red" : "gold"}>{message.status}</StatusBadge>
            </div>
            <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{message.message}</p>
            <button className="mt-4 rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Mock send</button>
          </article>
        ))}
      </div>
    </div>
  );
}
