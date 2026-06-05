import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { plans } from "../src/lib/plans";

const prisma = new PrismaClient();

async function main() {
  const [adminHash, clientHash] = await Promise.all([
    bcrypt.hash("Admin@12345", 12),
    bcrypt.hash("Client@12345", 12)
  ]);

  for (const plan of plans) {
    await prisma.subscriptionPlan.upsert({
      where: { name: plan.name },
      update: { planType: plan.planType, providerMode: plan.providerMode, priceCents: plan.priceCents, callCredits: plan.monthlyLimit, maxLeads: plan.maxLeads, maxCampaigns: plan.maxCampaigns, maxAiAgents: plan.maxAiAgents, features: [...plan.features] },
      create: { name: plan.name, planType: plan.planType, providerMode: plan.providerMode, priceCents: plan.priceCents, callCredits: plan.monthlyLimit, maxLeads: plan.maxLeads, maxCampaigns: plan.maxCampaigns, maxAiAgents: plan.maxAiAgents, features: [...plan.features] }
    });
  }

  const organization = await prisma.organization.upsert({
    where: { id: "demo-organization" },
    update: {
      name: "HB9 AI Demo Organization",
      companyName: "HB9 AI Demo Organization",
      isActive: true
    },
    create: {
      id: "demo-organization",
      name: "HB9 AI Demo Organization",
      industry: "Education",
      email: "ops@hb9demo.example",
      complianceNote: "All leads must have explicit consent before campaign start.",
      monthlyLimit: 3000,
      planType: "pro",
      providerMode: "zenith_managed",
      companyName: "HB9 AI Demo Organization"
    }
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@hb9ai.com" },
    update: { passwordHash: adminHash, role: "super_admin", organizationId: null },
    create: {
      name: "HB9 Super Admin",
      email: "admin@hb9ai.com",
      passwordHash: adminHash,
      role: "super_admin",
      organizationId: null
    }
  });

  const client = await prisma.user.upsert({
    where: { email: "client@hb9ai.com" },
    update: { passwordHash: clientHash, role: "client_admin", organizationId: organization.id },
    create: {
      name: "Demo Client Admin",
      email: "client@hb9ai.com",
      passwordHash: clientHash,
      role: "client_admin",
      organizationId: organization.id
    }
  });

  const leadIds: string[] = [];
  for (let index = 1; index <= 20; index += 1) {
    const phone = `+91999900${String(index).padStart(4, "0")}`;
    const lead = await prisma.lead.upsert({
      where: { organizationId_phone: { organizationId: organization.id, phone } },
      update: {},
      create: {
        organizationId: organization.id,
        name: `Demo Consent Lead ${index}`,
        phone,
        email: `lead${index}@example.com`,
        source: "Website form",
        consentGiven: true,
        consentText: "Submitted website form and agreed to receive sales calls and WhatsApp/SMS follow-ups.",
        consentAt: new Date(),
        notes: "Seeded consent lead"
      }
    });
    leadIds.push(lead.id);
  }

  const englishAgent = await prisma.aiAgent.upsert({
    where: { id: "demo-agent-english" },
    update: {},
    create: {
      id: "demo-agent-english",
      organizationId: organization.id,
      name: "Asha English",
      language: "english",
      voiceName: "Asha",
      introScript: "Hi, this is Asha from HB9 Demo. You requested information from us, is this a good time?",
      objectionHandlingScript: "I understand. I will keep this brief and only share details relevant to your request.",
      closingScript: "Would you like me to send the details on WhatsApp and schedule a callback?",
      followUpTemplate: "Hi {{name}}, thanks for speaking with HB9 Demo. Here are the details we discussed."
    }
  });

  await prisma.aiAgent.upsert({
    where: { id: "demo-agent-hinglish" },
    update: {},
    create: {
      id: "demo-agent-hinglish",
      organizationId: organization.id,
      name: "Riya Hinglish",
      language: "hinglish",
      voiceName: "Riya",
      introScript: "Namaste, main Riya bol rahi hoon HB9 Demo se. Aapne details ke liye consent diya tha.",
      objectionHandlingScript: "Bilkul, main short mein relevant details share kar deti hoon.",
      closingScript: "Kya main WhatsApp par summary bhej doon aur callback schedule kar doon?",
      followUpTemplate: "Hi {{name}}, HB9 Demo se baat karne ke liye dhanyavaad. Yeh summary hai."
    }
  });

  const campaign = await prisma.campaign.upsert({
    where: { id: "demo-draft-campaign" },
    update: {},
    create: {
      id: "demo-draft-campaign",
      name: "Demo Consent Campaign",
      organizationId: organization.id,
      aiAgentId: englishAgent.id,
      status: "draft",
      dailyCallLimit: 10,
      callWindowStart: "10:00",
      callWindowEnd: "17:00",
      timezone: "Asia/Kolkata",
      complianceConfirmed: true
    }
  });

  for (const leadId of leadIds.slice(0, 10)) {
    await prisma.campaignLead.upsert({
      where: { campaignId_leadId: { campaignId: campaign.id, leadId } },
      update: {},
      create: { campaignId: campaign.id, leadId }
    });
  }

  await prisma.billingInvoice.upsert({
    where: { invoiceNumber: "ZAI-DEMO-001" },
    update: {},
    create: {
      organizationId: organization.id,
      invoiceNumber: "ZAI-DEMO-001",
      amountCents: 20000,
      planType: "starter",
      providerMode: "zenith_managed",
      status: "paid",
      paidAt: new Date()
    }
  });

  await prisma.auditLog.create({
    data: {
      organizationId: organization.id,
      userId: client.id,
      action: "seed",
      entityType: "Organization",
      entityId: organization.id,
      metadata: { adminEmail: admin.email }
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
