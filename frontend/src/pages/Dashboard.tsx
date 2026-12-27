import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <main className="min-h-screen bg-[#090d16]">
      <header className="flex h-[72px] items-center justify-between border-b border-slate-800 px-6 lg:px-12">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 font-bold text-white">
            i
          </div>

          <h1 className="text-xl font-bold tracking-tight text-white">
            inCodeMap
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {user?.avatar_url && (
            <img
              src={user.avatar_url}
              alt="GitHub profile"
              className="h-9 w-9 rounded-full border border-slate-700"
            />
          )}

          <span className="hidden text-sm text-slate-300 sm:block">
            {user?.github_login}
          </span>

          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400"
          >
            Logout
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-xs font-semibold tracking-[0.2em] text-blue-400">
          OVERVIEW
        </p>

        <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Welcome, {user?.name || user?.github_login}
        </h2>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
          Your GitHub authentication is working.
          Your repository workspace will be available here.
        </p>

        <div className="mt-12 rounded-2xl border border-slate-800 bg-[#111827] p-8">
          <h3 className="text-lg font-semibold text-white">
            Repository workspace
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Your connected installations, repositories,
            imports and codebase analytics will appear here.
          </p>
        </div>
      </section>
    </main>
  );
}