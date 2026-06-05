import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { parseCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request) {
  try {
    const { session, organizationId } = await requireOrganization();
    const form = await request.formData();
    const org = await prisma.organization.findUnique({ where: { id: organizationId }, include: { subscriptionPlan: true } });
    const currentLeadCount = await prisma.lead.count({ where: { organizationId } });
    const maxLeads = org?.subscriptionPlan?.maxLeads || 1000000;
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "CSV file is required" }, { status: 400 });

    const rows = parseCsv(await file.text());
    const existing = await prisma.lead.findMany({ where: { organizationId }, select: { phone: true } });
    const seen = new Set(existing.map((lead) => lead.phone));
    const imported: string[] = [];
    const skipped: Array<{ phone: string; reason: string }> = [];

    for (const row of rows) {
      if (currentLeadCount + imported.length >= maxLeads) {
        skipped.push({ phone: String(row.phone || ""), reason: "Plan lead limit reached" });
        continue;
      }
      const phone = String(row.phone || "").trim();
      const consentGiven = String(row.consentGiven || "").toLowerCase() === "true";
      if (!phone) {
        skipped.push({ phone: "", reason: "Phone required" });
        continue;
      }
      if (seen.has(phone)) {
        skipped.push({ phone, reason: "Duplicate phone" });
        continue;
      }
      seen.add(phone);
      const lead = await prisma.lead.create({
        data: {
          organizationId,
          name: String(row.name || phone),
          phone,
          email: String(row.email || "") || null,
          source: String(row.source || "CSV import"),
          consentGiven,
          consentText: String(row.consentText || (consentGiven ? "CSV consent confirmed" : "Consent missing")),
          consentAt: consentGiven ? new Date() : null
        }
      });
      imported.push(lead.id);
    }

    const summary = {
      totalRows: rows.length,
      imported: imported.length,
      duplicateSkipped: skipped.filter((item) => item.reason === "Duplicate phone").length,
      invalidSkipped: skipped.filter((item) => item.reason !== "Duplicate phone").length,
      eligibleForCampaign: await prisma.lead.count({ where: { organizationId, id: { in: imported }, consentGiven: true } }),
      skipped
    };

    await auditLog(session, "import", "Lead", undefined, summary);
    const redirect = new URL("/dashboard/leads", request.url);
    redirect.searchParams.set("toast", `CSV import: ${summary.imported} imported, ${summary.duplicateSkipped} duplicates skipped`);
    return Response.redirect(redirect, 303);
  } catch (error) {
    return errorResponse(error);
  }
}
