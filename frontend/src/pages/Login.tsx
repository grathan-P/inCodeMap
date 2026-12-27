import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { startGithubLogin } from "../lib/api";

export default function Login() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#090d16] px-5 py-12">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-blue-600/10 blur-[130px]" />

      <section className="relative w-full max-w-md rounded-2xl border border-slate-800 bg-[#111827]/95 p-8 shadow-2xl shadow-black/30 sm:p-11">
        <div className="flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
            i
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white">
            inCodeMap
          </h1>
        </div>

        <div className="mt-12 text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Understand your codebase.
          </h2>

          <p className="mt-4 text-sm leading-7 text-slate-400">
            Connect your GitHub repositories and explore
            your software architecture through intelligent
            code analysis.
          </p>
        </div>

        <button
          onClick={startGithubLogin}
          className="mt-9 flex w-full items-center justify-center gap-3 rounded-xl bg-white px-5 py-3.5 font-semibold text-slate-950 transition hover:bg-slate-200 active:scale-[0.99]"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.02-.7.08-.69.08-.69 1.12.08 1.71 1.15 1.71 1.15 1 .1.76 2.05 3.08 1.45.1-.73.39-1.23.7-1.51-2.48-.28-5.09-1.24-5.09-5.53 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.15a10.6 10.6 0 0 1 5.57 0c2.12-1.44 3.06-1.15 3.06-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.3-2.62 5.25-5.11 5.53.4.35.75 1.03.75 2.08v3.08c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
          </svg>

          Continue with GitHub
        </button>

        <div className="mt-7 border-t border-slate-800 pt-6 text-center">
          <p className="text-xs text-slate-500">
            Secure authentication powered by GitHub OAuth
          </p>
        </div>
      </section>
    </main>
  );
}