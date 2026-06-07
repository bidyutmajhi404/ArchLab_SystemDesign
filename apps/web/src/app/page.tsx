import { Dashboard } from "../components/Dashboard";

export default function HomePage() {
  return (
    <main className="app-shell">
      <div className="topbar">
        <div className="topbar-title">
          <strong>ArchLab</strong>
          <span>Architecture Builder</span>
        </div>
      </div>
      <Dashboard />
    </main>
  );
}

