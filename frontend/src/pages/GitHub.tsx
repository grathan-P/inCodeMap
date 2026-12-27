
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  api,
  startGithubAppInstallation,
  type GitHubInstallation,
  type Repository,
} from "../lib/api";

type RetentionPolicy =
  | "keep_until_deleted"
  | "delete_after_analysis";

export default function GitHub() {
  const location = useLocation();

  const [installations, setInstallations] = useState<GitHubInstallation[]>([]);
  const [selectedInstallation, setSelectedInstallation] = useState<number | null>(null);

  const [liveRepositories, setLiveRepositories] = useState<Repository[]>([]);
  const [savedRepositories, setSavedRepositories] = useState<Repository[]>([]);

  const [retention, setRetention] = useState<RetentionPolicy>("keep_until_deleted");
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
      if (current && result.installations.some((item) => item.installation_id === current)) {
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
        setSelectedInstallation(result.installations[0]?.installation_id ?? null);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load installations."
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
            err instanceof Error ? err.message : "Unable to load repositories."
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
      setNotice(`Repository synchronization completed. ${saved.total} repositories are saved.`);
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
      setError(err instanceof Error ? err.message : "Repository import failed.");
    } finally {
      setImportingId(null);
    }
  };

  const savedIds = new Set(savedRepositories.map((repo) => repo.id));

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-blue-400">
            INTEGRATIONS
          </p>
          <h2 className="mt-3 text-3xl font-semibold text-white">
            GitHub repositories
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Connect installations and manage repositories for analysis.
          </p>
        </div>

        <button
          onClick={startGithubAppInstallation}
          className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-500"
        >
          + Install GitHub App
        </button>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          {notice}
        </div>
      )}

      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="font-semibold text-white">Connected installations</h3>
            <p className="mt-1 text-xs text-slate-500">
              {installations.length} installation(s) linked to your account
            </p>
          </div>

          <button
            onClick={() => {
              setLoading(true);
              setError("");
              void loadInstallations()
                .catch((err) => setError(err instanceof Error ? err.message : "Refresh failed."))
                .finally(() => setLoading(false));
            }}
            className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            Refresh installations
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading installations...</p>
        ) : installations.length === 0 ? (
          <div className="mt-6 rounded-xl border border-dashed border-slate-700 p-8 text-center">
            <p className="font-medium text-white">No GitHub installation found</p>
            <p className="mt-2 text-sm text-slate-500">
              Install the inCodeMap GitHub App to access your repositories.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {installations.map((installation) => (
              <button
                key={installation.installation_id}
                onClick={() => setSelectedInstallation(installation.installation_id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selectedInstallation === installation.installation_id
                    ? "border-blue-500/50 bg-blue-500/10"
                    : "border-slate-800 bg-[#0d1320] hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-white">
                    @{installation.account_login}
                  </span>
                  <span className="text-xs text-slate-500">
                    {installation.account_type}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Installation ID: {installation.installation_id}
                </p>
                <p className={`mt-2 text-xs ${installation.is_suspended ? "text-red-400" : "text-emerald-400"}`}>
                  {installation.is_suspended ? "Suspended" : "Active"}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {selectedInstallation !== null && (
        <>
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-xl font-semibold text-white">
                Repository access
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Browse live repositories and synchronize them into your workspace.
              </p>
            </div>

            <button
              onClick={handleSync}
              disabled={syncing || repositoriesLoading}
              className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-5 py-3 text-sm font-medium text-blue-300 transition hover:bg-blue-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {syncing ? "Synchronizing..." : "↻ Synchronize repositories"}
            </button>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <h3 className="font-semibold text-white">Live GitHub repositories</h3>
              <span className="text-xs text-slate-500">
                {liveRepositories.length} accessible repositories
              </span>
            </div>

            {repositoriesLoading ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Fetching repositories from GitHub...
              </p>
            ) : liveRepositories.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No repositories returned by GitHub.
              </p>
            ) : (
              <div className="mt-5 space-y-3">
                {liveRepositories.map((repository) => (
                  <div
                    key={repository.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#0d1320] p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={repository.html_url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-white hover:text-blue-400"
                        >
                          {repository.full_name}
                        </a>
                        <span className="rounded-full border border-slate-700 px-2 py-0.5 text-[10px] text-slate-400">
                          {repository.private ? "Private" : "Public"}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {repository.description || "No description provided."}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs text-slate-500">
                      {repository.default_branch}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
            <div>
              <h3 className="font-semibold text-white">Import workspace</h3>
              <p className="mt-1 text-xs text-slate-500">
                Only synchronized repositories can be imported.
              </p>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-xs text-slate-400">
                  Workspace retention
                </span>
                <select
                  value={retention}
                  onChange={(event) => setRetention(event.target.value as RetentionPolicy)}
                  className="w-full rounded-lg border border-slate-700 bg-[#0d1320] px-3 py-3 text-sm text-slate-200 outline-none focus:border-blue-500"
                >
                  <option value="keep_until_deleted">
                    Keep until manually deleted
                  </option>
                  <option value="delete_after_analysis">
                    Delete after analysis
                  </option>
                </select>
              </label>

              <div className="flex items-end">
                <p className="text-xs leading-5 text-slate-500">
                  {retention === "keep_until_deleted"
                    ? "Imported workspace files remain stored until you delete them."
                    : "The backend marks the workspace for cleanup after analysis. Automatic cleanup is not implemented yet."}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              {savedRepositories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
                  <p className="text-sm text-slate-400">
                    No saved repositories yet.
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Synchronize repositories to make them available for import.
                  </p>
                </div>
              ) : (
                savedRepositories.map((repository) => (
                  <div
                    key={repository.id}
                    className="rounded-xl border border-slate-800 bg-[#0d1320] p-4"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="min-w-0">
                        <p className="font-medium text-white">
                          {repository.full_name}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {repository.language || "Unknown language"} ·{" "}
                          {repository.private ? "Private" : "Public"}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          value={branches[repository.id] ?? repository.default_branch}
                          onChange={(event) =>
                            setBranches((current) => ({
                              ...current,
                              [repository.id]: event.target.value,
                            }))
                          }
                          placeholder="Branch"
                          className="min-w-0 rounded-lg border border-slate-700 bg-[#090d16] px-3 py-2 text-xs text-white outline-none focus:border-blue-500 sm:w-40"
                        />

                        <button
                          onClick={() => void handleImport(repository)}
                          disabled={
                            importingId !== null ||
                            !savedIds.has(repository.id)
                          }
                          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {importingId === repository.id
                            ? "Importing..."
                            : "Import repository"}
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
