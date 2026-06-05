import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function MockPayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ success?: string }> }) {
  const { id } = await params;
  const query = await searchParams;
  const paymentLink = await prisma.paymentLink.findUnique({
    where: { id },
    include: { organization: true, lead: true, proposal: true }
  });
  if (!paymentLink) notFound();
  const success = query.success === "1" || paymentLink.status === "paid";
  const brand = paymentLink.organization.companyName || paymentLink.organization.name;

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <section className="mx-auto max-w-xl rounded-2xl bg-white p-6 shadow-premium">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-500">{brand}</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">{success ? "Payment successful" : "Mock payment"}</h1>
          </div>
          <StatusBadge tone={success ? "green" : "gold"}>{paymentLink.status}</StatusBadge>
        </div>
        <div className="mt-6 rounded-2xl bg-slate-50 p-5">
          <p className="text-sm text-slate-500">Client</p>
          <p className="font-semibold">{paymentLink.lead.name}</p>
          <p className="mt-4 text-sm text-slate-500">Description</p>
          <p className="font-semibold">{paymentLink.description}</p>
          <p className="mt-4 text-sm text-slate-500">Amount</p>
          <p className="text-4xl font-bold text-slate-950">${paymentLink.amount.toLocaleString("en-US")}</p>
        </div>
        {success ? (
          <p className="mt-6 rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Payment marked as paid. The business has been notified.</p>
        ) : (
          <form action={`/api/payment-links/${paymentLink.id}/mark-paid`} method="post" className="mt-6">
            <button className="w-full rounded-2xl bg-ink px-4 py-3 text-sm font-semibold text-white">Pay Now</button>
          </form>
        )}
      </section>
    </main>
  );
}
