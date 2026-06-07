import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authorize } from "@archlab/policy";
import { getAccessContext } from "../../../server/access";
import { createProject, listProjectsForUser } from "../../../server/store";
import { handleRouteError, jsonError } from "../../../server/http";

const CreateProjectSchema = z.object({
  name: z.string().min(1).max(120)
});

export async function GET(request: NextRequest) {
  try {
    const context = getAccessContext(request);
    return NextResponse.json({ projects: await listProjectsForUser(context.userId) });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = getAccessContext(request);
    const decision = authorize("project:create", context);
    if (!decision.allowed) {
      return jsonError(401, "UNAUTHORIZED", "Authentication required.");
    }
    const body = CreateProjectSchema.parse(await request.json());
    const project = await createProject(context.userId, body.name);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}

