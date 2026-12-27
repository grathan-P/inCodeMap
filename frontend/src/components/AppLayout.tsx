import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200">
      <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-800/80 bg-[#090d16]/90 px-5 backdrop-blur-xl sm:px-8">
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white shadow-lg shadow-blue-600/20">
            i
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base font-bold tracking-tight text-white">
                inCodeMap
              </h1>
              <span className="hidden h-4 w-px bg-slate-700 sm:inline-block" />
              <span className="hidden text-[11px] font-semibold tracking-wider text-slate-400 sm:inline">
                CODE INTELLIGENCE PLATFORM
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Overview &amp; Repositories
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <span className="hidden items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Local Workspace · Connected
          </span>

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-[#111827] px-2.5 py-1.5">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="h-7 w-7 rounded-full border border-slate-700"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-700 text-xs font-medium text-white">
                {user?.github_login?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className="hidden sm:block">
              <p className="text-xs font-medium leading-tight text-white">
                {user?.name || user?.github_login}
              </p>
              <p className="text-[10px] leading-tight text-slate-500">
                @{user?.github_login}
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleLogout()}
            className="rounded-lg border border-slate-800 bg-[#111827] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
          >
            Sign Out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
        <Outlet />
      </main>
    </div>
  );
}