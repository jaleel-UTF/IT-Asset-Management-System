import {
  Boxes,
  Laptop,
  Monitor,
  Printer,
  Users,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../api/client";

export default function DashboardPage() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get("/dashboard/stats/")
      .then((res) => setStats(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="empty-state">{t("common.loading")}</div>;
  }

  const cards = [
    { label: t("dashboard.totalAssets"), value: stats?.total_assets ?? 0, icon: <Boxes size={20} /> },
    { label: t("dashboard.activeUsers"), value: stats?.active_users ?? 0, icon: <Users size={20} /> },
    { label: t("dashboard.assignedLaptops"), value: stats?.assigned_laptops ?? 0, icon: <Laptop size={20} /> },
    { label: t("dashboard.assignedDesktops"), value: stats?.assigned_desktops ?? 0, icon: <Monitor size={20} /> },
    { label: t("dashboard.spareLaptops"), value: stats?.spare_laptops ?? 0, icon: <Laptop size={20} /> },
    { label: t("dashboard.spareDesktops"), value: stats?.spare_desktops ?? 0, icon: <Monitor size={20} /> },
    { label: t("dashboard.totalPrinters"), value: stats?.total_printers ?? 0, icon: <Printer size={20} /> },
    { label: t("dashboard.underMaintenance"), value: stats?.under_maintenance ?? 0, icon: <Wrench size={20} /> },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("dashboard.title")}</h1>
          <p className="page-subtitle">{t("dashboard.subtitle")}</p>
        </div>
      </div>

      <div className="stats-grid">
        {cards.map((card) => (
          <div className="stat-card" key={card.label}>
            <div className="stat-icon">{card.icon}</div>
            <div className="stat-value">{card.value}</div>
            <div className="stat-label">{card.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">{t("dashboard.recentAllocations")}</h2>
        </div>
        <div className="table-wrap">
          {stats?.recent_allocations?.length ? (
            <table>
              <thead>
                <tr>
                  <th>{t("allocations.asset")}</th>
                  <th>{t("allocations.employee")}</th>
                  <th>{t("allocations.assignedDate")}</th>
                  <th>{t("assets.status")}</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_allocations.map((alloc) => (
                  <tr key={alloc.id}>
                    <td>
                      <strong>{alloc.asset_tag}</strong> — {alloc.asset_brand} {alloc.asset_model}
                    </td>
                    <td>
                      {alloc.employee_name} ({alloc.employee_code})
                    </td>
                    <td>{alloc.assigned_date}</td>
                    <td>
                      <span className={`badge ${alloc.return_date ? "badge-returned" : "badge-assigned"}`}>
                        {alloc.return_date ? t("allocations.returnedBadge") : t("allocations.activeBadge")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">{t("allocations.empty")}</div>
          )}
        </div>
      </div>
    </div>
  );
}
