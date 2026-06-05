import { NextResponse } from "next/server";
import { ZodError } from "zod";

const databaseUnavailableMessage =
  "Database is unavailable. Verify DATABASE_URL, then run: npx prisma db push && npm run db:seed";

export class HttpError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function httpError(message: string, status: number) {
  return new HttpError(message, status);
}

export function json(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function isDatabaseConnectionError(error: unknown) {
  if (!(error instanceof Error)) return false;

  const errorWithCode = error as Error & { code?: string };
  return ["P1000", "P1001", "P1003", "P1017"].includes(errorWithCode.code || "")
    || error.message.includes("Can't reach database server")
    || error.message.includes("does not exist on the database server");
}

export function errorResponse(error: unknown) {
  if (error instanceof Response) {
    const message = error.statusText || httpStatusMessage(error.status);
    return json({ error: message }, { status: error.status });
  }

  if (error instanceof ZodError) {
    return json({ error: "Validation failed", issues: error.flatten() }, { status: 400 });
  }

  if (error instanceof HttpError) {
    return json({ error: error.message }, { status: error.status });
  }

  if (isDatabaseConnectionError(error)) {
    console.error("[database] connection failed", error);
    return json({ error: databaseUnavailableMessage }, { status: 503 });
  }

  const message = error instanceof Error ? error.message : "Unexpected error";
  return json({ error: message }, { status: 500 });
}

function httpStatusMessage(status: number) {
  if (status === 401) return "Unauthorized";
  if (status === 403) return "Forbidden";
  if (status === 404) return "Not found";
  return "Unexpected error";
}

export async function parseJson<T>(request: Request): Promise<T> {
  const body = await request.json().catch(() => ({}));
  return body as T;
}
