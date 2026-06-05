import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const paymentLinks = await prisma.paymentLink.findMany({
      where: { organizationId },
      include: { lead: true, proposal: true, callLog: true },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ paymentLinks });
  } catch (error) {
    return errorResponse(error);
  }
}
