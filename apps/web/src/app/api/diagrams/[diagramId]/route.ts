import { NextRequest, NextResponse } from "next/server";
import { getAccessContext } from "../../../../server/access";
import { handleRouteError, jsonError, routeParams } from "../../../../server/http";
import { AccessDeniedError, requireDiagramBundle } from "../../../../server/guards";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ diagramId: string }> | { diagramId: string } }
) {
  try {
    const { diagramId } = await routeParams(context.params);
    const access = getAccessContext(request);
    const bundle = await requireDiagramBundle("diagram:read", access, diagramId);
    return NextResponse.json(bundle);
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

