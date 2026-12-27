
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const navigation = [
  { name: "Overview", path: "/dashboard", icon: "◫" },
  { name: "GitHub", path: "/github", icon: "⌘" },
  { name: "Imports", path: "/imports", icon: "⇩" },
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
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800 bg-[#0d1320] lg:flex">
        <div className="flex h-[76px] items-center gap-3 border-b border-slate-800 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500 text-lg font-bold text-white">
            i
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">
              inCodeMap
            </h1>
            <p className="text-[10px] tracking-widest text-slate-500">
              CODE INTELLIGENCE
            </p>
          </div>
        </div>

        <div className="px-4 pt-8">
          <p className="mb-3 px-3 text-[10px] font-semibold tracking-[0.18em] text-slate-500">
            WORKSPACE
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                    isActive
                      ? "border border-blue-500/20 bg-blue-500/10 font-medium text-blue-400"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
                  }`
                }
              >
                <span className="w-5 text-center text-lg">
                  {item.icon}
                </span>
                {item.name}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 rounded-lg p-2">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="h-9 w-9 rounded-full border border-slate-700"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-700">
                {user?.github_login?.[0]?.toUpperCase() || "U"}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {user?.name || user?.github_login}
              </p>
              <p className="truncate text-xs text-slate-500">
                @{user?.github_login}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm text-slate-400 transition hover:bg-red-500/10 hover:text-red-400"
          >
            ↪ Sign out
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-800 bg-[#090d16]/90 px-5 backdrop-blur-xl sm:px-8">
          <div>
            <p className="text-xs text-slate-500">
              CODE INTELLIGENCE PLATFORM
            </p>
            <p className="text-sm font-medium text-slate-200">
              Repository workspace
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400 sm:inline-flex">
              ● Local workspace
            </span>
            {user?.avatar_url && (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="h-8 w-8 rounded-full border border-slate-700 lg:hidden"
              />
            )}
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-slate-800 bg-[#0d1320] px-4 py-2 lg:hidden">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-xs ${
                  isActive
                    ? "bg-blue-500/10 text-blue-400"
                    : "text-slate-400"
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
          <button
            onClick={handleLogout}
            className="whitespace-nowrap rounded-lg px-3 py-2 text-xs text-red-400"
          >
            Sign out
          </button>
        </nav>

        <main className="mx-auto max-w-[1500px] p-5 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
