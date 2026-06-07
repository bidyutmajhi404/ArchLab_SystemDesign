import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAccessContext } from "../../../../server/access";
import { deleteProject, updateProject } from "../../../../server/store";
import { handleRouteError, jsonError, routeParams } from "../../../../server/http";
import { AccessDeniedError, requireProject } from "../../../../server/guards";

const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(120)
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> | { projectId: string } }
) {
  try {
    const { projectId } = await routeParams(context.params);
    const access = getAccessContext(request);
    const project = await requireProject("project:read", access, projectId);
    return NextResponse.json({ project });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> | { projectId: string } }
) {
  try {
    const { projectId } = await routeParams(context.params);
    const access = getAccessContext(request);
    await requireProject("project:update", access, projectId);
    const body = UpdateProjectSchema.parse(await request.json());
    const project = await updateProject(projectId, body.name);
    return NextResponse.json({ project });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> | { projectId: string } }
) {
  try {
    const { projectId } = await routeParams(context.params);
    const access = getAccessContext(request);
    await requireProject("project:delete", access, projectId);
    await deleteProject(projectId, access.userId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

