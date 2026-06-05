import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { organizationId } = await requireOrganization();
  const notifications = await prisma.notification.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">Notifications</h1>
          <p className="mt-2 text-sm text-slate-500">In-app, Telegram, and Email alerts for hot leads, high conversion, and low performance.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <form action="/api/push/test" method="post">
            <button className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700">Test push</button>
          </form>
          <form action="/api/notifications/mock" method="post">
            <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Generate mock alerts</button>
          </form>
        </div>
      </div>
      <div className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        {notifications.length === 0 ? <EmptyState title="No notifications" text="Usage, campaign, lead, and payment alerts will appear here." /> : (
          <div className="divide-y divide-slate-100">
            {notifications.map((item) => (
              <div key={item.id} className="flex flex-col justify-between gap-2 py-3 text-sm sm:flex-row">
                <div>
                  <p className="font-semibold">{item.title}</p>
                  <p className="text-slate-500">{item.message}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-slate-400">{item.channels.join(" + ")}</p>
                </div>
                <StatusBadge tone={item.isRead ? "slate" : "gold"}>{item.type}</StatusBadge>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
