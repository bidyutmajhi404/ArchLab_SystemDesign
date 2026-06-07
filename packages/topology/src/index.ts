import type { DiagramSnapshot } from "@archlab/schemas";

export type TopologySeverity = "error" | "warning" | "info";

export interface TopologyFinding {
  id: string;
  severity: TopologySeverity;
  message: string;
}

export function validateTopology(snapshot: DiagramSnapshot): TopologyFinding[] {
  const findings: TopologyFinding[] = [];
  const nodesById = new Map(snapshot.nodes.map((node) => [node.id, node]));
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();

  for (const node of snapshot.nodes) {
    incoming.set(node.id, 0);
    outgoing.set(node.id, 0);
  }

  for (const edge of snapshot.edges) {
    outgoing.set(edge.from, (outgoing.get(edge.from) ?? 0) + 1);
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);

    const source = nodesById.get(edge.from);
    const target = nodesById.get(edge.to);
    if (!source || !target) {
      findings.push({
        id: `missing-node-${edge.id}`,
        severity: "error",
        message: `Edge ${edge.id} references a missing node.`
      });
      continue;
    }

    if (source.type === "Client" && target.type === "Database") {
      findings.push({
        id: `client-db-${edge.id}`,
        severity: "warning",
        message: "Client connects directly to Database. Add an API or service tier."
      });
    }

    if (source.type === "Client" && target.type === "Redis") {
      findings.push({
        id: `client-cache-${edge.id}`,
        severity: "warning",
        message: "Client connects directly to Redis. Add an API or service tier."
      });
    }
  }

  if (!snapshot.nodes.some((node) => node.type === "Client")) {
    findings.push({
      id: "missing-client",
      severity: "warning",
      message: "Diagram has no Client traffic source."
    });
  }

  for (const node of snapshot.nodes) {
    if ((incoming.get(node.id) ?? 0) === 0 && node.type !== "Client") {
      findings.push({
        id: `disconnected-in-${node.id}`,
        severity: "info",
        message: `${node.label} has no incoming connection.`
      });
    }
    if ((outgoing.get(node.id) ?? 0) === 0 && node.type !== "Database" && node.type !== "Object Storage") {
      findings.push({
        id: `disconnected-out-${node.id}`,
        severity: "info",
        message: `${node.label} has no outgoing connection.`
      });
    }
    if (node.type === "Service" && node.instances > 1) {
      const upstreams = snapshot.edges
        .filter((edge) => edge.to === node.id)
        .map((edge) => nodesById.get(edge.from)?.type);
      if (!upstreams.includes("Load Balancer") && !upstreams.includes("API Gateway")) {
        findings.push({
          id: `multi-service-no-lb-${node.id}`,
          severity: "warning",
          message: `${node.label} has multiple instances without a Load Balancer or API Gateway upstream.`
        });
      }
    }
  }

  return findings;
}

