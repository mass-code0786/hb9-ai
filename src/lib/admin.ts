import { getSession } from "@/lib/auth";
import { httpError } from "@/lib/api";

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!session) throw httpError("Unauthorized", 401);
  if (session.role !== "super_admin") throw httpError("Forbidden", 403);
  return session;
}
