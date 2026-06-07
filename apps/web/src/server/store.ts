import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Diagram, DiagramSnapshot, DiagramVersion, Project } from "@archlab/schemas";
import { DiagramSnapshotSchema, makeEmptySnapshot } from "@archlab/schemas";

export interface AuditEvent {
  id: string;
  eventType: string;
  actorUserId: string;
  targetType: string;
  targetId: string;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface StoreData {
  projects: Project[];
  diagrams: Diagram[];
  diagramVersions: DiagramVersion[];
  auditEvents: AuditEvent[];
}

export interface ProjectWithDiagrams {
  project: Project;
  diagrams: Array<Diagram & { currentVersion?: DiagramVersion | null }>;
}

const dataFile =
  process.env.ARCHLAB_DATA_FILE ||
  path.join(/*turbopackIgnore: true*/ process.cwd(), "data", "archlab-store.json");

function now() {
  return new Date().toISOString();
}

function createSeedData(): StoreData {
  const createdAt = now();
  const projectId = "proj_demo";
  const diagramId = "dgm_demo";
  const versionId = "ver_demo_1";
  const ownerUserId = "demo-user";
  const snapshot: DiagramSnapshot = {
    ...makeEmptySnapshot("Starter Architecture"),
    diagram: {
      ...makeEmptySnapshot("Starter Architecture").diagram,
      id: diagramId
    },
    nodes: [
      {
        id: "client-1",
        type: "Client",
        label: "Client",
        position: { x: 80, y: 180 },
        instances: 1,
        health: "up",
        config: {}
      },
      {
        id: "lb-1",
        type: "Load Balancer",
        label: "Load Balancer",
        position: { x: 300, y: 180 },
        instances: 1,
        health: "up",
        config: { serviceTimeMs: 1, timeoutMs: 200, capacityRps: 100000, stateful: false }
      },
      {
        id: "api-1",
        type: "Service",
        label: "API Service",
        position: { x: 520, y: 180 },
        instances: 3,
        health: "up",
        config: { serviceTimeMs: 25, timeoutMs: 200, capacityRps: 2500, stateful: false }
      },
      {
        id: "db-1",
        type: "Database",
        label: "Database",
        position: { x: 740, y: 180 },
        instances: 1,
        health: "up",
        config: { serviceTimeMs: 15, timeoutMs: 200, capacityRps: 10000, stateful: true }
      }
    ],
    edges: [
      {
        id: "edge-client-lb",
        from: "client-1",
        to: "lb-1",
        protocol: "http",
        mode: "sync",
        config: { networkLatencyMs: 1 }
      },
      {
        id: "edge-lb-api",
        from: "lb-1",
        to: "api-1",
        protocol: "http",
        mode: "sync",
        config: { networkLatencyMs: 1 }
      },
      {
        id: "edge-api-db",
        from: "api-1",
        to: "db-1",
        protocol: "http",
        mode: "sync",
        config: { networkLatencyMs: 2 }
      }
    ]
  };

  return {
    projects: [
      {
        id: projectId,
        ownerUserId,
        name: "Demo Project",
        visibility: "private",
        createdAt,
        updatedAt: createdAt
      }
    ],
    diagrams: [
      {
        id: diagramId,
        projectId,
        name: "Starter Architecture",
        currentVersionId: versionId,
        createdBy: ownerUserId,
        createdAt,
        updatedAt: createdAt,
        deletedAt: null
      }
    ],
    diagramVersions: [
      {
        id: versionId,
        diagramId,
        versionNumber: 1,
        schemaVersion: "1.0",
        snapshot,
        createdBy: ownerUserId,
        createdAt,
        changeSummary: "Seed diagram"
      }
    ],
    auditEvents: []
  };
}

async function ensureStoreFile() {
  await mkdir(path.dirname(dataFile), { recursive: true });
  try {
    await readFile(dataFile, "utf8");
  } catch {
    await writeStore(createSeedData());
  }
}

export async function readStore(): Promise<StoreData> {
  await ensureStoreFile();
  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw) as StoreData;
}

