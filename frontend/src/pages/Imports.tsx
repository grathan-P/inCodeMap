import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type RepositoryImport } from "../lib/api";

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function statusStyle(status: string) {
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

export default function Imports() {
  const [imports, setImports] = useState<RepositoryImport[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const limit = 20;

  const loadImports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await api.getImports(skip, limit);
      setImports(result.imports);
      setTotal(result.total);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load import history."
      );
    } finally {
      setLoading(false);
    }
  }, [skip]);

  useEffect(() => {
    let cancelled = false;

    const fetchImports = async () => {
      try {
        const result = await api.getImports(skip, limit);
        if (!cancelled) {
          setImports(result.imports);
          setTotal(result.total);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load import history."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchImports();

    return () => {
      cancelled = true;
    };
  }, [skip]);

  return (
    <div className="space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            ← Back to Dashboard
          </Link>
          <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-blue-400">
            WORKSPACE
          </p>
          <h2 className="mt-2 text-3xl font-semibold text-white">
            Repository imports
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Track repository extraction and indexing operations.
          </p>
        </div>

        <button
          onClick={() => void loadImports()}
          className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
        >
          ↻ Refresh
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs text-slate-500">Total imports</p>
          <p className="mt-3 text-3xl font-semibold text-white">{total}</p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#111827] p-5">
          <p className="text-xs text-slate-500">Records on this page</p>
          <p className="mt-3 text-3xl font-semibold text-white">
            {imports.length}
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">
        <div className="border-b border-slate-800 px-6 py-5">
          <h3 className="font-semibold text-white">Import history</h3>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Loading import history...
          </p>
        ) : imports.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-medium text-white">No imports yet</p>
            <p className="mt-2 text-sm text-slate-500">
              Import a repository from the GitHub workspace to see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {imports.map((item: RepositoryImport) => (
              <div
                key={item.import_id}
                className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-medium text-white">
                      Import #{item.import_id}
                    </p>

                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase ${statusStyle(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-slate-500">
                    Branch: {item.branch}
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:min-w-[430px]">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">
                      Files
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {item.file_count}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">
                      Extracted size
                    </p>
                    <p className="mt-1 text-sm font-medium text-white">
                      {formatBytes(item.extracted_size_bytes)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-slate-500">
                      Retention
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      {item.retention_policy === "keep_until_deleted"
                        ? "Keep until deleted"
                        : "Delete after analysis"}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && total > limit && (
          <div className="flex items-center justify-between border-t border-slate-800 px-5 py-4">
            <p className="text-xs text-slate-500">
              Showing {skip + 1}–{Math.min(skip + imports.length, total)} of {total}
            </p>

            <div className="flex gap-2">
              <button
                disabled={skip === 0}
                onClick={() => setSkip((current) => Math.max(0, current - limit))}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-30"
              >
                Previous
              </button>

              <button
                disabled={skip + limit >= total}
                onClick={() => setSkip((current) => current + limit)}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
