import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAccessContext } from "../../../../server/access";
import { handleRouteError, jsonError } from "../../../../server/http";
import { AccessDeniedError, requireDiagramBundle } from "../../../../server/guards";

const ExportSchema = z.object({
  diagramId: z.string().min(1)
});

export async function POST(request: NextRequest) {
  try {
    const access = getAccessContext(request);
    const body = ExportSchema.parse(await request.json());
    const bundle = await requireDiagramBundle("diagram:export", access, body.diagramId);
    if (!bundle.currentVersion) {
      return jsonError(409, "NO_VERSION", "Diagram has no saved version.");
    }
    return new NextResponse(JSON.stringify(bundle.currentVersion.snapshot, null, 2), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "content-disposition": `attachment; filename="${bundle.diagram.name.replaceAll(
          /[^a-zA-Z0-9_-]/g,
          "_"
        )}.archlab.json"`
      }
    });
  } catch (error) {
    if (error instanceof AccessDeniedError) {
      return jsonError(error.status, error.code, error.message);
    }
    return handleRouteError(error);
  }
}

