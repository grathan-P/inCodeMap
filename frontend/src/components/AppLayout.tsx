import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// ICON PLACEHOLDERS: Drop your icon files in src/assets/ and uncomment:
import logoIcon from "../assets/logo.png";
import dashboardIcon from "../assets/dashboard.png";
import aboutIcon from "../assets/about.png";
// import settingsIcon from "../assets/settings.png";
// import logoutIcon from "../assets/logout.png";

const navigation = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: <img src={dashboardIcon} alt="" className="h-6 w-6" />,
  },
  {
    name: "About",
    path: "/about",
    icon: <img src={aboutIcon} alt="" className="h-6 w-6" />,
  },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f4f7fe] text-slate-900">
      {/* Desktop Sidebar (hidden below lg) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-slate-200/80 bg-white lg:flex">
        <Link
          to="/dashboard"
          className="flex h-[68px] items-center gap-3 border-b border-slate-100 px-5"
        >
          {/* ICON PLACEHOLDER: Logo */}
          <img src={logoIcon} alt="" className="h-14 w-14 rounded-xl object-contain" />
          
          <div>
            <h1 className="text font-bold tracking-tight text-slate-900">
              inCodeMap
            </h1>
            
          </div>
        </Link>

        <nav className="flex-1 space-y-1.5 px-3 py-5">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                  isActive
                    ? "bg-blue-50 font-semibold text-blue-600"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span className="w-5 text-center text-base">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-2.5 rounded-xl p-2">
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt="Profile"
                className="h-9 w-9 rounded-full border border-slate-200"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                {user?.github_login?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user?.name || user?.github_login}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                @{user?.github_login}
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleLogout()}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            <span>Sign Out</span>
            {/* ICON PLACEHOLDER: Logout */}
            {/* <img src={logoutIcon} alt="" className="h-3.5 w-3.5" /> */}
            <span>→</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:pl-56">
        {/* Desktop Header */}
        {/* <div className="hidden lg:block">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/70 bg-white/80 px-8 backdrop-blur-xl">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Code Intelligence Platform
              </p>
              <p className="text-xs text-slate-500">
                Overview &amp; Repositories
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Local Workspace · Connected
              </span>

              <button
                type="button"
                aria-label="Settings"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
              >
                {/* ICON PLACEHOLDER: Settings */}
                {/* <img src={settingsIcon} alt="Settings" className="h-4 w-4" /> */}
                {/*⚙
              </button>
            </div>
          </header>
        </div> */}

        {/* Mobile Navbar (shown only below lg) */}
        <div className="lg:hidden">
          <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl">
            <Link to="/dashboard" className="flex items-center gap-2">
              <img src={logoIcon} alt="" className="h-14 w-14 rounded-xl object-contain" />
              <span className="text font-bold text-slate-900">
                inCodeMap
              </span>
            </Link>

            <nav className="flex items-center gap-1">
              {navigation.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) =>
                    `rounded-lg px-2.5 py-1.5 text-xs transition ${
                      isActive
                        ? "bg-blue-50 font-semibold text-blue-600"
                        : "text-slate-600 hover:text-slate-900"
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              ))}
            </nav>

            <button
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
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