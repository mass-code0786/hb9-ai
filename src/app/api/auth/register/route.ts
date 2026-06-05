import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, hashPassword } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";
import { getPlan } from "@/lib/plans";
import { sendWelcomeEmail } from "@/lib/email";

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  organizationName: z.string().min(2),
  referralCode: z.string().optional()
});

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (existing) return json({ error: "Email already registered" }, { status: 409 });

    const premiumConfig = getPlan("premium", "bring_your_own_keys");
    const premiumPlan = await prisma.subscriptionPlan.upsert({
      where: { name: premiumConfig.name },
      update: { planType: premiumConfig.planType, providerMode: premiumConfig.providerMode, priceCents: premiumConfig.priceCents, callCredits: premiumConfig.monthlyLimit, maxLeads: premiumConfig.maxLeads, maxCampaigns: premiumConfig.maxCampaigns, maxAiAgents: premiumConfig.maxAiAgents, features: [...premiumConfig.features] },
      create: { name: premiumConfig.name, planType: premiumConfig.planType, providerMode: premiumConfig.providerMode, priceCents: premiumConfig.priceCents, callCredits: premiumConfig.monthlyLimit, maxLeads: premiumConfig.maxLeads, maxCampaigns: premiumConfig.maxCampaigns, maxAiAgents: premiumConfig.maxAiAgents, features: [...premiumConfig.features] }
    });
    const referralCode = `${input.organizationName.replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;
    const organization = await prisma.organization.create({
      data: {
        name: input.organizationName,
        companyName: input.organizationName,
        subscriptionPlanId: premiumPlan.id,
        planType: premiumConfig.planType,
        providerMode: premiumConfig.providerMode,
        monthlyLimit: premiumConfig.monthlyLimit,
        referralCode,
        referredByCode: input.referralCode,
        users: {
          create: {
            name: input.name,
            email: input.email.toLowerCase(),
            passwordHash: await hashPassword(input.password),
            role: "client_admin"
          }
        }
      },
      include: { users: true }
    });
    if (input.referralCode) {
      await prisma.organization.updateMany({ where: { referralCode: input.referralCode }, data: { referralCount: { increment: 1 } } });
    }
    const user = organization.users[0];
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role, organizationId: organization.id });
    await prisma.auditLog.create({ data: { organizationId: organization.id, userId: user.id, action: "register", entityType: "Organization", entityId: organization.id } });
    await sendWelcomeEmail(user.email, organization.id);
    return json({ redirectTo: "/onboarding" }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
