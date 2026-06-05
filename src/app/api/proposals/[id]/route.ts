import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { responseFor } from "@/lib/request";
import { sendProposal } from "@/lib/proposals/proposalService";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const proposal = await prisma.proposal.findFirst({
      where: { id, organizationId },
      include: { lead: true, campaign: true, callLog: true }
    });
    if (!proposal) return Response.json({ error: "Proposal not found" }, { status: 404 });
    return Response.json({ proposal });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const proposal = await prisma.proposal.findFirst({ where: { id, organizationId } });
    if (!proposal) return Response.json({ error: "Proposal not found" }, { status: 404 });
    await sendProposal(proposal.id);
    return responseFor(request, { ok: true }, "/dashboard/proposals?toast=Proposal resent");
  } catch (error) {
    return errorResponse(error);
  }
}
