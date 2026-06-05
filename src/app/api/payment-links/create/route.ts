import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { createPaymentLink } from "@/lib/payments/paymentLinkService";

const schema = z.object({
  leadId: z.string().min(1),
  proposalId: z.string().optional(),
  callLogId: z.string().optional(),
  amount: z.coerce.number().positive(),
  description: z.string().min(1)
});

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      leadId: asString(data.leadId),
      proposalId: asString(data.proposalId) || undefined,
      callLogId: asString(data.callLogId) || undefined,
      amount: asString(data.amount),
      description: asString(data.description)
    });
    const [lead, proposal] = await Promise.all([
      prisma.lead.findFirst({ where: { id: input.leadId, organizationId } }),
      input.proposalId ? prisma.proposal.findFirst({ where: { id: input.proposalId, organizationId } }) : null
    ]);
    if (!lead) return Response.json({ error: "Lead not found" }, { status: 404 });
    const paymentLink = await createPaymentLink({
      lead,
      proposal,
      callLogId: input.callLogId,
      amount: input.amount,
      description: input.description
    });
    return responseFor(request, { paymentLink }, "/dashboard/payment-links?toast=Payment link created", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