export async function writeStore(data: StoreData): Promise<void> {
  await mkdir(path.dirname(dataFile), { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

async function mutateStore<T>(mutator: (data: StoreData) => T): Promise<T> {
  const data = await readStore();
  const result = mutator(data);
  await writeStore(data);
  return result;
}

export async function listProjectsForUser(userId: string): Promise<ProjectWithDiagrams[]> {
  const data = await readStore();
  const versionsById = new Map(data.diagramVersions.map((version) => [version.id, version]));
  return data.projects
    .filter((project) => project.ownerUserId === userId)
    .map((project) => ({
      project,
      diagrams: data.diagrams
        .filter((diagram) => diagram.projectId === project.id && !diagram.deletedAt)
        .map((diagram) => ({
          ...diagram,
          currentVersion: diagram.currentVersionId
            ? versionsById.get(diagram.currentVersionId) ?? null
            : null
        }))
    }));
}

export async function createProject(userId: string, name: string): Promise<Project> {
  return mutateStore((data) => {
    const timestamp = now();
    const project: Project = {
      id: `proj_${randomUUID()}`,
      ownerUserId: userId,
      name,
      visibility: "private",
      createdAt: timestamp,
      updatedAt: timestamp
    };
    data.projects.push(project);
    data.auditEvents.push({
      id: `audit_${randomUUID()}`,
      eventType: "project_created",
      actorUserId: userId,
      targetType: "project",
      targetId: project.id,
      createdAt: timestamp
    });
    return project;
  });
}

export async function getProject(projectId: string): Promise<Project | null> {
  const data = await readStore();
  return data.projects.find((project) => project.id === projectId) ?? null;
}

export async function updateProject(projectId: string, name: string): Promise<Project | null> {
  return mutateStore((data) => {
    const project = data.projects.find((candidate) => candidate.id === projectId);
    if (!project) return null;
    project.name = name;
    project.updatedAt = now();
    return project;
  });
}

export async function deleteProject(projectId: string, actorUserId: string): Promise<boolean> {
  return mutateStore((data) => {
    const projectIndex = data.projects.findIndex((project) => project.id === projectId);
    if (projectIndex < 0) return false;
    const timestamp = now();
    data.projects.splice(projectIndex, 1);
    for (const diagram of data.diagrams) {
      if (diagram.projectId === projectId) {
        diagram.deletedAt = timestamp;
      }
    }
    data.auditEvents.push({
      id: `audit_${randomUUID()}`,
      eventType: "project_deleted",
      actorUserId,
      targetType: "project",
      targetId: projectId,
      createdAt: timestamp
    });
    return true;
  });
}

export async function createDiagram(
  userId: string,
  projectId: string,
  name: string,
  snapshotInput?: DiagramSnapshot
): Promise<{ diagram: Diagram; version: DiagramVersion }> {
  return mutateStore((data) => {
    const timestamp = now();
    const diagramId = `dgm_${randomUUID()}`;
    const versionId = `ver_${randomUUID()}`;
    const parsedSnapshot = DiagramSnapshotSchema.parse(
      snapshotInput ?? makeEmptySnapshot(name)
    );
    const snapshot: DiagramSnapshot = {
      ...parsedSnapshot,
      diagram: {
        ...parsedSnapshot.diagram,
        id: diagramId,
        name
      }
    };
    const diagram: Diagram = {
      id: diagramId,
      projectId,
      name,
      currentVersionId: versionId,
      createdBy: userId,
      createdAt: timestamp,
      updatedAt: timestamp,
      deletedAt: null
    };
    const version: DiagramVersion = {
      id: versionId,
      diagramId,
      versionNumber: 1,
      schemaVersion: "1.0",
      snapshot,
      createdBy: userId,
      createdAt: timestamp,
      changeSummary: "Initial version"
    };
    data.diagrams.push(diagram);
    data.diagramVersions.push(version);
    data.auditEvents.push({
      id: `audit_${randomUUID()}`,
      eventType: snapshotInput ? "diagram_imported" : "diagram_created",
      actorUserId: userId,
      targetType: "diagram",
      targetId: diagram.id,
      createdAt: timestamp
    });
    return { diagram, version };
  });
}

export async function getDiagram(diagramId: string): Promise<Diagram | null> {
  const data = await readStore();
  return data.diagrams.find((diagram) => diagram.id === diagramId && !diagram.deletedAt) ?? null;
}

export async function getDiagramBundle(
  diagramId: string
): Promise<{ diagram: Diagram; project: Project; currentVersion: DiagramVersion | null } | null> {
  const data = await readStore();
  const diagram = data.diagrams.find((candidate) => candidate.id === diagramId && !candidate.deletedAt);
  if (!diagram) return null;
  const project = data.projects.find((candidate) => candidate.id === diagram.projectId);
  if (!project) return null;
  const currentVersion = diagram.currentVersionId
    ? data.diagramVersions.find((version) => version.id === diagram.currentVersionId) ?? null
    : null;
  return { diagram, project, currentVersion };
}

export async function saveDiagramVersion(
  userId: string,
  diagramId: string,
  snapshotInput: DiagramSnapshot,
  changeSummary?: string
): Promise<DiagramVersion | null> {
  return mutateStore((data) => {
    const diagram = data.diagrams.find((candidate) => candidate.id === diagramId && !candidate.deletedAt);
    if (!diagram) return null;
    const parsedSnapshot = DiagramSnapshotSchema.parse(snapshotInput);
    const timestamp = now();
    const latestVersionNumber = data.diagramVersions
      .filter((version) => version.diagramId === diagramId)
      .reduce((max, version) => Math.max(max, version.versionNumber), 0);
    const version: DiagramVersion = {
      id: `ver_${randomUUID()}`,
      diagramId,
      versionNumber: latestVersionNumber + 1,
      schemaVersion: "1.0",
      snapshot: {
        ...parsedSnapshot,
        diagram: {
          ...parsedSnapshot.diagram,
          id: diagramId
        }
      },
      createdBy: userId,
      createdAt: timestamp,
      changeSummary
    };
    diagram.name = parsedSnapshot.diagram.name;
    diagram.currentVersionId = version.id;
    diagram.updatedAt = timestamp;
    data.diagramVersions.push(version);
    data.auditEvents.push({
      id: `audit_${randomUUID()}`,
      eventType: "diagram_version_saved",
      actorUserId: userId,
      targetType: "diagram",
      targetId: diagramId,
      createdAt: timestamp,
      metadata: { versionNumber: version.versionNumber }
    });
    return version;
  });
}

export async function listDiagramVersions(diagramId: string): Promise<DiagramVersion[]> {
  const data = await readStore();
  return data.diagramVersions
    .filter((version) => version.diagramId === diagramId)
    .sort((a, b) => b.versionNumber - a.versionNumber);
}
