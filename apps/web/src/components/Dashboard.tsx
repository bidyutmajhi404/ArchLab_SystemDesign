"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FilePlus2, FolderPlus, RefreshCcw } from "lucide-react";
import type { Diagram, DiagramVersion, Project } from "@archlab/schemas";

interface ProjectWithDiagrams {
  project: Project;
  diagrams: Array<Diagram & { currentVersion?: DiagramVersion | null }>;
}

export function Dashboard() {
  const [projects, setProjects] = useState<ProjectWithDiagrams[]>([]);
  const [status, setStatus] = useState("Loading projects...");

  async function loadProjects() {
    setStatus("Loading projects...");
    const response = await fetch("/api/projects", { cache: "no-store" });
    const payload = (await response.json()) as { projects: ProjectWithDiagrams[] };
    setProjects(payload.projects);
    setStatus(`${payload.projects.length} project${payload.projects.length === 1 ? "" : "s"}`);
  }

  useEffect(() => {
    void loadProjects();
  }, []);

  async function createProject() {
    const name = window.prompt("Project name", "New Project");
    if (!name) return;
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name })
    });
    if (!response.ok) {
      setStatus("Could not create project.");
      return;
    }
    await loadProjects();
  }

  async function createDiagram(projectId: string) {
    const name = window.prompt("Diagram name", "New Architecture");
    if (!name) return;
    const response = await fetch("/api/diagrams", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId, name })
    });
    if (!response.ok) {
      setStatus("Could not create diagram.");
      return;
    }
    const payload = (await response.json()) as { diagram: Diagram };
    window.location.href = `/diagrams/${payload.diagram.id}`;
  }

  return (
    <section className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Projects</h1>
          <p>{status}</p>
        </div>
        <div className="button-row">
          <button className="button secondary" type="button" onClick={() => void loadProjects()}>
            <RefreshCcw size={16} />
            Refresh
          </button>
          <button className="button" type="button" onClick={() => void createProject()}>
            <FolderPlus size={16} />
            New Project
          </button>
        </div>
      </div>

      <div className="grid-list">
        {projects.map(({ project, diagrams }) => (
          <article className="project-row" key={project.id}>
            <div className="project-row-header">
              <div>
                <h2>{project.name}</h2>
              </div>
              <button className="button secondary" type="button" onClick={() => void createDiagram(project.id)}>
                <FilePlus2 size={16} />
                New Diagram
              </button>
            </div>

            {diagrams.length === 0 ? (
              <p className="empty-state">No diagrams yet.</p>
            ) : (
              <div className="diagram-list">
                {diagrams.map((diagram) => (
                  <Link className="diagram-link" href={`/diagrams/${diagram.id}`} key={diagram.id}>
                    <strong>{diagram.name}</strong>
                    <span>
                      Version {diagram.currentVersion?.versionNumber ?? 0} · Updated{" "}
                      {new Date(diagram.updatedAt).toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

