export type Role = "owner" | "editor" | "viewer";

export type Action =
  | "project:create"
  | "project:read"
  | "project:update"
  | "project:delete"
  | "diagram:create"
  | "diagram:read"
  | "diagram:update"
  | "diagram:delete"
  | "diagram:export"
  | "diagram:import";

export interface AccessContext {
  userId: string;
  role?: Role;
}

export interface OwnableResource {
  ownerUserId?: string;
  createdBy?: string;
}

export interface PolicyDecision {
  allowed: boolean;
  reason: string;
  audit?: boolean;
}

export function authorize(
  action: Action,
  context: AccessContext,
  resource?: OwnableResource
): PolicyDecision {
  if (!context.userId) {
    return { allowed: false, reason: "Unauthenticated" };
  }

  if (action === "project:create" || action === "diagram:import") {
    return { allowed: true, reason: "Authenticated user" };
  }

  const ownerId = resource?.ownerUserId ?? resource?.createdBy;
  if (!ownerId) {
    return { allowed: false, reason: "Resource ownership is missing" };
  }

  if (ownerId !== context.userId) {
    return { allowed: false, reason: "Actor does not own this resource" };
  }

  if (
    action === "project:delete" ||
    action === "diagram:delete" ||
    action === "diagram:export"
  ) {
    return { allowed: true, reason: "Owner allowed", audit: true };
  }

  return { allowed: true, reason: "Owner allowed" };
}

