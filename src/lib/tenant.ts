import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import { httpError } from "@/lib/api";

export function assertOrgAccess(session: SessionUser, organizationId: string) {
  if (session.role === "super_admin") return;
  if (!session.organizationId || session.organizationId !== organizationId) {
    throw httpError("Forbidden", 403);
  }
}

export async function ensureLeadOwner(id: string, organizationId: string) {
  const record = await prisma.lead.findFirst({ where: { id, organizationId }, select: { id: true } });
  if (!record) throw httpError("Lead not found", 404);
}

export async function ensureCampaignOwner(id: string, organizationId: string) {
  const record = await prisma.campaign.findFirst({ where: { id, organizationId }, select: { id: true } });
  if (!record) throw httpError("Campaign not found", 404);
}
