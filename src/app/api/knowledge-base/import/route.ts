import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { parseCsv } from "@/lib/csv";
import { errorResponse } from "@/lib/api";
import type { KnowledgeBaseType } from "@prisma/client";

const allowed = new Set(["product", "faq", "pricing", "objection", "policy", "script_note"]);

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return Response.json({ error: "CSV file is required" }, { status: 400 });
    const rows = parseCsv(await file.text());
    let imported = 0;
    for (const row of rows) {
      const type = String(row.type || "faq");
      if (!row.title || !row.content || !allowed.has(type)) continue;
      await prisma.knowledgeBaseItem.create({
        data: {
          organizationId,
          title: String(row.title),
          type: type as KnowledgeBaseType,
          content: String(row.content),
          isActive: String(row.isActive || "true").toLowerCase() !== "false"
        }
      });
      imported += 1;
    }
    const redirect = new URL("/dashboard/knowledge-base", request.url);
    redirect.searchParams.set("toast", `Knowledge CSV import: ${imported} imported`);
    return Response.redirect(redirect, 303);
  } catch (error) {
    return errorResponse(error);
  }
}
