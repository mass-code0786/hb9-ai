import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({ searchParams }: { searchParams: Promise<{ role?: string; status?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const params = await searchParams;
  const users = await prisma.user.findMany({
    where: {
      ...(params.role ? { role: params.role as never } : {}),
      ...(params.status ? { isActive: params.status === "active" } : {})
    },
    include: { organization: true },
    orderBy: { createdAt: "desc" }
  });
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Users</h1>
      <form className="mt-6 flex flex-wrap gap-2">
        <select name="role" className="rounded-2xl border px-4 py-2 text-sm"><option value="">All roles</option><option value="super_admin">Super admin</option><option value="client_admin">Client admin</option><option value="agent_manager">Agent manager</option><option value="view_only">View only</option></select>
        <select name="status" className="rounded-2xl border px-4 py-2 text-sm"><option value="">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select>
        <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Filter</button>
      </form>
      <div className="table-scroll mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <table className="min-w-[900px] w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500"><tr><th className="py-3">User</th><th>Role</th><th>Organization</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="py-3 font-medium">{user.name}<p className="text-xs text-slate-500">{user.email}</p></td>
                <td>{user.role}</td>
                <td>{user.organization?.name || "Global"}</td>
                <td><StatusBadge tone={user.isActive ? "green" : "red"}>{user.isActive ? "active" : "suspended"}</StatusBadge></td>
                <td className="flex gap-2 py-3">
                  <form action={`/api/admin/users/${user.id}/status`} method="post"><input type="hidden" name="action" value={user.isActive ? "suspend" : "activate"} /><button className="rounded-xl border px-3 py-1 text-xs">{user.isActive ? "Suspend" : "Activate"}</button></form>
                  <form action={`/api/admin/users/${user.id}/reset-password`} method="post"><button className="rounded-xl border px-3 py-1 text-xs">Reset password</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
