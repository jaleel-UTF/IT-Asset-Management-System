import { Edit2, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

const EMPTY_ASSET = {
  asset_tag: "",
  serial_number: "",
  brand: "",
  model: "",
  category: "",
  status: "available",
  purchase_date: "",
  notes: "",
};

export default function AssetsPage() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const [assets, setAssets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showAssetModal, setShowAssetModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [formData, setFormData] = useState(EMPTY_ASSET);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [assignAssetTarget, setAssignAssetTarget] = useState(null);
  const [assignEmployeeId, setAssignEmployeeId] = useState("");
  const [assignDate, setAssignDate] = useState(new Date().toISOString().slice(0, 10));
  const [assignNotes, setAssignNotes] = useState("");

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page_size: 100 };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      const res = await apiClient.get("/assets/", { params });
      setAssets(res.data.results ?? res.data);
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, statusFilter]);

  useEffect(() => {
    apiClient.get("/categories/", { params: { page_size: 100 } }).then((res) => {
      setCategories(res.data.results ?? res.data);
    });
    if (isAdmin) {
      apiClient.get("/employees/", { params: { page_size: 200, is_active: true } }).then((res) => {
        setEmployees(res.data.results ?? res.data);
      });
    }
  }, [isAdmin]);

  useEffect(() => {
    const timer = setTimeout(fetchAssets, 200);
    return () => clearTimeout(timer);
  }, [fetchAssets]);

  const openCreateModal = () => {
    setEditingAsset(null);
    setFormData({
      ...EMPTY_ASSET,
      category: categories[0]?.id ? String(categories[0].id) : "",
    });
    setFormError("");
    setShowAssetModal(true);
  };

  const openEditModal = (asset) => {
    setEditingAsset(asset);
    setFormData({
      asset_tag: asset.asset_tag,
      serial_number: asset.serial_number,
      brand: asset.brand,
      model: asset.model,
      category: String(asset.category),
      status: asset.status,
      purchase_date: asset.purchase_date || "",
      notes: asset.notes || "",
    });
    setFormError("");
    setShowAssetModal(true);
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    const payload = {
      ...formData,
      category: Number(formData.category),
      purchase_date: formData.purchase_date || null,
    };
    try {
      if (editingAsset) {
        await apiClient.put(`/assets/${editingAsset.id}/`, payload);
      } else {
        await apiClient.post("/assets/", payload);
      }
      setShowAssetModal(false);
      fetchAssets();
    } catch (err) {
      const detail = err.response?.data;
      setFormError(
        typeof detail === "object" ? JSON.stringify(detail) : "Failed to save asset."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAsset = async (asset) => {
    if (!window.confirm(t("assets.confirmDelete"))) return;
    await apiClient.delete(`/assets/${asset.id}/`);
    fetchAssets();
  };

  const openAssignModal = (asset) => {
    setAssignAssetTarget(asset);
    setAssignEmployeeId(employees[0]?.id ? String(employees[0].id) : "");
    setAssignDate(new Date().toISOString().slice(0, 10));
    setAssignNotes("");
    setFormError("");
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      await apiClient.post("/allocations/", {
        asset: assignAssetTarget.id,
        employee: Number(assignEmployeeId),
        assigned_date: assignDate,
        notes: assignNotes,
      });
      setAssignAssetTarget(null);
      fetchAssets();
    } catch (err) {
      const detail = err.response?.data;
      setFormError(
        typeof detail === "object" ? JSON.stringify(detail) : "Failed to assign asset."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("assets.title")}</h1>
          <p className="page-subtitle">{t("assets.subtitle")}</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreateModal}>
            <Plus size={16} />
            {t("assets.addAsset")}
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="toolbar-filters">
          <div className="search-box">
            <Search size={15} />
            <input
              type="text"
              placeholder={t("assets.searchPlaceholder")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">{t("assets.allCategories")}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">{t("assets.allStatuses")}</option>
            <option value="available">{t("assets.statuses.available")}</option>
            <option value="assigned">{t("assets.statuses.assigned")}</option>
            <option value="maintenance">{t("assets.statuses.maintenance")}</option>
          </select>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">{t("common.loading")}</div>
          ) : assets.length === 0 ? (
            <div className="empty-state">{t("assets.empty")}</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t("assets.assetTag")}</th>
                  <th>{t("assets.serialNumber")}</th>
                  <th>{t("assets.brand")} / {t("assets.model")}</th>
                  <th>{t("assets.category")}</th>
                  <th>{t("assets.status")}</th>
                  <th>{t("assets.assignedTo")}</th>
                  <th>{t("assets.purchaseDate")}</th>
                  {isAdmin && <th>{t("common.actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => (
                  <tr key={asset.id}>
                    <td><strong>{asset.asset_tag}</strong></td>
                    <td><code>{asset.serial_number}</code></td>
                    <td>{asset.brand} {asset.model}</td>
                    <td>{asset.category_name}</td>
                    <td>
                      <span className={`badge badge-${asset.status}`}>
                        {t(`assets.statuses.${asset.status}`)}
                      </span>
                    </td>
                    <td>
                      {asset.current_assignee ? (
                        <span>
                          {asset.current_assignee.full_name}{" "}
                          <small style={{ color: "var(--text-secondary)" }}>
                            ({asset.current_assignee.employee_code})
                          </small>
                        </span>
                      ) : (
                        <span style={{ color: "var(--text-secondary)" }}>—</span>
                      )}
                    </td>
                    <td>{asset.purchase_date || "—"}</td>
                    {isAdmin && (
                      <td>
                        <div className="actions-cell">
                          {asset.status === "available" && (
                            <button
                              type="button"
                              className="btn btn-accent btn-sm"
                              onClick={() => openAssignModal(asset)}
                              title={t("assets.assignAsset")}
                            >
                              <UserPlus size={13} />
                              {t("assets.assignAsset")}
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(asset)}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteAsset(asset)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showAssetModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editingAsset ? t("assets.editAsset") : t("assets.addAsset")}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowAssetModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSaveAsset}>
              <div className="modal-body">
                {formError && <div className="error-banner">{formError}</div>}
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">{t("assets.assetTag")}</label>
                    <input
                      className="input"
                      value={formData.asset_tag}
                      onChange={(e) => setFormData({ ...formData, asset_tag: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("assets.serialNumber")}</label>
                    <input
                      className="input"
                      value={formData.serial_number}
                      onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("assets.brand")}</label>
                    <input
                      className="input"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("assets.model")}</label>
                    <input
                      className="input"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("assets.category")}</label>
                    <select
                      className="select"
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      required
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("assets.status")}</label>
                    <select
                      className="select"
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    >
                      <option value="available">{t("assets.statuses.available")}</option>
                      <option value="assigned">{t("assets.statuses.assigned")}</option>
                      <option value="maintenance">{t("assets.statuses.maintenance")}</option>
                    </select>
                  </div>
                  <div className="form-field full">
                    <label className="form-label">{t("assets.purchaseDate")}</label>
                    <input
                      className="input"
                      type="date"
                      value={formData.purchase_date}
                      onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    />
                  </div>
                  <div className="form-field full">
                    <label className="form-label">{t("assets.notes")}</label>
                    <textarea
                      className="input"
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAssetModal(false)}
                >
                  {t("common.cancel")}
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {assignAssetTarget && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {t("assets.assignAsset")}: {assignAssetTarget.asset_tag}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setAssignAssetTarget(null)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="modal-body">
                {formError && <div className="error-banner">{formError}</div>}
                <div className="form-field">
                  <label className="form-label">{t("allocations.employee")}</label>
                  <select
                    className="select"
                    value={assignEmployeeId}
                    onChange={(e) => setAssignEmployeeId(e.target.value)}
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
                    value={assignDate}
                    onChange={(e) => setAssignDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">{t("assets.notes")}</label>
                  <textarea
                    className="input"
                    rows={2}
                    value={assignNotes}
                    onChange={(e) => setAssignNotes(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setAssignAssetTarget(null)}
                >
                  {t("common.cancel")}
                </button>
                <button type="submit" className="btn btn-accent" disabled={saving}>
                  {t("assets.assignAsset")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
