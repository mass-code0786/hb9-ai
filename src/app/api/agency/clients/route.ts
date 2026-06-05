import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOrganization, hashPassword } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { asString, readRequestData, responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

const schema = z.object({
  name: z.string().min(2),
  adminEmail: z.string().email().optional()
});

export async function GET() {
  try {
    const { session, organizationId } = await requireOrganization();
    if (session.role !== "agency_admin" && session.role !== "super_admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const clients = await prisma.organization.findMany({
      where: { agencyId: organizationId },
      include: { subscriptionPlan: true, leads: true, campaigns: true, invoices: true },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ clients });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    if (session.role !== "agency_admin" && session.role !== "super_admin") return Response.json({ error: "Forbidden" }, { status: 403 });
    const { data } = await readRequestData(request);
    const input = schema.parse({ name: asString(data.name), adminEmail: asString(data.adminEmail) || undefined });
    const client = await prisma.organization.create({
      data: {
        name: input.name,
        companyName: input.name,
        agencyId: organizationId,
        slug: `${input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`,
        users: input.adminEmail ? {
          create: {
            name: `${input.name} Admin`,
            email: input.adminEmail.toLowerCase(),
            passwordHash: await hashPassword("Client@12345"),
            role: "client_admin"
          }
        } : undefined
      }
    });
    await auditLog(session, "create_client", "Organization", client.id, { agencyId: organizationId });
    return responseFor(request, { client }, "/dashboard/agency?toast=Client organization created", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
