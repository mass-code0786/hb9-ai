import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!session.organizationId) redirect("/admin");

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <form action="/api/onboarding/complete" method="post" encType="multipart/form-data" className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-premium">
        <p className="text-2xl font-bold text-slate-950">Set up your workspace</p>
        <p className="mt-2 text-sm text-slate-500">Complete the essentials before launching campaigns.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <input name="organizationName" required placeholder="Organization name" className="rounded-2xl border px-4 py-3 text-sm" />
          <select name="providerMode" required defaultValue="zenith_managed" className="rounded-2xl border px-4 py-3 text-sm">
            <option value="zenith_managed">HB9 Managed APIs</option>
            <option value="bring_your_own_keys">BYOK (Bring Your Own Keys)</option>
          </select>
          <select name="planType" required defaultValue="starter" className="rounded-2xl border px-4 py-3 text-sm">
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="business">Business</option>
          </select>
          <select name="businessType" required className="rounded-2xl border px-4 py-3 text-sm">
            <option value="">Business type</option><option>Education</option><option>Real estate</option><option>Healthcare</option><option>SaaS</option><option>Agency</option>
          </select>
          <select name="preferredLanguage" required className="rounded-2xl border px-4 py-3 text-sm">
            <option value="english">English</option><option value="hindi">Hindi</option><option value="hinglish">Hinglish</option>
          </select>
          <input name="callingUseCase" required placeholder="Calling use case" className="rounded-2xl border px-4 py-3 text-sm" />
        </div>
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 p-4">
          <p className="font-semibold">Upload first leads CSV</p>
          <input name="file" type="file" accept=".csv,text/csv" className="mt-3 w-full text-sm" />
        </div>
        <div className="mt-6 grid gap-4">
          <input name="agentName" required placeholder="First AI agent name" className="rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="introScript" required placeholder="Intro script" className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="objectionHandlingScript" required placeholder="Objection handling script" className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="closingScript" required placeholder="Closing script" className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="followUpTemplate" required placeholder="Follow-up template with {{name}}" className="min-h-20 rounded-2xl border px-4 py-3 text-sm" />
        </div>
        <label className="mt-6 flex items-start gap-2 text-sm text-slate-600">
          <input name="complianceConfirmed" type="checkbox" value="true" required className="mt-1" />
          I confirm all uploaded leads have consented to receive calls and follow-ups.
        </label>
        <button className="mt-6 w-full rounded-2xl bg-ink px-5 py-3 font-semibold text-white">Complete onboarding</button>
      </form>
    </main>
  );
}
