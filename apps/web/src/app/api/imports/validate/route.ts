import { NextRequest, NextResponse } from "next/server";
import { DiagramSnapshotSchema } from "@archlab/schemas";
import { handleRouteError } from "../../../../server/http";

export async function POST(request: NextRequest) {
  try {
    const snapshot = DiagramSnapshotSchema.parse(await request.json());
    return NextResponse.json({
      valid: true,
      summary: {
        name: snapshot.diagram.name,
        nodes: snapshot.nodes.length,
        edges: snapshot.edges.length
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

