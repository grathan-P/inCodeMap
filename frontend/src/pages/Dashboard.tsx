import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  api,
  startGithubAppInstallation,
  type GitHubInstallation,
  type RepositoryImport,
} from "../lib/api";
import { useAuth } from "../context/AuthContext";

import waveIcon from "../assets/wave.png";
import githubIcon from "../assets/github.png";
import folderIcon from "../assets/folder.png";
import githubIcon2 from "../assets/github2.png";
import layersIcon from "../assets/layers.png";
import databaseIcon from "../assets/database.png";
import sparklesIcon from "../assets/sparkles.png";
// import codeIcon from "../assets/code.png";
// import branchIcon from "../assets/branch.png";
// import alertIcon from "../assets/alert.png";
import syncIcon from "../assets/sync.png";
//import checkCircleIcon from "../assets/check-circle.png";
//import infoIcon from "../assets/info.png";
import githubIcon3 from "../assets/github3.png";
import disconnectIcon from "../assets/disconnect.png";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

export default function Dashboard() {
  const { user } = useAuth();

  const [installations, setInstallations] = useState<GitHubInstallation[]>([]);
  const [imports, setImports] = useState<RepositoryImport[]>([]);
  const [importTotal, setImportTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState("");
  const [error, setError] = useState("");
  const [disconnectingId, setDisconnectingId] = useState<number | null>(null);

  const handleDisconnect = async (installation: GitHubInstallation) => {
  const confirmed = window.confirm(
    `Disconnect @${installation.account_login} from inCodeMap?\n\n` +
      "This removes the local GitHub connection. " +
      "It does NOT uninstall the GitHub App from GitHub. " +
      "Existing imported workspaces will be preserved."
  );

  if (!confirmed) return;

  setDisconnectingId(installation.installation_id);
  setError("");
  setSyncMessage("");

  try {
    await api.disconnectInstallation(installation.installation_id);

    setInstallations((prev) =>
      prev.filter((item) => item.installation_id !== installation.installation_id)
    );
    setSyncMessage(`@${installation.account_login} disconnected.`);
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to disconnect GitHub installation."
    );
  } finally {
    setDisconnectingId(null);
  }
};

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

  const handleSyncAll = async () => {
    const activeInstallation = installations[0];
    if (!activeInstallation) return;

    setSyncing(true);
    setError("");
    setSyncMessage("");

    try {
      const result = await api.syncRepositories(
        activeInstallation.installation_id
      );
      setSyncMessage(
        `Repositories are up to date! (${result.total_count} synced)`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to synchronize repositories."
      );
    } finally {
      setSyncing(false);
    }
  };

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
  const recentImports = imports.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-6">
          
          <img src={waveIcon} alt="" className="h-15 w-15 object-contain" />
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Welcome back, {user?.name || user?.github_login}!
            </h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Explore your GitHub repositories, manage imports, and unlock
              powerful insights.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={startGithubAppInstallation}
            className="inline-flex items-center gap-0 rounded-xl bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <img src={githubIcon} alt="" className="h-6 w-9 invert" />
            <span className="">Connect GitHub App</span>
          </button>

          <Link
            to="/github"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            
            <img src={folderIcon} alt="" className="h-8 w-10" />
            <span>Open GitHub Manager</span>
          </Link>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {syncMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {syncMessage}
        </div>
      )}

      {/* 3 Stat Cards with subtle wave accent */}
      <section className="grid gap-4 md:grid-cols-3">
        {/* Card 1: GitHub Installations */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="relative z-10 flex items-center gap-4">
              {/* ICON PLACEHOLDER: GitHub icon */}
              <img src={githubIcon2} alt="" className="h-15 w-15" />
            <div>
              <p className="text-xs font-semibold text-slate-600">
                GitHub Installations
              </p>
              <div className="mt-1  items-center gap-2">
                <p className="text-2xl font-bold text-slate-900">
                  {loading
                    ? "—"
                    : `${installations.length} Account${
                        installations.length === 1 ? "" : "s"
                      }`}
                </p>
                {!loading && installations.length > 0 && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Active
                  </span>
                )}
              </div>
            </div>
          </div>
          <svg
            viewBox="0 0 300 60"
            className="pointer-events-none absolute right-0 bottom-0 h-14 w-44 text-blue-100/80"
            preserveAspectRatio="none"
          >
            <path
              d="M0,45 Q75,10 150,35 T300,15 L300,60 L0,60 Z"
              fill="currentColor"
            />
          </svg>
        </div>

        {/* Card 2: Repository Imports */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="relative z-10 flex items-center gap-4">
            {/* <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-purple-50 text-2xl text-purple-600"> */}
              <img src={layersIcon} alt="" className="h-15 w-15" />
            {/* </div> */}
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Repository Imports
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {loading ? "—" : `${importTotal} Total`}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {loading
                  ? "Loading..."
                  : `${completedCount} Completed · ${pendingCount} Pending`}
              </p>
            </div>
          </div>
          <svg
            viewBox="0 0 300 60"
            className="pointer-events-none absolute right-0 bottom-0 h-14 w-44 text-purple-100/80"
            preserveAspectRatio="none"
          >
            <path
              d="M0,50 Q80,5 160,35 T300,10 L300,60 L0,60 Z"
              fill="currentColor"
            />
          </svg>
        </div>

        {/* Card 3: Indexed Code Size */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="relative z-10 flex items-center gap-4">
            {/* <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-2xl text-emerald-600"> */}
              {/* ICON PLACEHOLDER: Database icon */}
              <img src={databaseIcon} alt="" className="h-15 w-15" />
            {/* </div> */}
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Indexed Code Size
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {loading
                  ? "—"
                  : `${formatBytes(totalBytes)} · ${totalFiles} Files`}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Across {completedCount} import{completedCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          <svg
            viewBox="0 0 300 60"
            className="pointer-events-none absolute right-0 bottom-0 h-14 w-44 text-emerald-100/80"
            preserveAspectRatio="none"
          >
            <path
              d="M0,48 Q90,8 180,32 T300,12 L300,60 L0,60 Z"
              fill="currentColor"
            />
          </svg>
        </div>
      </section>

      {/* Dark Navy Recent Repository Imports Showcase */}
      <section className="rounded-2xl border border-black bg-white p-6 text-white shadow-xl">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img src={sparklesIcon} alt="" className="h-20 w-20" />
            <div>
              <h3 className="text-base font-bold text-black">
                Recent Repository Imports
              </h3>
              <p className="text-xs text-slate-500">
                Your latest imports at a glance
              </p>
            </div>
          </div>

          <Link
            to="/imports"
            className="inline-flex items-center justify-center rounded-xl border border-black/25 bg-white/10 px-4 py-2 text-xs font-semibold text-black transition hover:bg-[#D3D3D3]"
          >
            View All Imports →
          </Link>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-300">
            Loading recent imports...
          </p>
        ) : recentImports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/20 py-10 text-center">
            <p className="text-sm font-semibold text-white">No imports yet</p>
            <p className="mt-1 text-xs text-slate-300">
              Open the GitHub Manager to synchronize and import a repository.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {recentImports.map((item) => {
              const status = item.status.toLowerCase();
              const isCompleted = status === "completed";
              const isFailed = status === "failed";

              return (
                <div
                  key={item.import_id}
                  
                  className="rounded-2xl bg-[#F1F5F9] p-4 text-slate-900 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                        isFailed
                          ? "bg-red-50 text-red-600"
                          : isCompleted
                            ? "bg-blue-50 text-blue-600"
                            : "bg-purple-50 text-purple-600"
                      }`}
                    >
                      {/* ICON PLACEHOLDER: Code / Branch / Alert icon */}
                      {isFailed ? "▲" : "</>"}
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        Import #{item.import_id}
                      </p>
                      <span
                        className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                          isFailed
                            ? "bg-red-50 text-red-600"
                            : isCompleted
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {isFailed ? "✕" : isCompleted ? "✓" : "•"} {item.status}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-500">
                    <span>{item.file_count} files</span>
                    <span>{formatBytes(item.extracted_size_bytes)}</span>
                    <span>
                      {new Date(item.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Repository Access & Synchronize Panel */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <img src={syncIcon} alt="" className="h-8 w-8" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                GitHub App/s
              </h3>
              <p className="text-xs text-slate-500">
                {installations.length} connected installation
                {installations.length === 1 ? "" : "s"} linked to your account
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleSyncAll()}
            disabled={syncing || installations.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <span>↻</span>
            {syncing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Replaced from here down to </section> */}
        <div className="grid divide-y divide-slate-100 md:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {installations.slice(0, 3).map((installation) => (
            <div
              key={installation.installation_id}
              className="group relative flex items-center gap-3 px-5 py-4 pr-10 transition hover:bg-slate-50"
            >
              {/* Delete / Disconnect Icon in Top-Right Corner */}
              <button
                type="button"
                onClick={() => void handleDisconnect(installation)}
                disabled={disconnectingId !== null}
                title={`Disconnect @${installation.account_login}`}
                aria-label={`Disconnect @${installation.account_login}`}
                className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {/* ICON PLACEHOLDER: Replace with your delete/trash icon from src/assets/ */}
                <img src={disconnectIcon} alt="" className="h-6 w-7" />
                
              </button>

              {/* ICON PLACEHOLDER: GitHub icon */}
              <img src={githubIcon3} alt="" className="h-8 w-8 shrink-0 invert" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-xs font-bold text-slate-900">
                    @{installation.account_login}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      installation.is_suspended
                        ? "bg-red-50 text-red-600"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {installation.is_suspended ? "Suspended" : "Active"}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  ID: {installation.installation_id}
                </p>
              </div>
            </div>
          ))}
          
        </div>
      </section>
    </div>
  );
}