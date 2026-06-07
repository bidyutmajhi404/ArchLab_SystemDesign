import { authorize } from "@archlab/policy";
import type { AccessContext, Action } from "@archlab/policy";
import type { Diagram, Project } from "@archlab/schemas";
import { getDiagramBundle, getProject } from "./store";

export class AccessDeniedError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export async function requireProject(
  action: Action,
  context: AccessContext,
  projectId: string
): Promise<Project> {
  const project = await getProject(projectId);
  if (!project) {
    throw new AccessDeniedError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }
  const decision = authorize(action, context, project);
  if (!decision.allowed) {
    throw new AccessDeniedError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }
  return project;
}

export async function requireDiagramBundle(
  action: Action,
  context: AccessContext,
  diagramId: string
) {
  const bundle = await getDiagramBundle(diagramId);
  if (!bundle) {
    throw new AccessDeniedError(404, "DIAGRAM_NOT_FOUND", "Diagram not found.");
  }
  const projectDecision = authorize("project:read", context, bundle.project);
  const diagramDecision = authorize(action, context, {
    ownerUserId: bundle.project.ownerUserId,
    createdBy: bundle.diagram.createdBy
  });
  if (!projectDecision.allowed || !diagramDecision.allowed) {
    throw new AccessDeniedError(404, "DIAGRAM_NOT_FOUND", "Diagram not found.");
  }
  return bundle;
}

export function asOwnableDiagram(project: Project, diagram: Diagram) {
  return {
    ownerUserId: project.ownerUserId,
    createdBy: diagram.createdBy
  };
}

