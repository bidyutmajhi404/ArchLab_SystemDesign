"use client";

import {
  addEdge,
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  useEdgesState,
  useNodesState
} from "@xyflow/react";
import {
  Download,
  Import,
  Plus,
  Redo2,
  Save,
  Trash2,
  Undo2
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COMPONENT_SPECS, createNodeFromSpec } from "@archlab/component-specs";
import type {
  ComponentType,
  DiagramEdge,
  DiagramNode,
  DiagramSnapshot,
  DiagramVersion
} from "@archlab/schemas";
import { DiagramSnapshotSchema, makeEmptySnapshot } from "@archlab/schemas";
import { validateTopology } from "@archlab/topology";

interface DiagramBundle {
  diagram: {
    id: string;
    projectId: string;
    name: string;
  };
  currentVersion: DiagramVersion | null;
}

type CanvasNodeData = DiagramNode & Record<string, unknown>;
type CanvasNode = Node<CanvasNodeData, "archNode">;
type CanvasEdgeData = DiagramEdge & Record<string, unknown>;
type CanvasEdge = Edge<CanvasEdgeData>;

interface GraphState {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

function ArchNode(props: NodeProps<CanvasNode>) {
  return (
    <div className="node-chip" data-health={props.data.health}>
      <Handle position={Position.Left} type="target" />
      <strong>{props.data.label}</strong>
      <span>
        {props.data.type} · x{props.data.instances}
      </span>
      <Handle position={Position.Right} type="source" />
    </div>
  );
}

const nodeTypes = { archNode: ArchNode };

function snapshotToGraph(snapshot: DiagramSnapshot): GraphState {
  return {
    nodes: snapshot.nodes.map((node) => ({
      id: node.id,
      type: "archNode",
      position: node.position,
      data: node
    })),
    edges: snapshot.edges.map((edge) => ({
      id: edge.id,
      source: edge.from,
      target: edge.to,
      label: edge.mode === "async" ? "async" : undefined,
      data: edge
    }))
  };
}

function graphToSnapshot(name: string, nodes: CanvasNode[], edges: CanvasEdge[]): DiagramSnapshot {
  return {
    ...makeEmptySnapshot(name),
    diagram: {
      ...makeEmptySnapshot(name).diagram,
      name
    },
    nodes: nodes.map((node) => ({
      ...node.data,
      id: node.id,
      position: node.position
    })),
    edges: edges.map((edge) => ({
      id: edge.id,
      from: edge.source,
      to: edge.target,
      protocol: edge.data?.protocol ?? "http",
      mode: edge.data?.mode ?? "sync",
      config: edge.data?.config ?? { networkLatencyMs: 1 }
    })),
    annotations: [],
    groups: []
  };
}

function cloneGraph(nodes: CanvasNode[], edges: CanvasEdge[]): GraphState {
  return {
    nodes: structuredClone(nodes),
    edges: structuredClone(edges)
  };
}

function nextId(prefix: string) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

export function ArchitectureEditor({ diagramId }: { diagramId: string }) {
  const [diagramName, setDiagramName] = useState("Loading...");
  const [projectId, setProjectId] = useState<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState<CanvasNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<CanvasEdge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [status, setStatus] = useState("Loading diagram...");
  const [history, setHistory] = useState<GraphState[]>([]);
  const [future, setFuture] = useState<GraphState[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedNode = useMemo(
    () => nodes.find((node) => node.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const currentSnapshot = useMemo(
    () => graphToSnapshot(diagramName || "Untitled Architecture", nodes, edges),
    [diagramName, edges, nodes]
  );

  const topologyFindings = useMemo(() => {
    const parsed = DiagramSnapshotSchema.safeParse(currentSnapshot);
    if (!parsed.success) return [];
    return validateTopology(parsed.data);
  }, [currentSnapshot]);

  const remember = useCallback(() => {
    setHistory((previous) => [...previous.slice(-29), cloneGraph(nodes, edges)]);
    setFuture([]);
  }, [edges, nodes]);

  useEffect(() => {
    async function loadDiagram() {
      const response = await fetch(`/api/diagrams/${diagramId}`, { cache: "no-store" });
      if (!response.ok) {
        setStatus("Diagram could not be loaded.");
        return;
      }
      const bundle = (await response.json()) as DiagramBundle;
      setDiagramName(bundle.diagram.name);
      setProjectId(bundle.diagram.projectId);
      const graph = snapshotToGraph(bundle.currentVersion?.snapshot ?? makeEmptySnapshot(bundle.diagram.name));
      setNodes(graph.nodes);
      setEdges(graph.edges);
      setStatus("Loaded");
    }
    void loadDiagram();
  }, [diagramId, setEdges, setNodes]);

  const addComponent = useCallback(
    (type: ComponentType) => {
      remember();
      const id = nextId(type.toLowerCase().replaceAll(" ", "-"));
      const node = createNodeFromSpec(type, id, {
        x: 120 + nodes.length * 30,
        y: 120 + nodes.length * 20
      });
      setNodes((existing) => [
        ...existing,
        {
          id: node.id,
          type: "archNode",
          position: node.position,
          data: node
        }
      ]);
      setSelectedNodeId(node.id);
      setStatus(`${type} added`);
    },
    [nodes.length, remember, setNodes]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      remember();
      const edge: CanvasEdge = {
        id: nextId("edge"),
        source: connection.source ?? "",
        target: connection.target ?? "",
        data: {
          id: nextId("edge-data"),
          from: connection.source ?? "",
          to: connection.target ?? "",
          protocol: "http",
          mode: "sync",
          config: { networkLatencyMs: 1 }
        }
      };
      setEdges((existing) => addEdge(edge, existing));
      setStatus("Connection added");
    },
    [remember, setEdges]
  );

  function updateSelectedNode(patch: Partial<DiagramNode>) {
    if (!selectedNodeId) return;
    remember();
    setNodes((existing) =>
      existing.map((node) =>
        node.id === selectedNodeId
          ? {
              ...node,
              data: {
                ...node.data,
                ...patch,
                config: {
                  ...node.data.config,
                  ...(patch.config ?? {})
                }
              }
            }
          : node
      )
    );
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    remember();
    setNodes((existing) => existing.filter((node) => node.id !== selectedNodeId));
    setEdges((existing) =>
      existing.filter((edge) => edge.source !== selectedNodeId && edge.target !== selectedNodeId)
    );
    setSelectedNodeId(null);
    setStatus("Node deleted");
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setFuture((existing) => [cloneGraph(nodes, edges), ...existing]);
    setHistory((existing) => existing.slice(0, -1));
    setNodes(previous.nodes);
    setEdges(previous.edges);
    setStatus("Undo");
  }

  function redo() {
    const next = future[0];
    if (!next) return;
    setHistory((existing) => [...existing, cloneGraph(nodes, edges)]);
    setFuture((existing) => existing.slice(1));
    setNodes(next.nodes);
    setEdges(next.edges);
    setStatus("Redo");
  }

  async function saveDiagram() {
    const snapshot = graphToSnapshot(diagramName, nodes, edges);
    const parsed = DiagramSnapshotSchema.safeParse(snapshot);
    if (!parsed.success) {
      setStatus("Diagram validation failed.");
      return;
    }
    const response = await fetch(`/api/diagrams/${diagramId}/versions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        snapshot: parsed.data,
        changeSummary: "Saved from canvas"
      })
    });
    setStatus(response.ok ? "Saved" : "Save failed");
  }

  async function exportJson() {
    const response = await fetch("/api/exports/json", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ diagramId })
    });
    if (!response.ok) {
      setStatus("Export failed");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${diagramName.replaceAll(/[^a-zA-Z0-9_-]/g, "_")}.archlab.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus("Exported JSON");
  }

  async function importJson(file: File) {
    if (!projectId) return;
    const text = await file.text();
    const snapshot = JSON.parse(text) as unknown;
    const validateResponse = await fetch("/api/imports/validate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(snapshot)
    });
    if (!validateResponse.ok) {
      setStatus("Import validation failed");
      return;
    }
    const importResponse = await fetch("/api/imports", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId, snapshot })
    });
    if (!importResponse.ok) {
      setStatus("Import failed");
      return;
    }
    const payload = (await importResponse.json()) as { diagram: { id: string } };
    window.location.href = `/diagrams/${payload.diagram.id}`;
  }

  return (
    <div className="editor-layout">
      <aside className="palette">
        <p className="panel-title">Components</p>
        <div className="palette-group">
          {COMPONENT_SPECS.map((spec) => (
            <button
              className="palette-button"
              key={spec.type}
              type="button"
              onClick={() => addComponent(spec.type)}
              title={spec.description}
            >
              <span>{spec.label}</span>
              <Plus size={15} />
            </button>
          ))}
        </div>
      </aside>

      <section className="canvas-wrap">
        <div className="editor-toolbar">
          <button className="button secondary" type="button" onClick={undo} disabled={history.length === 0}>
            <Undo2 size={16} />
          </button>
          <button className="button secondary" type="button" onClick={redo} disabled={future.length === 0}>
            <Redo2 size={16} />
          </button>
          <button className="button secondary" type="button" onClick={deleteSelectedNode} disabled={!selectedNode}>
            <Trash2 size={16} />
          </button>
          <button className="button" type="button" onClick={() => void saveDiagram()}>
            <Save size={16} />
            Save
          </button>
          <button className="button secondary" type="button" onClick={() => void exportJson()}>
            <Download size={16} />
          </button>
          <button className="button secondary" type="button" onClick={() => fileInputRef.current?.click()}>
            <Import size={16} />
          </button>
          <span className="status-text">{status}</span>
          <input
            accept="application/json"
            hidden
            ref={fileInputRef}
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importJson(file);
            }}
          />
        </div>
        <ReactFlow
          edges={edges}
          fitView
          nodeTypes={nodeTypes}
          nodes={nodes}
          onConnect={onConnect}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          onNodeDragStart={remember}
          onNodesChange={onNodesChange}
          onPaneClick={() => setSelectedNodeId(null)}
        >
          <Background />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </section>

      <aside className="inspector">
        <p className="panel-title">Diagram</p>
        <div className="field">
          <label htmlFor="diagram-name">Name</label>
          <input
            id="diagram-name"
            value={diagramName}
            onChange={(event) => setDiagramName(event.target.value)}
          />
        </div>

        <p className="panel-title">Inspector</p>
        {!selectedNode ? (
          <p className="empty-state">Select a node to edit capacity, latency, instances, and health.</p>
        ) : (
          <>
            <div className="field">
              <label htmlFor="node-label">Label</label>
              <input
                id="node-label"
                value={selectedNode.data.label}
                onChange={(event) => updateSelectedNode({ label: event.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="node-type">Type</label>
              <input id="node-type" readOnly value={selectedNode.data.type} />
            </div>
            <div className="field">
              <label htmlFor="node-instances">Instances</label>
              <input
                id="node-instances"
                min={1}
                type="number"
                value={selectedNode.data.instances}
                onChange={(event) =>
                  updateSelectedNode({ instances: Math.max(1, Number(event.target.value) || 1) })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="node-capacity">Capacity RPS</label>
              <input
                id="node-capacity"
                min={0}
                type="number"
                value={Number(selectedNode.data.config.capacityRps ?? 0)}
                onChange={(event) =>
                  updateSelectedNode({
                    config: { capacityRps: Math.max(0, Number(event.target.value) || 0) }
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="node-latency">Service Time ms</label>
              <input
                id="node-latency"
                min={0}
                type="number"
                value={Number(selectedNode.data.config.serviceTimeMs ?? 0)}
                onChange={(event) =>
                  updateSelectedNode({
                    config: { serviceTimeMs: Math.max(0, Number(event.target.value) || 0) }
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="node-timeout">Timeout ms</label>
              <input
                id="node-timeout"
                min={1}
                type="number"
                value={Number(selectedNode.data.config.timeoutMs ?? 200)}
                onChange={(event) =>
                  updateSelectedNode({
                    config: { timeoutMs: Math.max(1, Number(event.target.value) || 1) }
                  })
                }
              />
            </div>
            <div className="field">
              <label htmlFor="node-health">Health</label>
              <select
                id="node-health"
                value={selectedNode.data.health}
                onChange={(event) =>
                  updateSelectedNode({
                    health: event.target.value as DiagramNode["health"]
                  })
                }
              >
                <option value="up">up</option>
                <option value="degraded">degraded</option>
                <option value="down">down</option>
              </select>
            </div>
          </>
        )}

        {topologyFindings.length > 0 ? (
          <div className="warning-box">
            <strong>Topology checks</strong>
            <ul>
              {topologyFindings.slice(0, 8).map((finding) => (
                <li key={finding.id}>{finding.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

