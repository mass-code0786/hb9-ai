import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization, hashPassword } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  role: z.enum(["agent_manager", "view_only"])
});

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    if (!["client_admin", "agency_admin", "super_admin"].includes(session.role)) return Response.json({ error: "Forbidden" }, { status: 403 });
    const { data } = await readRequestData(request);
    const input = schema.parse({ name: asString(data.name), email: asString(data.email), role: asString(data.role) });
    const user = await prisma.user.upsert({
      where: { email: input.email.toLowerCase() },
      update: { organizationId, role: input.role, isActive: true },
      create: {
        name: input.name,
        email: input.email.toLowerCase(),
        role: input.role,
        organizationId,
        passwordHash: await hashPassword("Invite@12345")
      }
    });
    await auditLog(session, "invite", "User", user.id, { role: input.role });
    return responseFor(request, { user }, "/dashboard/team?toast=Team member invited");
  } catch (error) {
    return errorResponse(error);
  }
}
