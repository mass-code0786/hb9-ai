import { requireSuperAdmin } from "@/lib/admin";
import { auditLog } from "@/lib/audit";
import { responseFor } from "@/lib/request";
import { errorResponse } from "@/lib/api";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await requireSuperAdmin();
    const { id } = await params;
    await auditLog(session, "reset_password_placeholder", "User", id);
    return responseFor(request, { ok: true }, "/admin/users?toast=Password reset placeholder logged");
  } catch (error) {
    return errorResponse(error);
  }
}
