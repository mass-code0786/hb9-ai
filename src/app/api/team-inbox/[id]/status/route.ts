import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({ status: z.enum(["open", "assigned", "resolved", "closed"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const input = schema.parse({ status: asString(data.status) });
    const item = await prisma.teamInboxItem.update({
      where: { id, organizationId },
      data: { status: input.status, resolvedAt: input.status === "resolved" ? new Date() : null }
    });
    return responseFor(request, { item }, "/dashboard/team-inbox?toast=Inbox item updated");
  } catch (error) {
    return errorResponse(error);
  }
}
