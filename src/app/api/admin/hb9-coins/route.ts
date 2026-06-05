import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSession } from "@/lib/auth";
import { auditLog } from "@/lib/audit";
import { errorResponse, httpError } from "@/lib/api";
import { asString, asStringArray, readRequestData, responseFor } from "@/lib/request";

const schema = z.object({
  organizationIds: z.array(z.string().min(1)).min(1),
  type: z.enum(["credit", "debit"]),
  amount: z.number().int().positive(),
  note: z.string().min(2).max(500)
});

export async function POST(request: Request) {
  try {
    const session = await requireSession();
    if (session.role !== "super_admin") throw httpError("Forbidden", 403);
    const { data } = await readRequestData(request);
    const input = schema.parse({
      organizationIds: asStringArray(data.organizationIds),
      type: asString(data.type),
      amount: Number(asString(data.amount)),
      note: asString(data.note)
    });

    await prisma.$transaction(async (tx) => {
      for (const organizationId of input.organizationIds) {
        const organization = await tx.organization.findUnique({ where: { id: organizationId }, select: { hb9CoinBalance: true } });
        if (!organization) throw httpError("Organization not found", 404);
        if (input.type === "debit" && organization.hb9CoinBalance < input.amount) {
          throw httpError("Insufficient HB9 Coin balance", 400);
        }
        const signedAmount = input.type === "credit" ? input.amount : -input.amount;
        await tx.organization.update({
          where: { id: organizationId },
          data: { hb9CoinBalance: { increment: signedAmount } }
        });
        await tx.hb9CoinTransaction.create({
          data: { organizationId, type: input.type, amount: input.amount, note: input.note, createdBy: session.id }
        });
      }
    });

    await auditLog(session, `${input.type}_hb9_coins`, "Organization", undefined, {
      organizationIds: input.organizationIds,
      amount: input.amount,
      note: input.note
    });
    return responseFor(request, { ok: true }, "/admin/hb9-coins?toast=HB9 Coins updated");
  } catch (error) {
    return errorResponse(error);
  }
}
