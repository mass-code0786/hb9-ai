import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const result = await prisma.organization.updateMany({ data: { totalCallsUsed: 0 } });
  await prisma.auditLog.create({
    data: {
      action: "monthly_usage_reset",
      entityType: "Organization",
      metadata: { organizationsReset: result.count, resetAt: new Date().toISOString() }
    }
  });
  console.log(`Reset monthly usage for ${result.count} organizations.`);
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
