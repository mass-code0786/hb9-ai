import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { httpError } from "@/lib/api";

export async function getAccessibleOrganizationIds(session: SessionUser) {
  if (session.role === "super_admin") {
    const orgs = await prisma.organization.findMany({ select: { id: true } });
    return orgs.map((org) => org.id);
  }
  if (!session.organizationId) return [];
  if (session.role !== "agency_admin") return [session.organizationId];
  const clients = await prisma.organization.findMany({ where: { agencyId: session.organizationId }, select: { id: true } });
  return [session.organizationId, ...clients.map((client) => client.id)];
}

export async function assertCanAccessOrganization(session: SessionUser, organizationId: string) {
  const ids = await getAccessibleOrganizationIds(session);
  if (!ids.includes(organizationId)) throw httpError("Forbidden", 403);
}
