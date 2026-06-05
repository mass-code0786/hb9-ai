import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { readRequestData, asString } from "@/lib/request";
import { errorResponse } from "@/lib/api";
import { sendMockEmail } from "@/lib/email";
import { routeLeadToFunnel } from "@/lib/funnels";

const schema = z.object({
  name: z.string().min(2),
  phone: z.string().min(6),
  business: z.string().min(2)
});

export async function POST(request: Request) {
  try {
    const { data } = await readRequestData(request);
    const input = schema.parse({ name: asString(data.name), phone: asString(data.phone), business: asString(data.business) });
    const org = await prisma.organization.upsert({
      where: { id: "landing-capture-org" },
      update: {},
      create: { id: "landing-capture-org", name: "Landing Captures", companyName: "Landing Captures", monthlyLimit: 100000 }
    });
    const lead = await prisma.lead.upsert({
      where: { organizationId_phone: { organizationId: org.id, phone: input.phone } },
      update: { name: input.name, source: `Landing popup - ${input.business}` },
      create: {
        organizationId: org.id,
        name: input.name,
        phone: input.phone,
        source: `Landing popup - ${input.business}`,
        consentGiven: true,
        consentText: "Requested AI call from landing page popup.",
        consentAt: new Date()
      }
    });
    await routeLeadToFunnel(lead.id, org.id, undefined, true);
    await sendMockEmail("sales@hb9ai.com", "New landing lead", `${input.name} - ${input.phone} - ${input.business}`, org.id);
    return Response.redirect(new URL("/demo?toast=Lead captured", request.url), 303);
  } catch (error) {
    return errorResponse(error);
  }
}
