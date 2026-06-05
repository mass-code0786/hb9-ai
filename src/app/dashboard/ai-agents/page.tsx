import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatusBadge } from "@/components/ui";
import { VoicePreviewButton } from "@/components/voice-preview-button";
import { getAgentCoachingSuggestions } from "@/lib/call-review/callReviewService";
import { safeDashboardLoad } from "@/lib/dashboard-safe";

export const dynamic = "force-dynamic";

export default async function AiAgentsPage() {
  const { agents, coachingByAgent } = await safeDashboardLoad(
    async () => {
      const { organizationId } = await requireOrganization();
      const agents = await prisma.aiAgent.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
      const coachingByAgent = Object.fromEntries(await Promise.all(
        agents.map(async (agent) => [agent.id, await getAgentCoachingSuggestions(organizationId, agent.id)] as const)
      ));

      return { agents, coachingByAgent };
    },
    () => ({ agents: [], coachingByAgent: {} }),
    "dashboard.ai-agents"
  );

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">AI Agents</h1>
      <p className="mt-2 text-sm text-slate-500">Build compliant scripts and follow-up templates.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[420px_1fr]">
        <form action="/api/ai-agents" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create AI agent</p>
          <p className="mt-2 rounded-2xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">Use only your own voice or a voice you have rights to use.</p>
          <input name="name" required placeholder="Agent name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="language" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="english">English</option><option value="hindi">Hindi</option><option value="hinglish">Hinglish</option>
          </select>
          <input name="voiceName" required placeholder="Voice name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <select name="voiceProvider" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="mock">Mock voice</option>
            <option value="elevenlabs">ElevenLabs</option>
            <option value="openai">OpenAI</option>
          </select>
          <select name="voiceStyle" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="professional">Professional</option>
            <option value="friendly">Friendly</option>
            <option value="energetic">Energetic</option>
            <option value="calm">Calm</option>
          </select>
          <select name="speechSpeed" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
            <option value="normal">Normal speed</option>
            <option value="slow">Slow speed</option>
            <option value="fast">Fast speed</option>
          </select>
          <input name="voiceId" placeholder="Voice ID for provider" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="voiceSampleUrl" placeholder="Voice sample upload/record placeholder URL" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <label className="mt-3 flex items-start gap-3 rounded-2xl bg-slate-50 p-4 text-sm">
            <input name="voiceConsentGiven" type="checkbox" className="mt-1" />
            <span>I confirm I have permission to use this voice.</span>
          </label>
          <textarea name="voiceConsentText" placeholder="Consent text, owner name, permission note, or source rights" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="introScript" required placeholder="Intro script" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="objectionHandlingScript" required placeholder="Objection replies" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="closingScript" required placeholder="Closing script" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <textarea name="followUpTemplate" required placeholder="WhatsApp follow-up template, use {{name}}" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save agent</button>
        </form>
        <div className="space-y-4">
          {agents.length === 0 ? <EmptyState title="No AI agents" text="Create your first script-driven sales agent." /> : agents.map((agent) => (
            <article key={agent.id} className="rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="font-semibold">{agent.name}</p>
                  <p className="text-sm capitalize text-slate-500">{agent.language} - {agent.voiceProvider} - {agent.voiceStyle} - {agent.speechSpeed}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge tone={agent.voiceProvider === "mock" || agent.voiceConsentGiven ? "green" : "red"}>{agent.voiceProvider === "mock" || agent.voiceConsentGiven ? "Voice allowed" : "Consent required"}</StatusBadge>
                  <VoicePreviewButton agentId={agent.id} />
                </div>
              </div>
              <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p><strong>Preview:</strong> {agent.introScript}</p>
                <p className="mt-2">{agent.closingScript}</p>
                {agent.voiceId && <p className="mt-2"><strong>Voice ID:</strong> {agent.voiceId}</p>}
                {agent.voiceSampleUrl && <p className="mt-2"><strong>Sample:</strong> {agent.voiceSampleUrl}</p>}
              </div>
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="font-semibold">Agent coaching</p>
                    <p className="mt-1 text-xs">Reviewed {coachingByAgent[agent.id].totalReviewed} recent calls - average quality {coachingByAgent[agent.id].averageQuality}</p>
                  </div>
                  <form action={`/api/ai-agents/${agent.id}/apply-coaching`} method="post">
                    <button className="rounded-xl bg-ink px-3 py-2 text-xs font-semibold text-white">Apply suggestion to script</button>
                  </form>
                </div>
                <div className="mt-3 grid gap-2">
                  {coachingByAgent[agent.id].tips.length === 0 ? (
                    <p className="rounded-xl bg-white/70 px-3 py-2 text-xs">No coaching tips yet. Run reviewed calls to generate suggestions.</p>
                  ) : coachingByAgent[agent.id].tips.map((tip) => (
                    <p key={tip} className="rounded-xl bg-white/70 px-3 py-2 text-xs">{tip}</p>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
