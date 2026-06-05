import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { removePendingJobsForPhone } from "@/lib/call-queue";

export async function GET() {
  try {
    const { organizationId } = await requireOrganization();
    return Response.json({ dndNumbers: await prisma.dndNumber.findMany({ where: { organizationId } }) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const phone = asString(data.phone);
    const reason = asString(data.reason) || "Opt-out request";
    if (!phone) return Response.json({ error: "Phone is required" }, { status: 400 });
    const dnd = await prisma.dndNumber.upsert({
      where: { organizationId_phone: { organizationId, phone } },
      update: { reason },
      create: { organizationId, phone, reason, source: "manual" }
    });
    await prisma.lead.updateMany({ where: { organizationId, phone }, data: { status: "dnd" } });
    const removedJobs = await removePendingJobsForPhone(phone);
    await auditLog(session, "create", "DndNumber", dnd.id, { phone, removedJobs });
    return responseFor(request, { dnd, removedJobs }, "/dashboard/dnd?toast=DND number added", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
