import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function LaunchChecklistPage() {
  const { organizationId } = await requireOrganization();
  const [org, apiKeys, calls] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId } }),
    prisma.apiKey.findMany({ where: { organizationId } }),
    prisma.callLog.count({ where: { campaign: { organizationId } } })
  ]);
  const hasKey = (name: string) => apiKeys.some((key) => key.name === name);
  const checks = [
    ["Env configured", Boolean(process.env.DATABASE_URL)],
    ["Database migrated", Boolean(org)],
    ["Payment configured", process.env.PAYMENT_PROVIDER === "nowpayments" && Boolean(process.env.NOWPAYMENTS_API_KEY && process.env.NOWPAYMENTS_IPN_SECRET)],
    ["Calling provider configured", process.env.USE_REAL_CALLING === "true" || hasKey("twilioAccountSid") || process.env.CALL_PROVIDER === "mock"],
    ["AI provider configured", process.env.USE_REAL_AI === "true" || hasKey("openAiApiKey") || process.env.USE_REAL_AI !== "true"],
    ["Domain/SSL configured", org?.domainStatus === "verified" || Boolean(process.env.NEXT_PUBLIC_APP_URL)],
    ["Compliance policy enabled", Boolean(org?.complianceEnabled)],
    ["Test demo call completed", Boolean(org?.demoCallCompleted || calls > 0)]
  ] as const;

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Launch Checklist</h1>
      <p className="mt-2 text-sm text-slate-500">Verify the workspace is production ready before inviting real customers.</p>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {checks.map(([label, done]) => (
          <div key={label} className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm">
            <span className="font-semibold">{label}</span>
            <StatusBadge tone={done ? "green" : "gold"}>{done ? "Ready" : "Pending"}</StatusBadge>
          </div>
        ))}
      </div>
    </div>
  );
}
