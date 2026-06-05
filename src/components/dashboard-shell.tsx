import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, Menu } from "lucide-react";
import { getSession } from "@/lib/auth";
import { dashboardNav } from "@/lib/navigation";
import { ToastFromSearch } from "@/components/toast";
import { prisma } from "@/lib/prisma";
import { UpgradeModal } from "@/components/upgrade-modal";
import { MobilePwaClient } from "@/components/mobile-pwa-client";
import { getProviderBadge } from "@/lib/plans";
import { SidebarNav } from "@/components/sidebar-nav";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export async function DashboardShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { organization, switchableOrgs } = await safeDashboardLoad(
    async () => {
      const organization = session.organizationId ? await prisma.organization.findUnique({ where: { id: session.organizationId } }) : null;
      const switchableOrgs = session.role === "super_admin"
        ? await prisma.organization.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } })
        : session.role === "agency_admin" && session.organizationId
          ? await prisma.organization.findMany({ where: { OR: [{ id: session.organizationId }, { agencyId: session.organizationId }] }, orderBy: { createdAt: "asc" } })
          : [];
      return { organization, switchableOrgs };
    },
    () => ({ organization: null, switchableOrgs: [] }),
    "dashboard.shell"
  );
  const providerBadge = organization ? getProviderBadge(organization.providerMode) : "";

  const nav = dashboardNav.filter((item) => {
    if (session.role !== "super_admin") return item.href !== "/admin";
    if (!session.organizationId) return item.href === "/admin";
    return true;
  });

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(21,101,255,0.12),transparent_34rem),linear-gradient(180deg,#ffffff_0%,#f8fafc_44%,#eef2f7_100%)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 overflow-y-auto border-r border-white/10 bg-gradient-to-b from-ink via-[#092c72] to-[#06163a] p-5 text-white shadow-[18px_0_70px_rgba(11,31,77,0.22)] lg:block">
        <Link href={session.role === "super_admin" && !session.organizationId ? "/admin" : "/dashboard"} className="block">
          {organization?.logoUrl && <img src={organization.logoUrl} alt="" className="mb-3 h-9 max-w-40 object-contain" />}
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-sm font-black tracking-tight shadow-[0_0_30px_rgba(21,101,255,0.35)]">HB9</div>
          <p className="mt-3 text-xl font-bold">{organization?.companyName || organization?.name || "HB9 AI"}</p>
          <p className="mt-1 text-sm text-white/62">Silver-blue sales command center</p>
        </Link>
        <SidebarNav nav={nav} />
      </aside>
      <div className="lg:pl-72">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-light-silver bg-white/88 px-4 shadow-sm backdrop-blur-xl lg:px-8">
          <div className="flex items-center gap-3">
            <Menu className="h-5 w-5 lg:hidden" />
            <div>
              <p className="text-sm font-semibold text-slate-950">{session.name}</p>
              <p className="text-xs capitalize text-slate-500">{session.role.replaceAll("_", " ")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {organization && (
              <div className="hidden rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600 sm:block">
                {organization.providerMode === "bring_your_own_keys" ? `${organization.totalCallsUsed} AI calls · BYOK` : `$${(organization.managedApiWalletCents / 100).toFixed(2)} managed API wallet`}
              </div>
            )}
            {organization && (
              <div className="hidden rounded-2xl border border-royal/20 bg-blue-50 px-3 py-2 text-xs font-semibold text-royal md:block">
                {providerBadge}
              </div>
            )}
            {switchableOrgs.length > 1 && (
              <form action="/api/agency/switch" method="post" className="hidden items-center gap-1 sm:flex">
                <select name="organizationId" defaultValue={session.organizationId || ""} className="rounded-2xl border border-slate-200 px-3 py-2 text-xs">
                  {switchableOrgs.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
                </select>
                <button className="rounded-2xl border border-slate-200 px-3 py-2 text-xs font-semibold text-ink hover:border-royal hover:text-royal">Switch</button>
              </form>
            )}
            <Link href="/pricing" className="hidden rounded-2xl bg-gradient-to-r from-royal to-ink px-3 py-2 text-xs font-semibold text-white shadow-blue sm:inline-flex">Upgrade</Link>
            <form action="/api/auth/logout" method="post">
              <button className="inline-flex items-center gap-2 rounded-2xl border border-light-silver px-3 py-2 text-sm font-medium text-slate-600 hover:border-royal hover:bg-blue-50 hover:text-royal">
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </form>
          </div>
        </header>
        <main className="p-4 pb-24 lg:p-8">
          <ToastFromSearch />
          <UpgradeModal />
          {children}
        </main>
      </div>
      {session.role !== "super_admin" || session.organizationId ? <MobilePwaClient /> : null}
    </div>
  );
}
