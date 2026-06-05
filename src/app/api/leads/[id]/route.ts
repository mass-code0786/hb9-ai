import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse } from "@/lib/api";
import { readRequestData, responseFor } from "@/lib/request";

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { session, organizationId } = await requireOrganization();
    const { id } = await params;
    await prisma.lead.delete({ where: { id, organizationId } });
    await auditLog(session, "delete", "Lead", id);
    return responseFor(request, { ok: true }, "/dashboard/leads?toast=Lead deleted");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { data } = await readRequestData(request);
  if (String(data._method || "").toUpperCase() === "DELETE") return DELETE(request, context);
  return Response.json({ error: "Unsupported method" }, { status: 405 });
}
