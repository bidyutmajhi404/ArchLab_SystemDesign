import type { ComponentType, DiagramNode } from "@archlab/schemas";

export interface ComponentSpec {
  type: ComponentType;
  label: string;
  description: string;
  defaultCapacityRps: number;
  defaultLatencyMs: number;
  stateful: boolean;
  defaultInstances: number;
  defaultCacheHitRatio?: number;
}

export const COMPONENT_SPECS: ComponentSpec[] = [
  {
    type: "Client",
    label: "Client",
    description: "Traffic source",
    defaultCapacityRps: 0,
    defaultLatencyMs: 0,
    stateful: false,
    defaultInstances: 1
  },
  {
    type: "DNS",
    label: "DNS",
    description: "Name resolution",
    defaultCapacityRps: 1000000,
    defaultLatencyMs: 20,
    stateful: false,
    defaultInstances: 1
  },
  {
    type: "CDN",
    label: "CDN",
    description: "Static and media offload",
    defaultCapacityRps: 1000000,
    defaultLatencyMs: 20,
    stateful: false,
    defaultInstances: 1,
    defaultCacheHitRatio: 0.85
  },
  {
    type: "Load Balancer",
    label: "Load Balancer",
    description: "Distributes traffic",
    defaultCapacityRps: 100000,
    defaultLatencyMs: 1,
    stateful: false,
    defaultInstances: 1
  },
  {
    type: "API Gateway",
    label: "API Gateway",
    description: "Auth, routing, rate limits",
    defaultCapacityRps: 25000,
    defaultLatencyMs: 4,
    stateful: false,
    defaultInstances: 1
  },
  {
    type: "Service",
    label: "Service",
    description: "Application service",
    defaultCapacityRps: 2500,
    defaultLatencyMs: 25,
    stateful: false,
    defaultInstances: 1
  },
  {
    type: "WebSocket",
    label: "WebSocket",
    description: "Connection-oriented service",
    defaultCapacityRps: 100000,
    defaultLatencyMs: 2,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Redis",
    label: "Redis",
    description: "Cache or fast store",
    defaultCapacityRps: 100000,
    defaultLatencyMs: 1,
    stateful: true,
    defaultInstances: 1,
    defaultCacheHitRatio: 0.9
  },
  {
    type: "Kafka",
    label: "Kafka",
    description: "Durable event log",
    defaultCapacityRps: 100000,
    defaultLatencyMs: 5,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "RabbitMQ",
    label: "RabbitMQ",
    description: "Message broker",
    defaultCapacityRps: 30000,
    defaultLatencyMs: 5,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Database",
    label: "Database",
    description: "Primary data store",
    defaultCapacityRps: 10000,
    defaultLatencyMs: 15,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Read Replica",
    label: "Read Replica",
    description: "Read scaling data store",
    defaultCapacityRps: 10000,
    defaultLatencyMs: 30,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Search Engine",
    label: "Search Engine",
    description: "Search index",
    defaultCapacityRps: 5000,
    defaultLatencyMs: 60,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Object Storage",
    label: "Object Storage",
    description: "Blob and media store",
    defaultCapacityRps: 500000,
    defaultLatencyMs: 120,
    stateful: true,
    defaultInstances: 1
  },
  {
    type: "Notification Service",
    label: "Notification Service",
    description: "Async notification provider",
    defaultCapacityRps: 20000,
    defaultLatencyMs: 10,
    stateful: false,
    defaultInstances: 1
  }
];

export function getComponentSpec(type: ComponentType): ComponentSpec {
  const spec = COMPONENT_SPECS.find((candidate) => candidate.type === type);
  if (!spec) {
    throw new Error(`Unknown component type: ${type}`);
  }
  return spec;
}

export function createNodeFromSpec(
  type: ComponentType,
  id: string,
  position: { x: number; y: number }
): DiagramNode {
  const spec = getComponentSpec(type);
  return {
    id,
    type,
    label: spec.label,
    position,
    instances: spec.defaultInstances,
    health: "up",
    config: {
      serviceTimeMs: spec.defaultLatencyMs,
      timeoutMs: 200,
      capacityRps: spec.defaultCapacityRps,
      stateful: spec.stateful,
      ...(spec.defaultCacheHitRatio === undefined
        ? {}
        : { cacheHitRatio: spec.defaultCacheHitRatio })
    }
  };
}

