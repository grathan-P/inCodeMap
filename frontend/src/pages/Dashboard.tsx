import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  api,
  startGithubAppInstallation,
  type GitHubInstallation,
  type RepositoryImport,
} from "../lib/api";
import { useAuth } from "../context/AuthContext";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function statusBadge(status: string) {
  switch (status.toLowerCase()) {
    case "completed":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    case "failed":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    case "indexing":
    case "extracting":
    case "pending":
      return "bg-amber-500/10 text-amber-400 border-amber-500/20";
    default:
      return "bg-slate-500/10 text-slate-400 border-slate-500/20";
  }
}

export default function Dashboard() {
  const { user } = useAuth();

  const [installations, setInstallations] = useState<GitHubInstallation[]>([]);
  const [imports, setImports] = useState<RepositoryImport[]>([]);
  const [importTotal, setImportTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [installationsRes, importsRes] = await Promise.all([
          api.getInstallations(),
          api.getImports(0, 100),
        ]);

        if (!active) return;

        setInstallations(installationsRes.installations);
        setImports(importsRes.imports);
        setImportTotal(importsRes.total);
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

  const completedCount = imports.filter(
    (item) => item.status.toLowerCase() === "completed"
  ).length;
  const pendingCount = imports.filter((item) =>
    ["pending", "extracting", "indexing"].includes(item.status.toLowerCase())
  ).length;
  const totalBytes = imports.reduce(
    (sum, item) => sum + item.extracted_size_bytes,
    0
  );
  const totalFiles = imports.reduce((sum, item) => sum + item.file_count, 0);
  const recentImports = imports.slice(0, 8);
  const completionPct =
    importTotal > 0 ? Math.round((completedCount / importTotal) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Welcome back, {user?.name || user?.github_login}
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Manage your connected GitHub workspaces, repository imports, and
            code analysis.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={startGithubAppInstallation}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
          >
            Connect GitHub <span>→</span>
          </button>

          <Link
            to="/github"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#111827] px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
          >
            Open GitHub Manager
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-5">
          <div>
            <p className="text-sm font-medium text-slate-300">
              GitHub Installations
            </p>
            <p className="mt-3 text-3xl font-semibold text-white">
              {loading ? "—" : `${installations.length} Account${installations.length === 1 ? "" : "s"}`}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {installations[0] ? (
                <>
                  <span className="text-xs text-slate-400">
                    @{installations[0].account_login}
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      installations[0].is_suspended
                        ? "border-red-500/20 bg-red-500/10 text-red-400"
                        : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                    }`}
                  >
                    {installations[0].is_suspended ? "Suspended" : "Active"}
                  </span>
                </>
              ) : (
                <span className="text-xs text-slate-500">
                  No accounts connected
                </span>
              )}
            </div>
          </div>

          <Link
            to="/github"
            className="mt-5 inline-flex w-full items-center justify-center rounded-lg border border-slate-700 bg-[#0d1320] py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            Manage
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-5">
          <div>
            <p className="text-sm font-medium text-slate-300">
              Repository Imports
            </p>
            <p className="mt-3 text-3xl font-semibold text-white">
              {loading ? "—" : `${importTotal} Total`}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              {loading
                ? "Loading..."
                : `${completedCount} Completed, ${pendingCount} Pending`}
            </p>
          </div>

          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-blue-500 transition-all"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111827] p-5">
          <div>
            <p className="text-sm font-medium text-slate-300">
              Indexed Code Size
            </p>
            <p className="mt-3 text-3xl font-semibold text-white">
              {loading ? "—" : `${formatBytes(totalBytes)} · ${totalFiles} Files`}
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Across {completedCount} completed import
              {completedCount === 1 ? "" : "s"}
            </p>
          </div>

          <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: totalFiles > 0 ? "100%" : "0%" }}
            />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-800 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-semibold text-white">
              Recent Repository Imports
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest extraction and indexing operations across your workspace.
            </p>
          </div>

          <Link
            to="/imports"
            className="text-xs font-medium text-blue-400 transition hover:text-blue-300"
          >
            View all imports →
          </Link>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Loading imports...
          </p>
        ) : recentImports.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-medium text-white">No imports yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Open the GitHub Manager to synchronize and import a repository.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">Import</th>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Files</th>
                  <th className="px-6 py-3">Size</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Retention</th>
                  <th className="px-6 py-3 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {recentImports.map((item) => (
                  <tr
                    key={item.import_id}
                    className="transition hover:bg-slate-800/30"
                  >
                    <td className="whitespace-nowrap px-6 py-3.5 font-medium text-white">
                      Import #{item.import_id}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 font-mono text-xs text-slate-400">
                      {item.branch}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-300">
                      {item.file_count} files
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-slate-300">
                      {formatBytes(item.extracted_size_bytes)}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase ${statusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-xs text-slate-400">
                      {item.retention_policy === "keep_until_deleted"
                        ? "Keep until deleted"
                        : "Delete after analysis"}
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}