import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";
import { errorResponse, json } from "@/lib/api";

const schema = z.object({ email: z.string().email(), password: z.string().min(1) });

export async function POST(request: Request) {
  try {
    const input = schema.parse(await request.json());
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() }, include: { organization: true } });
    if (!user || !user.isActive || !(await verifyPassword(input.password, user.passwordHash))) {
      return json({ error: "Invalid email or password" }, { status: 401 });
    }
    if (user.organizationId && !user.organization?.isActive) {
      return json({ error: "Organization is suspended" }, { status: 403 });
    }
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId });
    return json({ redirectTo: user.role === "super_admin" ? "/admin" : "/dashboard" });
  } catch (error) {
    return errorResponse(error);
  }
}
