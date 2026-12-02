import { Edit2, Plus, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../api/client";

const EMPTY_USER = {
  username: "",
  email: "",
  first_name: "",
  last_name: "",
  department: "",
  role: "user",
  is_active: true,
  password: "",
};

export default function UsersPage() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_USER);
  const [error, setError] = useState("");

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get("/users/", { params: { page_size: 100 } });
      setUsers(res.data.results ?? res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_USER);
    setError("");
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditing(u);
    setFormData({
      username: u.username,
      email: u.email || "",
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      department: u.department || "",
      role: u.role,
      is_active: u.is_active,
      password: "",
    });
    setError("");
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    const payload = { ...formData };
    if (editing && !payload.password) {
      delete payload.password;
    }
    try {
      if (editing) {
        await apiClient.patch(`/users/${editing.id}/`, payload);
      } else {
        await apiClient.post("/users/", payload);
      }
      setShowModal(false);
      fetchUsers();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || "Failed to save user."));
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(t("users.confirmDelete"))) return;
    await apiClient.delete(`/users/${u.id}/`);
    fetchUsers();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("users.title")}</h1>
          <p className="page-subtitle">{t("users.subtitle")}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} />
          {t("users.addUser")}
        </button>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">{t("common.loading")}</div>
          ) : users.length === 0 ? (
            <div className="empty-state">{t("users.empty")}</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t("users.username")}</th>
                  <th>{t("employees.name")}</th>
                  <th>{t("employees.email")}</th>
                  <th>{t("users.role")}</th>
                  <th>{t("users.status")}</th>
                  <th>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.username}</strong></td>
                    <td>{`${u.first_name} ${u.last_name}`.trim() || "—"}</td>
                    <td>{u.email || "—"}</td>
                    <td>
                      <span className={`role-chip ${u.role === "admin" ? "admin" : ""}`}>
                        {t(`roles.${u.role}`)}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${u.is_active ? "badge-available" : "badge-returned"}`}>
                        {u.is_active ? t("users.active") : t("users.inactive")}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(u)}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(u)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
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
              <h2 className="modal-title">
                {editing ? t("users.editUser") : t("users.addUser")}
              </h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                {error && <div className="error-banner">{error}</div>}
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label">{t("users.username")}</label>
                    <input
                      className="input"
                      value={formData.username}
                      onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.email")}</label>
                    <input
                      className="input"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.firstName")}</label>
                    <input
                      className="input"
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.lastName")}</label>
                    <input
                      className="input"
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("users.role")}</label>
                    <select
                      className="select"
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    >
                      <option value="user">{t("roles.user")}</option>
                      <option value="admin">{t("roles.admin")}</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("users.status")}</label>
                    <select
                      className="select"
                      value={formData.is_active ? "true" : "false"}
                      onChange={(e) =>
                        setFormData({ ...formData, is_active: e.target.value === "true" })
                      }
                    >
                      <option value="true">{t("users.active")}</option>
                      <option value="false">{t("users.inactive")}</option>
                    </select>
                  </div>
                  <div className="form-field full">
                    <label className="form-label">{t("users.password")}</label>
                    <input
                      className="input"
                      type="password"
                      placeholder={editing ? t("users.passwordHint") : ""}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required={!editing}
                      minLength={6}
                    />
                  </div>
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
                <button type="submit" className="btn btn-primary">
                  {t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
