import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";

const schema = z.object({ status: z.enum(["pending", "done", "overdue"]) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const input = schema.parse({ status: asString(data.status) });
    await prisma.followUpTask.update({ where: { id, organizationId }, data: { status: input.status } });
    await auditLog(session, "update_status", "FollowUpTask", id, { status: input.status });
    return responseFor(request, { ok: true }, "/dashboard/hot-leads?toast=Task updated");
  } catch (error) {
    return errorResponse(error);
  }
}
