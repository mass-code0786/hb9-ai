import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { csvResponse, toCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    const dnd = await prisma.dndNumber.findMany({ where: { organizationId }, orderBy: { createdAt: "desc" } });
    return csvResponse("hb9-ai-dnd-proof.csv", toCsv(dnd.map((item) => ({
      phone: item.phone,
      reason: item.reason,
      source: item.source,
      createdAt: item.createdAt.toISOString()
    }))));
  } catch (error) {
    return errorResponse(error);
  }
}
