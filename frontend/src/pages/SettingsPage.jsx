import { Globe, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../context/AuthContext";

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const { user, isAdmin } = useAuth();

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    i18n.changeLanguage(lang);
    localStorage.setItem("itams_lang", lang);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("settings.title")}</h1>
          <p className="page-subtitle">{t("settings.subtitle")}</p>
        </div>
      </div>

      <div style={{ display: "grid", gap: 18, maxWidth: 680 }}>
        <div className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
            <Globe size={18} color="var(--accent-orange)" />
            <h2 className="card-title">{t("settings.languageTitle")}</h2>
          </div>
          <p style={{ fontSize: 13.5, color: "var(--text-secondary)", marginBottom: 14 }}>
            {t("settings.languageDesc")}
          </p>
          <select
            className="select"
            value={i18n.language}
            onChange={handleLanguageChange}
            style={{ minWidth: 220 }}
          >
            <option value="en">English (EN)</option>
            <option value="es">Español (ES)</option>
            <option value="fr">Français (FR)</option>
          </select>
        </div>

        <div className="card" style={{ padding: 22 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <Shield size={18} color="var(--bg-sidebar)" />
            <h2 className="card-title">{t("settings.accountTitle")}</h2>
          </div>
          <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
            <div>
              <strong>{t("users.username")}:</strong> {user?.username}
            </div>
            <div>
              <strong>{t("employees.email")}:</strong> {user?.email || "—"}
            </div>
            <div>
              <strong>{t("settings.accessLevel")}:</strong>{" "}
              <span className={`role-chip ${isAdmin ? "admin" : ""}`}>
                {t(`roles.${user?.role || "user"}`)}
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 6 }}>
              {isAdmin ? t("settings.adminNote") : t("settings.readOnlyNote")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
