import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export function handleRouteError(error: unknown) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed.",
          issues: error.issues
        }
      },
      { status: 400 }
    );
  }

  console.error(error);
  return jsonError(500, "INTERNAL_ERROR", "Unexpected server error.");
}

export async function routeParams<T>(params: Promise<T> | T): Promise<T> {
  return await params;
}

