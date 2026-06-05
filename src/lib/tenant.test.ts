import { assertOrgAccess } from "@/lib/tenant";
import type { SessionUser } from "@/lib/auth";

const session: SessionUser = {
  id: "user_1",
  name: "Tenant User",
  email: "tenant@example.com",
  role: "client_admin",
  organizationId: "org_1"
};

assertOrgAccess(session, "org_1");

try {
  assertOrgAccess(session, "org_2");
  throw new Error("Tenant guard failed to block cross-organization access");
} catch (error) {
  if (!(error instanceof Response) || error.status !== 403) {
    throw error;
  }
}
