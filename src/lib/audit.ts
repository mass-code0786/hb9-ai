import { prisma } from "@/lib/prisma";
import type { SessionUser } from "@/lib/auth";
import type { Prisma } from "@prisma/client";

export async function auditLog(
  session: SessionUser | null,
  action: string,
  entityType: string,
  entityId?: string,
  metadata?: Prisma.InputJsonValue
) {
  await prisma.auditLog.create({
    data: {
      organizationId: session?.organizationId ?? undefined,
      userId: session?.id,
      action,
      entityType,
      entityId,
      metadata
    }
  });
}
