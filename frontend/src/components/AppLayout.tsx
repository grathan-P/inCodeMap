import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { name: "Dashboard", path: "/dashboard", icon: "◫" },
  { name: "About", path: "/about", icon: "ⓘ" },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200">
      {/* Desktop Sidebar (hidden below lg) */}
      <aside className="fixed inset-y-0 left-0 z-30 w-56 flex-col border-r border-slate-800/80 bg-[#0d1320] hidden lg:flex">
        <Link
          to="/dashboard"
          className="flex h-[68px] items-center gap-3 border-b border-slate-800/80 px-5"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-base font-bold text-white shadow-lg shadow-blue-600/20">
            i
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">
              inCodeMap
            </h1>
            <p className="text-[10px] tracking-wider text-slate-500">
              CODE INTELLIGENCE
            </p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
                  isActive
                    ? "border border-blue-500/20 bg-blue-500/10 font-medium text-blue-400"
                    : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                }`
              }
            >
              <span className="w-5 text-center text-base">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-800/80 p-3">
          <div className="flex items-center gap-2.5 rounded-lg p-2">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="h-8 w-8 rounded-full border border-slate-700"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-700 text-xs font-medium text-white">
                {user?.github_login?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">
                {user?.name || user?.github_login}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                @{user?.github_login}
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleLogout()}
            className="mt-2 w-full rounded-lg border border-slate-800 bg-[#111827] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:pl-56">
        {/* Desktop Header */}
        <header className="sticky top-0 z-20 h-[68px] items-center justify-between border-b border-slate-800/80 bg-[#090d16]/90 px-8 backdrop-blur-xl hidden lg:flex">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-slate-400">
              CODE INTELLIGENCE PLATFORM
            </p>
            <p className="text-[11px] text-slate-500">
              Overview &amp; Repositories
            </p>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Local Workspace · Connected
          </span>
        </header>

        {/* Mobile Navbar (shown only below lg) */}
        <div className="lg:hidden">
          <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-slate-800/80 bg-[#0d1320]/95 px-4 backdrop-blur-xl">
            <Link to="/dashboard" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
                i
              </div>
              <span className="text-sm font-bold text-white">inCodeMap</span>
            </Link>

            <nav className="flex items-center gap-1">
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs transition ${
                      isActive
                        ? "bg-blue-500/10 font-medium text-blue-400"
                        : "text-slate-400 hover:text-white"
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              ))}
            </nav>

            <button
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
            >
              Sign Out
            </button>
          </header>
        </div>

        <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}