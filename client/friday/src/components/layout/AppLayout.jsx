import {
  BookOpen,
  ClipboardList,
  GitBranch,
  Layers3,
  LogOut,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import { NavLink, useNavigate } from "react-router-dom";
import useAuth from "../../context/useAuth";

const navigation = [
  { to: "/dashboard", label: "Dashboard", icon: BookOpen },
  { to: "/documents", label: "Documents", icon: ClipboardList },
  { to: "/flashcards", label: "Flashcards", icon: Layers3 },
  { to: "/profile", label: "Profile", icon: UserRound },
];

const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    toast.success("You’ve signed out.");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4">
          <NavLink
            to="/dashboard"
            className="text-xl font-extrabold tracking-tight text-slate-900"
          >
            Friday<span className="text-orange-500">.</span>
          </NavLink>

          <nav
            aria-label="Main navigation"
            className="order-3 flex w-full flex-wrap gap-2 sm:order-2 sm:w-auto"
          >
            {navigation.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                    isActive
                      ? "bg-orange-50 text-orange-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                <Icon aria-hidden="true" size={16} />
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="order-2 flex items-center gap-3 sm:order-3">
            {user?.username && (
              <span className="hidden max-w-40 truncate text-sm font-medium text-slate-600 sm:inline">
                {user.username}
              </span>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut aria-hidden="true" size={16} />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-4 text-xs text-slate-500 sm:flex-row">
          <p>
            Created by Roshan muhammad (MCC23CS022) as part of final year btech
            project
          </p>
          <a
            href="https://github.com/Roshan-mhd"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Roshan Muhammad on GitHub"
            className="inline-flex items-center gap-2 font-medium text-slate-600 transition hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
          >
            <GitBranch aria-hidden="true" size={16} />
            github.com/Roshan-mhd
          </a>
        </div>
      </footer>
    </div>
  );
};

export default AppLayout;
