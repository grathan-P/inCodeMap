import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  api,
  startGithubAppInstallation,
  type GitHubInstallation,
  type Repository,
} from "../lib/api";

type RetentionPolicy = "keep_until_deleted" | "delete_after_analysis";

export default function GitHub() {
  const location = useLocation();
  const navigate = useNavigate();

  const [installations, setInstallations] = useState<GitHubInstallation[]>([]);
  const [selectedInstallation, setSelectedInstallation] = useState<
    number | null
  >(null);

  const [liveRepositories, setLiveRepositories] = useState<Repository[]>([]);
  const [savedRepositories, setSavedRepositories] = useState<Repository[]>([]);

  const [retention, setRetention] =
    useState<RetentionPolicy>("keep_until_deleted");
  const [search, setSearch] = useState("");
  const [branches, setBranches] = useState<Record<number, string>>({});

  const [loading, setLoading] = useState(true);
  const [repositoriesLoading, setRepositoriesLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState(
    (location.state as { notice?: string } | null)?.notice || ""
  );

  const loadInstallations = useCallback(async () => {
    const result = await api.getInstallations();
    setInstallations(result.installations);

    setSelectedInstallation((current) => {
      if (
        current &&
        result.installations.some((item) => item.installation_id === current)
      ) {
        return current;
      }
      return result.installations[0]?.installation_id ?? null;
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const result = await api.getInstallations();
        if (!active) return;

        setInstallations(result.installations);
        setSelectedInstallation(
          result.installations[0]?.installation_id ?? null
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load installations."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function fetchRepositories() {
      if (selectedInstallation === null) {
        setLiveRepositories([]);
        setSavedRepositories([]);
        return;
      }

      setRepositoriesLoading(true);
      setError("");

      try {
        const [live, saved] = await Promise.all([
          api.getLiveRepositories(selectedInstallation),
          api.getSavedRepositories(selectedInstallation, 0, 100),
        ]);

        if (!active) return;

        setLiveRepositories(live.repositories);
        setSavedRepositories(saved.repositories);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load repositories."
          );
        }
      } finally {
        if (active) setRepositoriesLoading(false);
      }
    }

    void fetchRepositories();

    return () => {
      active = false;
    };
  }, [selectedInstallation]);

  const handleSync = async () => {
    if (!selectedInstallation) return;

    setSyncing(true);
    setError("");
    setNotice("");

    try {
      await api.syncRepositories(selectedInstallation);

      const saved = await api.getSavedRepositories(
        selectedInstallation,
        0,
        100
      );

      setSavedRepositories(saved.repositories);
      setNotice(
        `Synchronization completed. ${saved.total} repositories saved.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Synchronization failed.");
    } finally {
      setSyncing(false);
    }
  };

  const handleImport = async (repository: Repository) => {
    if (!selectedInstallation) return;

    const branch =
      branches[repository.id]?.trim() || repository.default_branch;

    if (!branch) {
      setError("A branch name is required.");
      return;
    }

    setImportingId(repository.id);
    setError("");
    setNotice("");

    try {
      const result = await api.importRepository(
        selectedInstallation,
        repository.id,
        branch,
        retention
      );

      setNotice(
        `Imported ${result.repository} successfully. ${result.file_count} files indexed.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Repository import failed."
      );
    } finally {
      setImportingId(null);
    }
  };

  const filteredSaved = savedRepositories.filter((repo) =>
    repo.full_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d1320] shadow-2xl shadow-black/60">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-white">
            GitHub Repository Manager
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={startGithubAppInstallation}
              className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            >
              + Install New App
            </button>
            <button
              onClick={() => navigate("/dashboard")}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {error && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              {notice}
            </div>
          )}

          {/* Connected Installations */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Connected Installations
              </h3>
              <button
                onClick={() => {
                  setLoading(true);
                  setError("");
                  void loadInstallations()
                    .catch((err) =>
                      setError(
                        err instanceof Error ? err.message : "Refresh failed."
                      )
                    )
                    .finally(() => setLoading(false));
                }}
                className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-800"
              >
                ↻ Refresh
              </button>
            </div>

            {loading ? (
              <p className="text-xs text-slate-500">Loading installations...</p>
            ) : installations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 p-6 text-center">
                <p className="text-sm font-medium text-white">
                  No GitHub installation found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Click &ldquo;+ Install New App&rdquo; to connect your account.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {installations.map((installation) => (
                  <button
                    key={installation.installation_id}
                    onClick={() =>
                      setSelectedInstallation(installation.installation_id)
                    }
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selectedInstallation === installation.installation_id
                        ? "border-blue-500/60 bg-blue-500/10"
                        : "border-slate-800 bg-[#111827] hover:border-slate-600"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">
                        @{installation.account_login}
                      </span>
                      <span
                        className={`text-[10px] font-medium ${
                          installation.is_suspended
                            ? "text-red-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {installation.is_suspended ? "Suspended" : "Active"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {installation.account_type} · ID{" "}
                      {installation.installation_id}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Repository Access & Synchronize */}
          {selectedInstallation !== null && (
            <>
              <section className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#111827] p-4 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-semibold text-white">
                    Repository Access &amp; Synchronize
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {repositoriesLoading
                      ? "Fetching repositories..."
                      : `${liveRepositories.length} live repositories found · ${savedRepositories.length} synchronized`}
                  </p>
                </div>

                <button
                  onClick={() => void handleSync()}
                  disabled={syncing || repositoriesLoading}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {syncing ? "Synchronizing..." : "↻ Synchronize Repositories"}
                </button>
              </section>

              {/* Search & Retention */}
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search synchronized repositories..."
                  className="w-full rounded-lg border border-slate-700 bg-[#090d16] px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none focus:border-blue-500"
                />

                <select
                  value={retention}
                  onChange={(event) =>
                    setRetention(event.target.value as RetentionPolicy)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#090d16] px-3.5 py-2 text-xs text-slate-200 outline-none focus:border-blue-500"
                >
                  <option value="keep_until_deleted">
                    Workspace Retention: Keep until manually deleted
                  </option>
                  <option value="delete_after_analysis">
                    Workspace Retention: Delete after analysis
                  </option>
                </select>
              </div>

              {/* Synchronized Repositories List */}
              <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#111827]">
                {filteredSaved.length === 0 ? (
                  <p className="p-8 text-center text-xs text-slate-500">
                    {savedRepositories.length === 0
                      ? "No synchronized repositories yet. Click Synchronize Repositories above."
                      : "No repositories match your search."}
                  </p>
                ) : (
                  filteredSaved.map((repository) => (
                    <div
                      key={repository.id}
                      className="flex flex-col justify-between gap-3 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-white">
                          {repository.full_name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {repository.language || "Unknown"} ·{" "}
                          {repository.private ? "Private" : "Public"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          value={
                            branches[repository.id] ??
                            repository.default_branch
                          }
                          onChange={(event) =>
                            setBranches((current) => ({
                              ...current,
                              [repository.id]: event.target.value,
                            }))
                          }
                          placeholder="Branch"
                          className="w-28 rounded-lg border border-slate-700 bg-[#090d16] px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                        />

                        <button
                          onClick={() => void handleImport(repository)}
                          disabled={importingId !== null}
                          className="whitespace-nowrap rounded-lg border border-slate-700 bg-[#0d1320] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-blue-500 hover:bg-blue-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {importingId === repository.id
                            ? "Importing..."
                            : "Import Repository"}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}