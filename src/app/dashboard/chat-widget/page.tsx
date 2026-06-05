import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { CopyButton } from "@/components/copy-button";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type Message = { role: string; text: string; at: string };

export default async function ChatWidgetPage() {
  const { organizationId } = await requireOrganization();
  const [org, widgets, conversations] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.chatWidget.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } }),
    prisma.chatConversation.findMany({
      where: { organizationId },
      include: { chatWidget: true, lead: true },
      orderBy: { createdAt: "desc" },
      take: 50
    })
  ]);
  const widget = widgets[0];
  const slug = org?.slug || "your-organization-slug";
  const embedCode = `<script src="${process.env.NEXT_PUBLIC_APP_URL || "https://YOUR_DOMAIN"}/widget/zenith-ai-widget.js" data-org="${slug}"></script>`;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">AI Chat Widget</h1>
      <p className="mt-2 text-sm text-slate-500">Embed a website chat widget that captures consent-based leads and routes them into your funnel.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Widgets" value={widgets.length} />
        <StatCard label="Conversations" value={conversations.length} />
        <StatCard label="Captured leads" value={conversations.filter((item) => item.status === "lead_captured").length} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[420px_1fr]">
        <form action="/api/chat-widget" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">{widget ? "Edit widget" : "Create widget"}</p>
          {widget && <input type="hidden" name="id" value={widget.id} />}
          <input name="name" required defaultValue={widget?.name || "Website Sales Assistant"} placeholder="Widget name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="welcomeMessage" required defaultValue={widget?.welcomeMessage || "Hi, I am HB9 AI. How can I help you today?"} placeholder="Welcome message" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="brandColor" defaultValue={widget?.brandColor || org?.primaryColor || "#d5a642"} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="position" defaultValue={widget?.position || "bottom_right"} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="bottom_right">Bottom right</option>
            <option value="bottom_left">Bottom left</option>
          </select>
          <div className="mt-4 grid gap-3 text-sm">
            <Check name="captureName" label="Capture name" checked={widget?.captureName ?? true} />
            <Check name="capturePhone" label="Capture phone" checked={widget?.capturePhone ?? true} />
            <Check name="captureEmail" label="Capture email" checked={widget?.captureEmail ?? false} />
            <Check name="autoTriggerCall" label="Auto trigger AI call after consent" checked={widget?.autoTriggerCall ?? false} />
            <Check name="isActive" label="Widget active" checked={widget?.isActive ?? true} />
          </div>
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save widget</button>
        </form>

        <section className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">Embed code</p>
              <CopyButton text={embedCode} />
            </div>
            <pre className="mt-3 overflow-auto rounded-2xl bg-slate-950 p-4 text-xs text-slate-100">{embedCode}</pre>
            {!org?.slug && <p className="mt-2 text-sm text-red-600">Set an organization slug in Settings before using the public embed.</p>}
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">Preview</p>
            <div className="mt-4 max-w-sm rounded-2xl border border-slate-200 shadow-sm">
              <div className="rounded-t-2xl px-4 py-3 text-sm font-bold text-slate-950" style={{ background: widget?.brandColor || org?.primaryColor || "#d5a642" }}>
                {org?.companyName || org?.name || "HB9 AI Platform"}
              </div>
              <div className="p-4 text-sm">
                <p className="rounded-2xl bg-slate-100 p-3">{widget?.welcomeMessage || "Hi, I am HB9 AI. How can I help you today?"}</p>
                <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-amber-900">Consent is required before any call is triggered.</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <p className="font-semibold">Conversations</p>
        <div className="mt-4 space-y-4">
          {conversations.length === 0 ? <EmptyState title="No conversations" text="Website visitor chats will appear here." /> : conversations.map((conversation) => {
            const messages = (conversation.messages as Message[] | null) || [];
            return (
              <article key={conversation.id} className="rounded-2xl border border-slate-200 p-4">
                <div className="flex flex-col justify-between gap-2 sm:flex-row">
                  <div>
                    <p className="font-semibold">{conversation.visitorName || conversation.lead?.name || "Website visitor"}</p>
                    <p className="text-sm text-slate-500">{conversation.visitorPhone || conversation.lead?.phone || "No phone"} - {conversation.chatWidget.name}</p>
                  </div>
                  <StatusBadge tone={conversation.status === "lead_captured" ? "green" : "gold"}>{conversation.status}</StatusBadge>
                </div>
                <div className="mt-3 grid gap-2 md:grid-cols-2">
                  {messages.slice(-4).map((message) => (
                    <p key={`${message.at}-${message.text}`} className="rounded-2xl bg-slate-50 p-3 text-sm"><strong>{message.role}:</strong> {message.text}</p>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex items-center gap-2 rounded-2xl bg-slate-50 p-3">
      <input name={name} type="checkbox" defaultChecked={checked} />
      {label}
    </label>
  );
}
