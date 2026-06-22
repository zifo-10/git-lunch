import React from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogOut, Plus, ListCollapse, Utensils } from "lucide-react";

interface NavbarProps {
  moderatorEmail?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ moderatorEmail }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-100 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white shadow-md shadow-primary-500/20 group-hover:scale-105 transition-transform">
            <Utensils className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">
            Food<span className="text-primary-500">er</span>
          </span>
        </Link>

        {/* Navigation links & Logout */}
        <div className="flex items-center gap-4 sm:gap-6">
          <nav className="hidden sm:flex items-center gap-1">
            <Link
              to="/dashboard"
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isActive("/dashboard")
                  ? "bg-slate-100 text-slate-900"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <ListCollapse className="w-4 h-4" />
              Sessions
            </Link>
            <Link
              to="/create"
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
                isActive("/create")
                  ? "bg-primary-50 text-primary-700"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
              }`}
            >
              <Plus className="w-4 h-4 text-primary-500" />
              Create Session
            </Link>
          </nav>

          {/* Quick buttons */}
          <div className="flex items-center gap-3 border-l border-slate-100 pl-4 sm:pl-6">
            {moderatorEmail && (
              <span className="hidden md:inline text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-100">
                👤 {moderatorEmail}
              </span>
            )}
            {/* For mobile viewports, show just icon links, or we can let them nav */}
            <Link
              to="/create"
              className="sm:hidden p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-50 rounded-xl"
              title="Create Session"
            >
              <Plus className="w-5 h-5 text-primary-500" />
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
