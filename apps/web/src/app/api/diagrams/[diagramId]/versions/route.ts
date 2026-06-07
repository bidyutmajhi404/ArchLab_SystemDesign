import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DiagramSnapshotSchema } from "@archlab/schemas";
import { getAccessContext } from "../../../../../server/access";
import { handleRouteError, jsonError, routeParams } from "../../../../../server/http";
import { AccessDeniedError, requireDiagramBundle } from "../../../../../server/guards";
import { listDiagramVersions, saveDiagramVersion } from "../../../../../server/store";

const SaveVersionSchema = z.object({
  snapshot: DiagramSnapshotSchema,
  changeSummary: z.string().max(240).optional()
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ diagramId: string }> | { diagramId: string } }
) {
  try {
    const { diagramId } = await routeParams(context.params);
    const access = getAccessContext(request);
    await requireDiagramBundle("diagram:read", access, diagramId);
    return NextResponse.json({ versions: await listDiagramVersions(diagramId) });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ diagramId: string }> | { diagramId: string } }
) {
  try {
    const { diagramId } = await routeParams(context.params);
    const access = getAccessContext(request);
    await requireDiagramBundle("diagram:update", access, diagramId);
    const body = SaveVersionSchema.parse(await request.json());
    const version = await saveDiagramVersion(
      access.userId,
      diagramId,
      body.snapshot,
      body.changeSummary
    );
    return NextResponse.json({ version }, { status: 201 });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

