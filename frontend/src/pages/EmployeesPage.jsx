import { Edit2, Plus, Search, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthContext";

const EMPTY_EMP = {
  employee_id: "",
  first_name: "",
  last_name: "",
  email: "",
  department: "",
  designation: "",
  phone: "",
  is_active: true,
};

export default function EmployeesPage() {
  const { t } = useTranslation();
  const { isAdmin } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState(EMPTY_EMP);
  const [error, setError] = useState("");

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page_size: 100 };
      if (search.trim()) params.search = search.trim();
      const res = await apiClient.get("/employees/", { params });
      setEmployees(res.data.results ?? res.data);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(fetchEmployees, 200);
    return () => clearTimeout(timer);
  }, [fetchEmployees]);

  const openCreate = () => {
    setEditing(null);
    setFormData(EMPTY_EMP);
    setError("");
    setShowModal(true);
  };

  const openEdit = (emp) => {
    setEditing(emp);
    setFormData({
      employee_id: emp.employee_id,
      first_name: emp.first_name,
      last_name: emp.last_name,
      email: emp.email,
      department: emp.department,
      designation: emp.designation || "",
      phone: emp.phone || "",
      is_active: emp.is_active,
    });
    setError("");
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editing) {
        await apiClient.put(`/employees/${editing.id}/`, formData);
      } else {
        await apiClient.post("/employees/", formData);
      }
      setShowModal(false);
      fetchEmployees();
    } catch (err) {
      setError(JSON.stringify(err.response?.data || "Failed to save employee."));
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(t("employees.confirmDelete"))) return;
    try {
      await apiClient.delete(`/employees/${emp.id}/`);
      fetchEmployees();
    } catch {
      alert("Cannot delete employee with existing allocation records.");
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{t("employees.title")}</h1>
          <p className="page-subtitle">{t("employees.subtitle")}</p>
        </div>
        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} />
            {t("employees.addEmployee")}
          </button>
        )}
      </div>

      <div className="toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            type="text"
            placeholder={t("employees.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? (
            <div className="empty-state">{t("common.loading")}</div>
          ) : employees.length === 0 ? (
            <div className="empty-state">{t("employees.empty")}</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t("employees.employeeId")}</th>
                  <th>{t("employees.name")}</th>
                  <th>{t("employees.email")}</th>
                  <th>{t("employees.department")}</th>
                  <th>{t("employees.designation")}</th>
                  {isAdmin && <th>{t("common.actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {employees.map((emp) => (
                  <tr key={emp.id}>
                    <td><strong>{emp.employee_id}</strong></td>
                    <td>{emp.full_name}</td>
                    <td>{emp.email}</td>
                    <td>{emp.department}</td>
                    <td>{emp.designation || "—"}</td>
                    {isAdmin && (
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEdit(emp)}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(emp)}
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

      {showModal && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">
                {editing ? t("employees.editEmployee") : t("employees.addEmployee")}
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
                    <label className="form-label">{t("employees.employeeId")}</label>
                    <input
                      className="input"
                      value={formData.employee_id}
                      onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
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
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.firstName")}</label>
                    <input
                      className="input"
                      value={formData.first_name}
                      onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.lastName")}</label>
                    <input
                      className="input"
                      value={formData.last_name}
                      onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.department")}</label>
                    <input
                      className="input"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">{t("employees.designation")}</label>
                    <input
                      className="input"
                      value={formData.designation}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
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
