import { z } from "zod";
import { requireSession, switchSessionOrganization } from "@/lib/auth";
import { assertCanAccessOrganization } from "@/lib/agency";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const schema = z.object({ organizationId: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    if (session.role !== "agency_admin" && session.role !== "super_admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const { data } = await readRequestData(request);
    const input = schema.parse({ organizationId: asString(data.organizationId) });
    await assertCanAccessOrganization(session, input.organizationId);
    const organization = await prisma.organization.findUnique({ where: { id: input.organizationId }, select: { isActive: true } });
    if (!organization?.isActive) return Response.json({ error: "Organization is suspended" }, { status: 403 });
    await switchSessionOrganization(input.organizationId);
    return responseFor(request, { ok: true }, "/dashboard?toast=Workspace switched");
  } catch (error) {
    return errorResponse(error);
  }
}
