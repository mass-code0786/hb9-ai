import { z } from "zod";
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

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    const { data } = await readRequestData(request);
    const input = schema.parse({
      title: asString(data.title),
      content: asString(data.content),
      type: asString(data.type),
      isActive: asString(data.isActive) === "on" || asString(data.isActive) === "true"
    });
    const item = await prisma.knowledgeBaseItem.update({ where: { id, organizationId }, data: input });
    return responseFor(request, { item }, "/dashboard/knowledge-base?toast=Knowledge item updated");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { organizationId } = await requireOrganization();
    const { id } = await params;
    await prisma.knowledgeBaseItem.delete({ where: { id, organizationId } });
    return responseFor(request, { ok: true }, "/dashboard/knowledge-base?toast=Knowledge item deleted");
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { data } = await readRequestData(request);
  const method = asString(data._method).toUpperCase();
  if (method === "PATCH") return PATCH(request, context);
  if (method === "DELETE") return DELETE(request, context);
  return Response.json({ error: "Unsupported method" }, { status: 405 });
}
