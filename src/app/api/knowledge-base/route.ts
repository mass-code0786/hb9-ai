import { z } from "zod";
import type { KnowledgeBaseType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { errorResponse } from "@/lib/api";
import { asString, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  type: z.enum(["product", "faq", "pricing", "objection", "policy", "script_note"]),
  isActive: z.boolean()
});

export async function GET(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const search = new URL(request.url).searchParams;
    const q = search.get("q")?.trim();
    const type = search.get("type") || undefined;
    const items = await prisma.knowledgeBaseItem.findMany({
      where: {
        organizationId,
        ...(type ? { type: type as KnowledgeBaseType } : {}),
        ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] } : {})
      },
      orderBy: { createdAt: "desc" }
    });
    return Response.json({ items });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { organizationId } = await requireOrganization();
    const { data } = await readRequestData(request);
    const input = schema.parse({
      title: asString(data.title),
      content: asString(data.content),
      type: asString(data.type),
      isActive: asString(data.isActive) === "on" || asString(data.isActive) === "true"
    });
    const item = await prisma.knowledgeBaseItem.create({ data: { ...input, organizationId } });
    return responseFor(request, { item }, "/dashboard/knowledge-base?toast=Knowledge item saved", 201);
  } catch (error) {
    return errorResponse(error);
  }
}
