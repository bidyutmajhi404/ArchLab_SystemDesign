import { describe, expect, it } from "vitest";
import { DiagramSnapshotSchema, makeEmptySnapshot } from "./index";

describe("DiagramSnapshotSchema", () => {
  it("accepts an empty valid diagram", () => {
    const result = DiagramSnapshotSchema.safeParse(makeEmptySnapshot("Test"));
    expect(result.success).toBe(true);
  });

  it("rejects edges that reference missing nodes", () => {
    const snapshot = {
      ...makeEmptySnapshot("Broken"),
      edges: [
        {
          id: "edge-1",
          from: "missing-a",
          to: "missing-b",
          protocol: "http",
          mode: "sync",
          config: { networkLatencyMs: 1 }
        }
      ]
    };

    const result = DiagramSnapshotSchema.safeParse(snapshot);
    expect(result.success).toBe(false);
  });
});

