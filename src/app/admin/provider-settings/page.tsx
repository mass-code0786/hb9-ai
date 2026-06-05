import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { maskSecret } from "@/lib/security/crypto";

export const dynamic = "force-dynamic";

const secrets = [
  ["openAiApiKey", "OpenAI API Key"], ["twilioAccountSid", "Twilio SID"], ["twilioAuthToken", "Twilio Token"],
  ["twilioPhoneNumber", "Twilio Number"], ["whatsappProviderSettings", "WhatsApp Provider Settings"], ["smtpSettings", "SMTP Settings"],
  ["nowPaymentsApiKey", "NOWPayments API Key"], ["nowPaymentsIpnSecret", "NOWPayments IPN Secret"]
] as const;
const costs = [
  ["openAiUsageCost", "OpenAI Usage Cost"], ["twilioUsageCost", "Twilio Usage Cost"],
  ["aiCallCost", "AI Call Cost"], ["whatsappUsageCost", "WhatsApp Usage Cost"]
] as const;

export default async function AdminProviderSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "super_admin") redirect("/dashboard");
  const settings = await prisma.platformSetting.findMany();
  const map = Object.fromEntries(settings.map((setting) => [setting.key, setting]));
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Platform Provider Settings</h1>
      <p className="mt-2 text-sm text-slate-500">Super-admin-only managed API credentials and usage costs. Secrets are encrypted.</p>
      <form action="/api/admin/provider-settings" method="post" className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-semibold">Managed API credentials</p><div className="mt-4 grid gap-3">
          {secrets.map(([name, label]) => <label key={name} className="text-xs font-semibold text-slate-600">{label}<input name={name} type="password" placeholder={map[name]?.encryptedValue ? maskSecret(map[name].encryptedValue || "") : "Not set"} className="mt-1 w-full rounded-2xl border px-4 py-3 text-sm" /></label>)}
        </div></section>
        <section className="rounded-2xl bg-white p-5 shadow-sm"><p className="font-semibold">Managed usage costs</p><p className="mt-1 text-xs text-slate-500">Enter USD cost per usage unit.</p><div className="mt-4 grid gap-3">
          {costs.map(([name, label]) => <label key={name} className="text-xs font-semibold text-slate-600">{label}<input name={name} type="number" min="0" step="0.0001" defaultValue={map[name]?.value || "0"} className="mt-1 w-full rounded-2xl border px-4 py-3 text-sm" /></label>)}
        </div><button className="mt-5 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save Provider Settings</button></section>
      </form>
    </div>
  );
}
