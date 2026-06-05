import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const { session, organizationId } = await requireOrganization();
  const users = await prisma.user.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
  const canManage = session.role === "client_admin" || session.role === "agency_admin" || session.role === "super_admin";

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Team</h1>
      <p className="mt-2 text-sm text-slate-500">Invite managers and view-only users into this client workspace.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[360px_1fr]">
        <form action="/api/team/invite" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Invite member</p>
          {!canManage && <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">Only admins can invite team members.</p>}
          <input name="name" required disabled={!canManage} placeholder="Name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="email" required disabled={!canManage} type="email" placeholder="Email" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="role" disabled={!canManage} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="agent_manager">Agent manager</option>
            <option value="view_only">View only</option>
          </select>
          <button disabled={!canManage} className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">Send invite</button>
        </form>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Members</p>
          <div className="mt-3 divide-y divide-slate-100">
            {users.map((user) => (
              <div key={user.id} className="flex flex-col justify-between gap-3 py-3 text-sm sm:flex-row sm:items-center">
                <div><p className="font-medium">{user.name}</p><p className="text-slate-500">{user.email}</p></div>
                <div className="flex items-center gap-2">
                  <StatusBadge>{user.role}</StatusBadge>
                  {canManage && user.id !== session.id && (
                    <form action={`/api/team/${user.id}/remove`} method="post"><button className="rounded-xl border px-3 py-1 text-xs text-red-600">Remove</button></form>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
