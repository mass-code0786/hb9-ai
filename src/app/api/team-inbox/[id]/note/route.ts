import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const note = asString(data.note).trim();
    const existing = await prisma.teamInboxItem.findFirst({ where: { id, organizationId } });
    if (!existing) return Response.json({ error: "Inbox item not found" }, { status: 404 });
    const notes = `${existing.notes || ""}\n[${new Date().toLocaleString()} - ${session.name}] ${note}`.trim();
    const item = await prisma.teamInboxItem.update({ where: { id }, data: { notes } });
    return responseFor(request, { item }, "/dashboard/team-inbox?toast=Note added");
  } catch (error) {
    return errorResponse(error);
  }
}
