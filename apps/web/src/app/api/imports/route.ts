import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DiagramSnapshotSchema } from "@archlab/schemas";
import { getAccessContext } from "../../../server/access";
import { createDiagram } from "../../../server/store";
import { handleRouteError, jsonError } from "../../../server/http";
import { AccessDeniedError, requireProject } from "../../../server/guards";

const ImportSchema = z.object({
  projectId: z.string().min(1),
  snapshot: DiagramSnapshotSchema
});

export async function POST(request: NextRequest) {
  try {
    const access = getAccessContext(request);
    const body = ImportSchema.parse(await request.json());
    await requireProject("diagram:import", access, body.projectId);
    const result = await createDiagram(
      access.userId,
      body.projectId,
      `${body.snapshot.diagram.name} Import`,
      body.snapshot
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

