import { NextResponse } from "next/server";

export async function readRequestData(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return { data: await request.json().catch(() => ({})), isForm: false };
  }
  const form = await request.formData();
  const data: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};
  for (const [key, value] of form.entries()) {
    if (data[key]) {
      const current = data[key];
      data[key] = Array.isArray(current) ? [...current, value] : [current, value];
    } else {
      data[key] = value;
    }
  }
  return { data, isForm: true };
}

export function responseFor(request: Request, payload: unknown, redirectTo: string, status = 200) {
  const accept = request.headers.get("accept") || "";
  if (accept.includes("text/html")) {
    return NextResponse.redirect(new URL(redirectTo, request.url), 303);
  }
  return NextResponse.json(payload, { status });
}

export function asString(value: unknown, fallback = "") {
  if (Array.isArray(value)) return String(value[0] ?? fallback);
  if (value === undefined || value === null) return fallback;
  return String(value);
}

export function asStringArray(value: unknown) {
  if (!value) return [];
  return Array.isArray(value) ? value.map(String) : [String(value)];
}
