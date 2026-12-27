
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user } = useAuth();

  const [installationCount, setInstallationCount] = useState(0);
  const [importCount, setImportCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [installations, imports] = await Promise.all([
          api.getInstallations(),
          api.getImports(0, 100),
        ]);

        if (!active) return;

        setInstallationCount(installations.total_count);
        setImportCount(imports.total);
        setCompletedCount(
          imports.imports.filter((item) => item.status === "completed").length
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load dashboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  const stats = [
    {
      label: "GitHub installations",
      value: installationCount,
      description: "Connected GitHub accounts",
      icon: "⌘",
    },
    {
      label: "Repository imports",
      value: importCount,
      description: "Total imported repositories",
      icon: "⇩",
    },
    {
      label: "Completed imports",
      value: completedCount,
      description: "Successfully indexed",
      icon: "✓",
    },
  ];

  return (
    <div className="space-y-8">
      <section>
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-400">
          OVERVIEW
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Welcome back, {user?.name || user?.github_login}
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Manage your codebases, repository imports, and code intelligence
          workspace.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-slate-800 bg-[#111827] p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-400">{stat.label}</p>
              <span className="text-xl text-blue-400">{stat.icon}</span>
            </div>
            <p className="mt-5 text-3xl font-semibold text-white">
              {loading ? "—" : stat.value}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {stat.description}
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-7">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold tracking-widest text-blue-400">
                GET STARTED
              </p>
              <h3 className="mt-3 text-xl font-semibold text-white">
                Connect your codebase
              </h3>
            </div>
            <span className="text-3xl text-slate-600">⌘</span>
          </div>

          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-400">
            Connect your GitHub App installation, synchronize repositories,
            and import a codebase into your local analysis workspace.
          </p>

          <Link
            to="/github"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-500"
          >
            Manage GitHub repositories <span>→</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-7">
          <p className="text-xs font-semibold tracking-widest text-slate-500">
            WORKFLOW
          </p>

          <div className="mt-5 space-y-5">
            {[
              ["01", "Connect GitHub", "Authorize your GitHub App."],
              ["02", "Synchronize", "Fetch accessible repositories."],
              ["03", "Import", "Extract and index repository files."],
            ].map(([number, title, description]) => (
              <div key={number} className="flex gap-4">
                <span className="text-sm font-semibold text-blue-400">
                  {number}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
