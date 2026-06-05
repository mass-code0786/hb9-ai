import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/admin";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    await requireSuperAdmin();
    const invoices = await prisma.billingInvoice.findMany({ include: { organization: true }, orderBy: { createdAt: "desc" } });
    return csvResponse("hb9-ai-admin-invoices.csv", toCsv(invoices.map((invoice) => ({
      invoiceNumber: invoice.invoiceNumber,
      organization: invoice.organization.name,
      planType: invoice.planType,
      providerMode: invoice.providerMode,
      amount: invoice.amountCents / 100,
      status: invoice.status,
      paidAt: invoice.paidAt?.toISOString(),
      createdAt: invoice.createdAt.toISOString()
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
