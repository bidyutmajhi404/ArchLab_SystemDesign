import Link from "next/link";
import { ArchitectureEditor } from "../../../components/ArchitectureEditor";

export default async function DiagramPage({
  params
}: {
  params: Promise<{ diagramId: string }> | { diagramId: string };
}) {
  const { diagramId } = await params;

  return (
    <main className="app-shell">
      <div className="topbar">
        <div className="topbar-title">
          <Link href="/">
            <strong>ArchLab</strong>
          </Link>
          <span>Phase 1 Canvas and Persistence</span>
        </div>
      </div>
      <ArchitectureEditor diagramId={diagramId} />
    </main>
  );
}

