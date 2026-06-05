import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { maskSecret } from "@/lib/security/crypto";
import { ProviderSettingsFields } from "@/components/provider-settings-fields";
import type { ProviderMode } from "@/lib/provider-config";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ provider?: string; status?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const [org, keys] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.apiKey.findMany({ where: { organizationId } })
  ]);
  const keyMap = Object.fromEntries(keys.map((key) => [key.name, maskSecret(key.encryptedValue || key.keyHash)]));
  const providerMode = await getProviderMode(organizationId);

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Settings</h1>
      <p className="mt-2 text-sm text-slate-500">Organization, provider placeholders, and compliance configuration.</p>
      <form action="/api/settings/providers" method="post" className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Organization profile</p>
          <input name="organizationName" defaultValue={org?.name} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="companyName" defaultValue={org?.companyName || ""} placeholder="Display company name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="slug" defaultValue={org?.slug || ""} placeholder="Public demo slug, e.g. acme" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="logoUrl" defaultValue={org?.logoUrl || ""} placeholder="Logo URL" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="primaryColor" defaultValue={org?.primaryColor || "#d5a642"} placeholder="Primary color" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="customDomain" defaultValue={org?.customDomain || ""} placeholder="Custom domain placeholder" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <p className="mt-2 text-xs text-slate-500">Domain status: {org?.domainStatus || "pending"}</p>
          <input defaultValue={org?.email || ""} placeholder="Billing email" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="monthlyLimit" type="number" min="1" defaultValue={org?.monthlyLimit || 1000} className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <p className="mt-2 text-xs text-slate-500">Calls used: {org?.totalCallsUsed || 0} / {org?.monthlyLimit || 0}</p>
          <label className="mt-4 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <input name="autoSendPaymentLinkForHotLeads" type="checkbox" defaultChecked={org?.autoSendPaymentLinkForHotLeads || false} className="mt-1" />
            <span><strong>Auto-send payment link for hot leads</strong><br /><span className="text-slate-500">Disabled by default. When enabled, hot/interested proposal flows send a payment link only; no auto-charge.</span></span>
          </label>
          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold">Appointment availability</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input name="workingHoursStart" defaultValue={org?.workingHoursStart || "09:00"} className="rounded-2xl border px-4 py-3 text-sm" />
              <input name="workingHoursEnd" defaultValue={org?.workingHoursEnd || "18:00"} className="rounded-2xl border px-4 py-3 text-sm" />
              <input name="workingDays" defaultValue={(org?.workingDays || ["1", "2", "3", "4", "5"]).join(",")} className="rounded-2xl border px-4 py-3 text-sm" />
              <input name="appointmentDuration" type="number" min="15" defaultValue={org?.appointmentDuration || 30} className="rounded-2xl border px-4 py-3 text-sm" />
            </div>
            <label className="mt-3 flex items-start gap-3 text-sm">
              <input name="autoBookForHotLeads" type="checkbox" defaultChecked={org?.autoBookForHotLeads || false} className="mt-1" />
              <span>Auto-book nearest slot for hot/callback leads.</span>
            </label>
          </div>
          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="text-sm font-semibold">Mobile push preferences</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Preference name="hotLeadPushAlerts" label="Hot lead alerts" checked={org?.hotLeadPushAlerts ?? true} />
              <Preference name="paymentPushAlerts" label="Payment alerts" checked={org?.paymentPushAlerts ?? true} />
              <Preference name="appointmentPushAlerts" label="Appointment alerts" checked={org?.appointmentPushAlerts ?? true} />
              <Preference name="campaignPushAlerts" label="Campaign alerts" checked={org?.campaignPushAlerts ?? false} />
              <Preference name="teamInboxPushAlerts" label="Team inbox alerts" checked={org?.teamInboxPushAlerts ?? true} />
            </div>
          </div>
          <textarea defaultValue={org?.complianceNote || ""} placeholder="Compliance settings" className="mt-3 min-h-28 w-full rounded-2xl border px-4 py-3 text-sm" />
        </section>
        <ProviderSettingsFields initialMode={providerMode} keyMap={keyMap} testedProvider={params.provider} testedStatus={params.status} />
        <section className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <p className="font-semibold">Backup and exports</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href="/api/leads/export" className="rounded-2xl border px-4 py-2 text-sm font-semibold">Export leads CSV</a>
            <a href="/api/call-logs/export" className="rounded-2xl border px-4 py-2 text-sm font-semibold">Export call logs CSV</a>
            <a href="/api/funnels/export" className="rounded-2xl border px-4 py-2 text-sm font-semibold">Export funnels CSV</a>
          </div>
        </section>
      </form>
    </div>
  );
}

async function getProviderMode(organizationId: string): Promise<ProviderMode> {
  const rows = await prisma.$queryRaw<Array<{ providerMode: ProviderMode | null }>>`
    SELECT "providerMode" FROM "Organization" WHERE id = ${organizationId} LIMIT 1
  `;
  return rows[0]?.providerMode === "bring_your_own_keys" ? "bring_your_own_keys" : "zenith_managed";
}

function Preference({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2 text-sm">
      <span>{label}</span>
      <input name={name} type="checkbox" defaultChecked={checked} className="h-4 w-4" />
    </label>
  );
}
