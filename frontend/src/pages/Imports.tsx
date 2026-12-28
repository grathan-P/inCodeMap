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
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "failed":
      return "bg-red-50 text-red-700 border-red-200";
    case "indexing":
    case "extracting":
    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";
    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function Imports() {
  const [imports, setImports] = useState<RepositoryImport[]>([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const limit = 20;

  const handleDelete = async (item: RepositoryImport) => {
  if (item.retention_policy !== "keep_until_deleted") {
    setError("This workspace is not configured for manual deletion.");
    return;
  }

  const confirmed = window.confirm(
    `Permanently delete ${item.repository_name} (${item.branch})?\n\n` +
    "This removes the extracted workspace files and indexed metadata. " +
    "This action cannot be undone."
  );

  if (!confirmed) return;

  setDeletingId(item.import_id);
  setError("");
  setNotice("");

  try {
    await api.deleteImport(item.import_id);

    setNotice(`${item.repository_name} workspace deleted successfully.`);

    // Reload current page and update the total.
    const result = await api.getImports(skip, limit);

    if (result.imports.length === 0 && skip > 0) {
      setSkip(Math.max(0, skip - limit));
    } else {
      setImports(result.imports);
      setTotal(result.total);
    }
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : "Unable to delete workspace."
    );
  } finally {
    setDeletingId(null);
  }
};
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
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition hover:text-blue-700"
          >
            ← Back to Dashboard
          </Link>
          <p className="mt-4 text-xs font-semibold tracking-[0.2em] text-blue-600">
            WORKSPACE
          </p>
          <h2 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
            Repository imports
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
  Inspect imported repository storage, retention policies, and cleanup status.
</p>
        </div>

        <button
          onClick={() => void loadImports()}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          ↻ Refresh
        </button>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total imports</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{total}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Records on this page
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {imports.length}
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="font-bold text-slate-900">Import history</h3>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Loading import history...
          </p>
        ) : imports.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-semibold text-slate-900">No imports yet</p>
            <p className="mt-1.5 text-sm text-slate-500">
              Import a repository from the GitHub workspace to see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {imports.map((item: RepositoryImport) => (
              <div
                key={item.import_id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-slate-50/70 lg:flex-row lg:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-bold text-slate-900">
                      {item.repository_name}
                    </p>

                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${statusStyle(item.status)}`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs text-slate-600">
                    Branch: <span className="font-mono">{item.branch}</span>
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:min-w-[430px]">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Files
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {item.file_count}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Extracted size
                    </p>
                    <p className="mt-1 text-sm font-bold text-slate-900">
                      {formatBytes(item.extracted_size_bytes)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Retention
                    </p>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {item.retention_policy === "keep_until_deleted"
                        ? "Keep until deleted"
                        : "Delete after analysis"}
                    </p>
                  </div>
                </div>
                {item.retention_policy === "keep_until_deleted" && (
  <button
    onClick={() => void handleDelete(item)}
    disabled={deletingId !== null}
    className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
  >
    {deletingId === item.import_id
      ? "Deleting..."
      : "Delete workspace"}
  </button>
)}
              </div>
            ))}
          </div>
        )}

        {!loading && total > limit && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <p className="text-xs text-slate-500">
              Showing {skip + 1}–{Math.min(skip + imports.length, total)} of{" "}
              {total}
            </p>

            <div className="flex gap-2">
              <button
                disabled={skip === 0}
                onClick={() =>
                  setSkip((current) => Math.max(0, current - limit))
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>

              <button
                disabled={skip + limit >= total}
                onClick={() => setSkip((current) => current + limit)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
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