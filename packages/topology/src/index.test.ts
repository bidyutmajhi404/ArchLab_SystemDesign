import { describe, expect, it } from "vitest";
import { validateTopology } from "./index";
import type { DiagramSnapshot } from "@archlab/schemas";

describe("validateTopology", () => {
  it("warns about direct client to database connections", () => {
    const snapshot: DiagramSnapshot = {
      schemaVersion: "1.0",
      diagram: {
        name: "Direct DB",
        viewport: { x: 0, y: 0, zoom: 1 },
        simulationDefaults: { rps: 1000, burstiness: 1, retries: 0 }
      },
      nodes: [
        {
          id: "client-1",
          type: "Client",
          label: "Client",
          position: { x: 0, y: 0 },
          instances: 1,
          health: "up",
          config: {}
        },
        {
          id: "db-1",
          type: "Database",
          label: "Database",
          position: { x: 100, y: 0 },
          instances: 1,
          health: "up",
          config: {}
        }
      ],
      edges: [
        {
          id: "edge-1",
          from: "client-1",
          to: "db-1",
          protocol: "http",
          mode: "sync",
          config: { networkLatencyMs: 1 }
        }
      ],
      annotations: [],
      groups: []
    };

    expect(validateTopology(snapshot).some((finding) => finding.id === "client-db-edge-1")).toBe(true);
  });
});

