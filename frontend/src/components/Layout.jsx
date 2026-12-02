import {
  ArrowLeftRight,
  Laptop,
  LayoutDashboard,
  LogOut,
  Monitor,
  Settings,
  ShieldCheck,
  UserCircle,
  Users,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    localStorage.setItem("itams_lang", lang);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="topbar-logo">
            <Monitor size={19} />
          </div>
          <span>{t("appTitle")}</span>
        </div>

        <div className="topbar-right">
          <select
            aria-label="Language"
            className="lang-select"
            value={i18n.language}
            onChange={handleLanguageChange}
          >
            <option value="en">English</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
          </select>

          <div className="user-pill">
            <UserCircle size={18} />
            <span>{user?.first_name || user?.username}</span>
            <span className={`role-chip ${isAdmin ? "admin" : ""}`}>
              {t(`roles.${user?.role || "user"}`)}
            </span>
          </div>
        </div>
      </header>

      <div className="app-body">
        <aside className="sidebar">
          <nav className="sidebar-nav">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <LayoutDashboard size={18} />
              <span>{t("nav.dashboard")}</span>
            </NavLink>

            <NavLink
              to="/assets"
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <Laptop size={18} />
              <span>{t("nav.assets")}</span>
            </NavLink>

            <NavLink
              to="/employees"
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <Users size={18} />
              <span>{t("nav.employees")}</span>
            </NavLink>

            <NavLink
              to="/allocations"
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <ArrowLeftRight size={18} />
              <span>{t("nav.allocations")}</span>
            </NavLink>

            {isAdmin && (
              <NavLink
                to="/users"
                className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
              >
                <ShieldCheck size={18} />
                <span>{t("nav.users")}</span>
              </NavLink>
            )}

            <NavLink
              to="/settings"
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <Settings size={18} />
              <span>{t("nav.settings")}</span>
            </NavLink>

            <div className="nav-divider" />

            <button type="button" className="nav-item" onClick={handleLogout}>
              <LogOut size={18} />
              <span>{t("nav.logout")}</span>
            </button>
          </nav>
        </aside>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
