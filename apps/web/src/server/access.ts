import type { NextRequest } from "next/server";
import type { AccessContext } from "@archlab/policy";

export function getAccessContext(request: NextRequest): AccessContext {
  return {
    userId: request.headers.get("x-archlab-user-id") || "demo-user",
    role: "owner"
  };
}

