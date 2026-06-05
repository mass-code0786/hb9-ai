import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const proposals = await prisma.proposal.findMany({
      where: { organizationId },
      include: { lead: true, campaign: true, callLog: true },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ proposals });
  } catch (error) {
    return errorResponse(error);
  }
}
