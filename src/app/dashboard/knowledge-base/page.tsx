import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState, StatCard, StatusBadge } from "@/components/ui";
import type { KnowledgeBaseType } from "@prisma/client";

export const dynamic = "force-dynamic";

const types = ["product", "faq", "pricing", "objection", "policy", "script_note"] as const;

export default async function KnowledgeBasePage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const q = params.q?.trim();
  const type = types.includes(params.type as KnowledgeBaseType) ? params.type as KnowledgeBaseType : undefined;
  const items = await prisma.knowledgeBaseItem.findMany({
    where: {
      organizationId,
      ...(type ? { type } : {}),
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] } : {})
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">Knowledge Base</h1>
      <p className="mt-2 text-sm text-slate-500">Train AI calls, chat, proposals, ads, and objection handling with exact business details.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Items" value={items.length} />
        <StatCard label="Active" value={items.filter((item) => item.isActive).length} />
        <StatCard label="Pricing items" value={items.filter((item) => item.type === "pricing").length} />
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-[420px_1fr]">
        <div className="space-y-4">
          <form action="/api/knowledge-base" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">Add knowledge item</p>
            <input name="title" required placeholder="Title" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <select name="type" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm">
              {types.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <textarea name="content" required placeholder="Exact business/product detail" className="mt-3 min-h-28 w-full rounded-2xl border px-4 py-3 text-sm" />
            <label className="mt-3 flex items-center gap-2 rounded-2xl bg-slate-50 p-3 text-sm"><input name="isActive" type="checkbox" defaultChecked /> Active</label>
            <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Save item</button>
          </form>
          <form action="/api/knowledge-base/import" method="post" encType="multipart/form-data" className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">CSV import</p>
            <p className="mt-1 text-sm text-slate-500">Columns: title,type,content,isActive</p>
            <input name="file" type="file" accept=".csv,text/csv" required className="mt-4 w-full rounded-2xl border border-dashed p-4 text-sm" />
            <button className="mt-4 w-full rounded-2xl border px-4 py-3 text-sm font-semibold">Import CSV</button>
          </form>
          <form action="/api/knowledge-base/generate-faqs" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
            <p className="font-semibold">Generate FAQs from my business</p>
            <input name="businessName" required placeholder="Business name" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="product" required placeholder="Product/service" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <input name="pricing" placeholder="Pricing, if exact" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
            <textarea name="objections" placeholder="Common objections" className="mt-3 min-h-20 w-full rounded-2xl border px-4 py-3 text-sm" />
            <button className="mt-4 w-full rounded-2xl bg-gold px-4 py-3 text-sm font-semibold text-ink">Generate FAQs</button>
          </form>
        </div>
        <section className="rounded-2xl bg-white p-5 shadow-sm">
          <form className="mb-4 grid gap-2 md:grid-cols-[1fr_180px_auto]">
            <input name="q" defaultValue={q} placeholder="Search knowledge" className="rounded-2xl border px-4 py-2 text-sm" />
            <select name="type" defaultValue={type || ""} className="rounded-2xl border px-4 py-2 text-sm">
              <option value="">All types</option>
              {types.map((item) => <option key={item} value={item}>{item}</option>)}
            </select>
            <button className="rounded-2xl bg-ink px-4 py-2 text-sm font-semibold text-white">Search</button>
          </form>
          {items.length === 0 ? <EmptyState title="No knowledge items" text="Add product, pricing, FAQ, objection, policy, or script-note items." /> : (
            <div className="space-y-4">
              {items.map((item) => (
                <article key={item.id} className="rounded-2xl border border-slate-200 p-4">
                  <form action={`/api/knowledge-base/${item.id}`} method="post">
                    <input type="hidden" name="_method" value="PATCH" />
                    <div className="flex flex-col justify-between gap-3 sm:flex-row">
                      <input name="title" defaultValue={item.title} className="w-full rounded-2xl border px-3 py-2 text-sm font-semibold" />
                      <StatusBadge tone={item.isActive ? "green" : "slate"}>{item.isActive ? "active" : "inactive"}</StatusBadge>
                    </div>
                    <select name="type" defaultValue={item.type} className="mt-3 w-full rounded-2xl border px-3 py-2 text-sm">
                      {types.map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                    <textarea name="content" defaultValue={item.content} className="mt-3 min-h-24 w-full rounded-2xl border px-3 py-2 text-sm" />
                    <label className="mt-3 flex items-center gap-2 text-sm"><input name="isActive" type="checkbox" defaultChecked={item.isActive} /> Active</label>
                    <div className="mt-3 flex gap-2">
                      <button className="rounded-xl bg-ink px-3 py-1 text-xs font-semibold text-white">Update</button>
                    </div>
                  </form>
                  <form action={`/api/knowledge-base/${item.id}`} method="post" className="mt-2">
                    <input type="hidden" name="_method" value="DELETE" />
                    <button className="rounded-xl border px-3 py-1 text-xs text-red-600">Delete</button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
