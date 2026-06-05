import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function DndPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { organizationId } = await requireOrganization();
  const params = await searchParams;
  const numbers = await prisma.dndNumber.findMany({
    where: { organizationId, ...(params.q ? { phone: { contains: params.q } } : {}) },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-950">DND List</h1>
      <p className="mt-2 text-sm text-slate-500">Numbers here are excluded from all campaign queues.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-[360px_1fr]">
        <form action="/api/dnd" method="post" className="rounded-2xl bg-white p-5 shadow-sm">
          <p className="font-semibold">Add DND number</p>
          <input name="phone" required placeholder="Phone" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <input name="reason" placeholder="Reason" className="mt-3 w-full rounded-2xl border px-4 py-3 text-sm" />
          <button className="mt-4 w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Add to DND</button>
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 p-4 text-sm text-slate-500">DND import UI placeholder</div>
        </form>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <form className="mb-4"><input name="q" placeholder="Search DND phone" className="w-full rounded-2xl border px-4 py-3 text-sm" /></form>
          {numbers.length === 0 ? <EmptyState title="No DND numbers" text="Add opt-outs before running campaigns." /> : (
            <div className="divide-y divide-slate-100">
              {numbers.map((item) => <div key={item.id} className="flex justify-between py-3 text-sm"><span className="font-medium">{item.phone}</span><span className="text-slate-500">{item.reason || item.source}</span></div>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
