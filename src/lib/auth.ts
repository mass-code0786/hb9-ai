import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";
import { httpError } from "@/lib/api";

const cookieName = "zenith_session";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organizationId: string | null;
};

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || "development-only-zenith-ai-secret";
  return new TextEncoder().encode(secret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(user: SessionUser) {
  const token = await new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());

  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function switchSessionOrganization(organizationId: string) {
  const session = await requireSession();
  await createSession({ ...session, organizationId });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  try {
    const verified = await jwtVerify(token, getJwtSecret());
    const payload = verified.payload as SessionUser;
    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      organizationId: payload.organizationId ?? null
    };
  } catch {
    return null;
  }
}

export async function requireSession() {
  const session = await getSession();
  if (!session) {
    throw httpError("Unauthorized", 401);
  }
  return session;
}

export async function requireOrganization() {
  const session = await requireSession();
  const existingOrganization = session.organizationId
    ? await prisma.organization.findUnique({
        where: { id: session.organizationId },
        select: { id: true, isActive: true }
      })
    : null;

  if (existingOrganization && !existingOrganization.isActive) {
    throw httpError("Organization suspended", 403);
  }
  if (existingOrganization) {
    return { session, organizationId: existingOrganization.id };
  }

  try {
    const demoOrganization = await prisma.organization.upsert({
      where: { id: `demo-organization-${session.id}` },
      update: { isActive: true },
      create: {
        id: `demo-organization-${session.id}`,
        name: `${session.name} Demo Organization`,
        companyName: "HB9 AI Demo",
        businessType: "Demo",
        onboardingCompleted: true,
        isActive: true
      },
      select: { id: true }
    });
    await prisma.user.update({
      where: { id: session.id },
      data: { organizationId: demoOrganization.id }
    });
    return {
      session: { ...session, organizationId: demoOrganization.id },
      organizationId: demoOrganization.id
    };
  } catch (error) {
    console.error("[auth.requireOrganization] failed to create demo organization", error);
    throw error;
  }
}

export async function getFreshSessionUser(id: string): Promise<SessionUser | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || !user.isActive) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId
  };
}
