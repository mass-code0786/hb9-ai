import type { SessionUser } from "@/lib/auth";
import type { UserRole } from "@prisma/client";

export type Permission =
  | "leads.view" | "leads.create" | "leads.edit" | "leads.delete"
  | "campaigns.view" | "campaigns.create" | "campaigns.start" | "campaigns.pause"
  | "calls.view"
  | "inbox.view" | "inbox.reply" | "inbox.assign"
  | "payments.view" | "payments.create"
  | "proposals.view" | "proposals.create"
  | "settings.view" | "settings.edit"
  | "billing.view"
  | "team.manage";

const allPermissions: Permission[] = [
  "leads.view", "leads.create", "leads.edit", "leads.delete",
  "campaigns.view", "campaigns.create", "campaigns.start", "campaigns.pause",
  "calls.view", "inbox.view", "inbox.reply", "inbox.assign",
  "payments.view", "payments.create", "proposals.view", "proposals.create",
  "settings.view", "settings.edit", "billing.view", "team.manage"
];

const managerPermissions: Permission[] = [
  "leads.view", "leads.create", "leads.edit",
  "campaigns.view", "campaigns.create", "campaigns.start", "campaigns.pause",
  "calls.view", "inbox.view", "inbox.reply", "inbox.assign",
  "payments.view", "payments.create", "proposals.view", "proposals.create",
  "team.manage"
];

const salesAgentPermissions: Permission[] = [
  "leads.view", "leads.edit", "calls.view", "inbox.view", "inbox.reply", "proposals.view", "payments.view"
];

const viewerPermissions: Permission[] = [
  "leads.view", "campaigns.view", "calls.view", "inbox.view", "payments.view", "proposals.view", "settings.view", "billing.view"
];

export function normalizedRole(role: UserRole | string) {
  if (role === "super_admin" || role === "owner") return "owner";
  if (role === "agency_admin" || role === "client_admin" || role === "admin") return "admin";
  if (role === "agent_manager" || role === "manager") return "manager";
  if (role === "view_only" || role === "viewer") return "viewer";
  return role;
}

export function permissionsForRole(role: UserRole | string): Permission[] {
  const normalized = normalizedRole(role);
  if (normalized === "owner" || normalized === "admin") return allPermissions;
  if (normalized === "manager") return managerPermissions;
  if (normalized === "sales_agent") return salesAgentPermissions;
  return viewerPermissions;
}

export function hasPermission(session: Pick<SessionUser, "role"> | { role: string } | null, permission: Permission) {
  if (!session) return false;
  return permissionsForRole(session.role).includes(permission);
}

export function permissionDenied(permission: Permission) {
  return Response.json({ error: "You don't have permission", permission }, { status: 403 });
}
