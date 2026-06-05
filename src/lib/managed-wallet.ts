import { prisma } from "@/lib/prisma";

export async function getManagedAiCallCostCents() {
  const setting = await prisma.platformSetting.findUnique({ where: { key: "aiCallCost" } });
  return Math.max(0, Math.round(Number(setting?.value || 0) * 100));
}

export async function hasManagedWalletBalance(organizationId: string) {
  const [organization, costCents] = await Promise.all([
    prisma.organization.findUnique({ where: { id: organizationId }, select: { providerMode: true, managedApiWalletCents: true } }),
    getManagedAiCallCostCents()
  ]);
  if (!organization || organization.providerMode === "bring_your_own_keys" || costCents === 0) return true;
  return organization.managedApiWalletCents >= costCents;
}

export async function deductManagedAiCallCost(organizationId: string) {
  const costCents = await getManagedAiCallCostCents();
  if (costCents === 0) return;
  await prisma.$transaction(async (tx) => {
    const organization = await tx.organization.findUnique({ where: { id: organizationId }, select: { providerMode: true, managedApiWalletCents: true } });
    if (!organization || organization.providerMode === "bring_your_own_keys") return;
    if (organization.managedApiWalletCents < costCents) throw new Error("Managed API wallet balance is insufficient");
    await tx.organization.update({ where: { id: organizationId }, data: { managedApiWalletCents: { decrement: costCents } } });
    await tx.managedApiWalletTransaction.create({ data: { organizationId, type: "debit", amountCents: costCents, note: "Managed AI call usage" } });
  });
}
