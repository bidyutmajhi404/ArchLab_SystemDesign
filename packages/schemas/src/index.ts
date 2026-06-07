import { z } from "zod";

export const componentTypes = [
  "Client",
  "DNS",
  "CDN",
  "Load Balancer",
  "API Gateway",
  "Service",
  "WebSocket",
  "Redis",
  "Kafka",
  "RabbitMQ",
  "Database",
  "Read Replica",
  "Search Engine",
  "Object Storage",
  "Notification Service"
] as const;

export const healthStates = ["up", "degraded", "down"] as const;

export const ComponentTypeSchema = z.enum(componentTypes);
export const HealthStateSchema = z.enum(healthStates);

export const PositionSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite()
});

export const NodeConfigSchema = z
  .object({
    serviceTimeMs: z.number().min(0).max(10000).optional(),
    timeoutMs: z.number().min(1).max(120000).optional(),
    capacityRps: z.number().min(0).max(10000000).optional(),
    stateful: z.boolean().optional(),
    cacheHitRatio: z.number().min(0).max(1).optional()
  })
  .catchall(z.union([z.string(), z.number(), z.boolean(), z.null()]));

export const DiagramNodeSchema = z.object({
  id: z.string().min(1).max(80),
  type: ComponentTypeSchema,
  label: z.string().min(1).max(120),
  position: PositionSchema,
  instances: z.number().int().min(1).max(1000),
  health: HealthStateSchema.default("up"),
  config: NodeConfigSchema.default({})
});

export const EdgeConfigSchema = z
  .object({
    networkLatencyMs: z.number().min(0).max(10000).optional()
  })
  .catchall(z.union([z.string(), z.number(), z.boolean(), z.null()]));

export const DiagramEdgeSchema = z.object({
  id: z.string().min(1).max(100),
  from: z.string().min(1).max(80),
  to: z.string().min(1).max(80),
  protocol: z.enum(["http", "tcp", "grpc", "websocket", "async"]).default("http"),
  mode: z.enum(["sync", "async"]).default("sync"),
  config: EdgeConfigSchema.default({})
});

export const DiagramSnapshotSchema = z
  .object({
    schemaVersion: z.literal("1.0"),
    diagram: z.object({
      id: z.string().min(1).max(80).optional(),
      name: z.string().min(1).max(120),
      viewport: z
        .object({
          x: z.number().finite(),
          y: z.number().finite(),
          zoom: z.number().positive().max(4)
        })
        .default({ x: 0, y: 0, zoom: 1 }),
      simulationDefaults: z
        .object({
          rps: z.number().int().min(1).max(10000000),
          burstiness: z.number().min(1).max(10),
          retries: z.number().int().min(0).max(10)
        })
        .default({ rps: 1000, burstiness: 1, retries: 0 })
    }),
    nodes: z.array(DiagramNodeSchema).max(500),
    edges: z.array(DiagramEdgeSchema).max(1000),
    annotations: z.array(z.unknown()).default([]),
    groups: z.array(z.unknown()).default([])
  })
  .superRefine((snapshot, ctx) => {
    const nodeIds = new Set<string>();
    for (const node of snapshot.nodes) {
      if (nodeIds.has(node.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nodes"],
          message: `Duplicate node id: ${node.id}`
        });
      }
      nodeIds.add(node.id);
    }

    const edgeIds = new Set<string>();
    for (const edge of snapshot.edges) {
      if (edgeIds.has(edge.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["edges"],
          message: `Duplicate edge id: ${edge.id}`
        });
      }
      edgeIds.add(edge.id);

      if (!nodeIds.has(edge.from)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["edges", edge.id, "from"],
          message: `Edge ${edge.id} references missing source node ${edge.from}`
        });
      }
      if (!nodeIds.has(edge.to)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["edges", edge.id, "to"],
          message: `Edge ${edge.id} references missing target node ${edge.to}`
        });
      }
    }
  });

export const ProjectSchema = z.object({
  id: z.string(),
  ownerUserId: z.string(),
  name: z.string(),
  visibility: z.enum(["private", "public"]).default("private"),
  createdAt: z.string(),
  updatedAt: z.string()
});

export const DiagramSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  name: z.string(),
  currentVersionId: z.string().nullable(),
  createdBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable().optional()
});

export const DiagramVersionSchema = z.object({
  id: z.string(),
  diagramId: z.string(),
  versionNumber: z.number().int().min(1),
  schemaVersion: z.literal("1.0"),
  snapshot: DiagramSnapshotSchema,
  createdBy: z.string(),
  createdAt: z.string(),
  changeSummary: z.string().max(240).optional()
});

export type ComponentType = z.infer<typeof ComponentTypeSchema>;
export type HealthState = z.infer<typeof HealthStateSchema>;
export type DiagramNode = z.infer<typeof DiagramNodeSchema>;
export type DiagramEdge = z.infer<typeof DiagramEdgeSchema>;
export type DiagramSnapshot = z.infer<typeof DiagramSnapshotSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type Diagram = z.infer<typeof DiagramSchema>;
export type DiagramVersion = z.infer<typeof DiagramVersionSchema>;

export function makeEmptySnapshot(name: string): DiagramSnapshot {
  return {
    schemaVersion: "1.0",
    diagram: {
      name,
      viewport: { x: 0, y: 0, zoom: 1 },
      simulationDefaults: { rps: 1000, burstiness: 1, retries: 0 }
    },
    nodes: [],
    edges: [],
    annotations: [],
    groups: []
  };
}

