import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  api,
  startGithubAppInstallation,
  type GitHubInstallation,
  type Repository,
} from "../lib/api";

// ICON PLACEHOLDERS: Drop your icon files in src/assets/ and uncomment:
import githubIcon from "../assets/github3.png";
// import refreshIcon from "../assets/refresh.png";
// import syncIcon from "../assets/sync.png";
import searchIcon from "../assets/search.png";
// import folderIcon from "../assets/folder.png";
// import downloadIcon from "../assets/download.png";
// import closeIcon from "../assets/close.png";
// import publicIcon from "../assets/public.png";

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

const [retention, setRetention] = useState<RetentionPolicy>("delete_after_analysis");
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-md sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            {/* ICON PLACEHOLDER: GitHub logo */}
            <img src={githubIcon} alt="GitHub" className="h-6 w-6 object-contain" />
            
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              GitHub Repository Manager
            </h2>
          </div>

          <button
            onClick={() => navigate("/dashboard")}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            {/* ICON PLACEHOLDER: Close icon */}
            {/* <img src={closeIcon} alt="Close" className="h-4 w-4" /> */}
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex min-h-0 flex-1 flex-col space-y-5 overflow-hidden p-6">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {notice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
              {notice}
            </div>
          )}

          {/* Connected Installations */}
          <section className="shrink-0">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
              >
                {/* ICON PLACEHOLDER: Refresh icon */}
                {/* <img src={refreshIcon} alt="" className="h-3.5 w-3.5" /> */}
                <span>↻</span>
                <span>Refresh</span>
              </button>
            </div>

            {loading ? (
              <p className="py-4 text-xs text-slate-500">
                Loading installations...
              </p>
            ) : installations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No GitHub installation found
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Connect your GitHub App to access your repositories.
                </p>
                <button
                  onClick={startGithubAppInstallation}
                  className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  + Install GitHub App
                </button>
              </div>
            ) : (
              <div className="grid max-h-[140px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 md:grid-cols-3">N
                {installations.map((installation) => {
                  const isSelected =
                    selectedInstallation === installation.installation_id;

                  return (
                    <button
                      key={installation.installation_id}
                      onClick={() =>
                        setSelectedInstallation(installation.installation_id)
                      }
                      className={`relative flex items-center justify-between gap-2 overflow-hidden rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? "border-blue-300 bg-white shadow-sm ring-1 ring-blue-100"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      {/* Blue left accent bar on active installation */}
                      {isSelected && (
                        <span className="absolute inset-y-0 left-0 w-1 bg-blue-600" />
                      )}

                      <div className="flex min-w-0 items-center gap-3 pl-1">
                        
                        <img src={githubIcon} alt="" className="h-7 w-7 shrink-0 object-contain" />
                        

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">
                            @{installation.account_login}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {installation.account_type} ID:{" "}
                            {installation.installation_id}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          installation.is_suspended
                            ? "bg-red-50 text-red-600"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {installation.is_suspended ? "Suspended" : "Active"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Repository Access & Synchronize Banner */}
          {selectedInstallation !== null && (
            <>
              <section className="flex flex-col justify-between gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/90 to-indigo-50/60 p-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  {/* ICON PLACEHOLDER: Sync icon */}
                  {/* <img src={syncIcon} alt="" className="h-6 w-6 text-blue-600" /> */}
                
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Repository Access &amp; Synchronize
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {repositoriesLoading
                        ? "Fetching repositories..."
                        : `${liveRepositories.length} live repositories found • ${savedRepositories.length} synchronized`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => void handleSync()}
                  disabled={syncing || repositoriesLoading}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span>↻</span>
                  {syncing ? "Synchronizing..." : "Synchronize Repositories"}
                </button>
              </section>

              {/* Search & Retention Controls */}
              <div className="grid gap-3 sm:grid-cols-2">
                
<div className="relative">
  <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
    <img
      src={searchIcon}
      alt=""
      className="h-4 w-4 object-contain opacity-50"
    />
  </div>

  <input
    value={search}
    onChange={(event) => setSearch(event.target.value)}
    placeholder="Search repositories..."
    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
  />
</div>


               <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 shadow-sm">
                  <button
                    type="button"
                    onClick={() => setRetention("delete_after_analysis")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      retention === "delete_after_analysis"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Delete after analysis
                  </button>

                  <button
                    type="button"
                    onClick={() => setRetention("keep_until_deleted")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      retention === "keep_until_deleted"
                        ? "bg-white text-blue-600 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Keep until deleted
                  </button>
                </div>
              </div>

              {/* Synchronized Repositories List */}
              <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto pr-1">
                {filteredSaved.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                    {savedRepositories.length === 0
                      ? "No synchronized repositories yet. Click Synchronize Repositories above."
                      : "No repositories match your search."}
                  </p>
                ) : (
                  filteredSaved.map((repository) => (
                    <div
                      key={repository.id}
                      className="flex flex-col justify-between gap-3 py-3.5 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:rounded-xl sm:px-2"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {/* ICON PLACEHOLDER: Folder icon */}
                        {/* <img src={folderIcon} alt="" className="h-5 w-5 shrink-0" /> */}
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sm text-blue-600">
                          ▤
                        </span>

                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {repository.full_name}
                          </p>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              repository.private
                                ? "bg-slate-100 text-slate-600"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {/* ICON PLACEHOLDER: Public/Private badge icon */}
                            {/* <img src={publicIcon} alt="" className="h-3 w-3" /> */}
                            {repository.private ? "Private" : "Public"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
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
                          className="w-24 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-center text-xs font-medium text-slate-700 shadow-sm outline-none transition focus:border-blue-500"
                        />

                        <button
                          onClick={() => void handleImport(repository)}
                          disabled={importingId !== null}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#4a5a75] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {/* ICON PLACEHOLDER: Import/Download icon */}
                          {/* <img src={downloadIcon} alt="" className="h-3.5 w-3.5 invert" /> */}
                          <span>↓</span>
                          <span>
                            {importingId === repository.id
                              ? "Importing..."
                              : "Import Repository"}
                          </span>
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