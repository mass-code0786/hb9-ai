import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const plans = await prisma.incomePlan.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" }, take: 50 });
    return Response.json({ plans });
  } catch (error) {
    return errorResponse(error);
  }
}
