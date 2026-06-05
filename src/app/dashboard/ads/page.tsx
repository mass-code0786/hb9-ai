import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { CopyButton } from "@/components/copy-button";
import { EmptyState, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

type Optimization = {
  ctr?: number;
  clicks?: number;
  conversions?: number;
  suggestion?: string;
};

export default async function AdsDashboardPage() {
  const { organizationId } = await requireOrganization();
  const ads = await prisma.adCreative.findMany({
    where: { organizationId },
    orderBy: { createdAt: "desc" },
    take: 50
  });

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-950">AI Ads Agent</h1>
          <p className="mt-2 text-sm text-slate-500">Generate ad copy, creative prompts, and campaign plans. Safe mode: no direct publishing.</p>
        </div>
        <StatusBadge tone="gold">Assist only</StatusBadge>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[380px_1fr]">
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Create ad</p>
          <form action="/api/ads/generate" method="post" className="mt-4 space-y-3">
            <input name="businessType" required placeholder="Business type" className="w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="product" required placeholder="Product or offer" className="w-full rounded-2xl border px-4 py-3 text-sm" />
            <textarea name="targetAudience" required placeholder="Target audience" className="min-h-24 w-full rounded-2xl border px-4 py-3 text-sm" />
            <button className="w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Generate ad</button>
          </form>
          <form action="/api/ads/plan" method="post" className="mt-6 space-y-3 rounded-2xl bg-slate-50 p-4">
            <p className="font-semibold">Campaign planner API</p>
            <input name="businessType" required placeholder="Business type" className="w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="product" required placeholder="Product" className="w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="targetAudience" required placeholder="Audience" className="w-full rounded-2xl border px-4 py-3 text-sm" />
            <button className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold">Get JSON plan</button>
          </form>
        </section>

        <section className="space-y-4">
          {ads.length === 0 ? (
            <EmptyState title="No generated ads yet" text="Use the AI Ads Agent to create your first safe ad draft." />
          ) : ads.map((ad) => {
            const optimization = (ad.optimization || {}) as Optimization;
            const exportText = [
              `Headline: ${ad.headline}`,
              `Description: ${ad.description}`,
              `CTA: ${ad.cta}`,
              `Targeting: ${ad.targetingSuggestion}`,
              `Budget: ${ad.budgetSuggestion}`,
              `Video script: ${ad.videoScript}`,
              `Image prompt: ${ad.imagePrompt}`,
              `Reel idea: ${ad.reelIdea}`
            ].join("\n");
            const downloadHref = `data:text/plain;charset=utf-8,${encodeURIComponent(exportText)}`;
            return (
              <article key={ad.id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-lg font-bold text-slate-950">{ad.headline}</p>
                    <p className="mt-1 text-sm text-slate-500">{ad.businessType} - {ad.product}</p>
                  </div>
                  <div className="flex gap-2">
                    <CopyButton text={exportText} />
                    <a href={downloadHref} download={`hb9-ai-ad-${ad.id}.txt`} className="rounded-xl border border-slate-200 px-3 py-1 text-xs font-semibold">Download</a>
                  </div>
                </div>
                <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">{ad.description}</p>
                <div className="mt-4 grid gap-3 md:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 p-4 text-sm"><strong>CTA:</strong><br />{ad.cta}</div>
                  <div className="rounded-2xl border border-slate-200 p-4 text-sm"><strong>Budget:</strong><br />{ad.budgetSuggestion}</div>
                  <div className="rounded-2xl border border-slate-200 p-4 text-sm"><strong>Targeting:</strong><br />{ad.targetingSuggestion}</div>
                </div>
                <div className="mt-4 grid gap-3 lg:grid-cols-3">
                  <div className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"><strong>Video script</strong><p className="mt-2">{ad.videoScript}</p></div>
                  <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900"><strong>Image prompt</strong><p className="mt-2">{ad.imagePrompt}</p></div>
                  <div className="rounded-2xl bg-sky-50 p-4 text-sm text-sky-900"><strong>Reel idea</strong><p className="mt-2">{ad.reelIdea}</p></div>
                </div>
                <div className="mt-4 grid gap-3 rounded-2xl bg-slate-950 p-4 text-sm text-white md:grid-cols-4">
                  <span>CTR: {optimization.ctr ?? "-"}%</span>
                  <span>Clicks: {optimization.clicks ?? "-"}</span>
                  <span>Conversions: {optimization.conversions ?? "-"}</span>
                  <span>AI suggest: {optimization.suggestion || "change creative"}</span>
                </div>
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
