import { Plus, RotateCcw, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function AllocationsPage() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const [allocations, setAllocations] = useState([]);
  const [availableAssets, setAvailableAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [assetId, setAssetId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [assignedDate, setAssignedDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const fetchAllocations = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page_size: 100 };
      if (search.trim()) params.search = search.trim();
      if (activeFilter !== "") params.active = activeFilter;
      const res = await apiClient.get("/allocations/", { params });
      setAllocations(res.data.results ?? res.data);
    } finally {
      setLoading(false);
    }
  }, [search, activeFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchAllocations, 200);
    return () => clearTimeout(timer);
  }, [fetchAllocations]);

  const openAssignModal = async () => {
    setError("");
    const [assetsRes, empsRes] = await Promise.all([
      apiClient.get("/assets/", { params: { status: "available", page_size: 100 } }),
      apiClient.get("/employees/", { params: { is_active: true, page_size: 100 } }),
    ]);
    const avail = assetsRes.data.results ?? assetsRes.data;
    const emps = empsRes.data.results ?? empsRes.data;
    setAvailableAssets(avail);
    setEmployees(emps);
    setAssetId(avail[0]?.id ? String(avail[0].id) : "");
    setEmployeeId(emps[0]?.id ? String(emps[0].id) : "");
    setAssignedDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setShowModal(true);
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await apiClient.post("/allocations/", {
        asset: Number(assetId),
        employee: Number(employeeId),
        assigned_date: assignedDate,
        notes,
      });
      setShowModal(false);
      fetchAllocations();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || "Failed to assign equipment."));
    }
  };

  const handleReturn = async (allocId) => {
    await apiClient.post(`/allocations/${allocId}/return/`, {
      return_date: new Date().toISOString().slice(0, 10),
    });
    fetchAllocations();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("allocations.title")}</h1>
          <p className="page-subtitle">{t("allocations.subtitle")}</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openAssignModal}>
            <Plus size={16} />
            {t("allocations.assignEquipment")}
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder={t("allocations.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={activeFilter}
            onChange={(e) => setActiveFilter(e.target.value)}
          >
            <option value="">{t("allocations.filterAll")}</option>
            <option value="true">{t("allocations.filterActive")}</option>
            <option value="false">{t("allocations.filterReturned")}</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">{t("common.loading")}</div>
          ) : allocations.length === 0 ? (
            <div className="empty-state">{t("allocations.empty")}</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t("allocations.asset")}</th>
                  <th>{t("allocations.employee")}</th>
                  <th>{t("allocations.assignedDate")}</th>
                  <th>{t("allocations.returnDate")}</th>
                  <th>{t("allocations.assignedBy")}</th>
                  <th>{t("assets.status")}</th>
                  {isAdmin && <th>{t("common.actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {allocations.map((alloc) => (
                  <tr key={alloc.id}>
                    <td>
                      <strong>{alloc.asset_tag}</strong> — {alloc.asset_brand} {alloc.asset_model}
                    </td>
                    <td>
                      {alloc.employee_name} ({alloc.employee_code})
                    </td>
                    <td>{alloc.assigned_date}</td>
                    <td>{alloc.return_date || "—"}</td>
                    <td>{alloc.assigned_by_username || "—"}</td>
                    <td>
                      <span className={`badge ${alloc.return_date ? "badge-returned" : "badge-assigned"}`}>
                        {alloc.return_date ? t("allocations.returnedBadge") : t("allocations.activeBadge")}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        {!alloc.return_date ? (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleReturn(alloc.id)}
                          >
                            <RotateCcw size={13} />
                            {t("allocations.returnAction")}
                          </button>
                        ) : (
                          <span style={{ color: "var(--text-secondary)" }}>—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">{t("allocations.assignEquipment")}</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleAssign}>
              <div className="modal-body">
                {error && <div className="error-banner">{error}</div>}
                <div className="form-field">
                  <label className="form-label">{t("allocations.asset")}</label>
                  <select
                    className="select"
                    value={assetId}
                    onChange={(e) => setAssetId(e.target.value)}
                    required
                  >
                    {availableAssets.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.asset_tag} — {a.brand} {a.model} ({a.category_name})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">{t("allocations.employee")}</label>
                  <select
                    className="select"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.employee_id}) — {emp.department}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">{t("allocations.assignedDate")}</label>
                  <input
                    className="input"
                    type="date"
                    value={assignedDate}
                    onChange={(e) => setAssignedDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">{t("assets.notes")}</label>
                  <textarea
                    className="input"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  {t("common.cancel")}
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!assetId || !employeeId}
                >
                  {t("allocations.assignEquipment")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
